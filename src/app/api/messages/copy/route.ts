import { NextRequest, NextResponse } from "next/server";
import prisma from "../../_db/db";
import Logger from "../../../../loggerServer";
import { requireMessagesAccess } from "../../_utils/requireMessagesAccess";
import { isWebsiteIconCode } from "../../../../lib/messageIconCode";
import { copyAttachmentsToMessage, serializeAttachments } from "@/lib/messageAttachments/db";
import { ensureMessageAttachmentsSchema } from "@/lib/messageAttachments/ensureSchema";

export const dynamic = "force-dynamic";

/**
 * Copy a message into another folder. The original row and its folder link are left untouched.
 * A new message is created (same title, icon and body) and tagged with the destination folder only.
 */
export async function POST(req: NextRequest) {
  const auth = await requireMessagesAccess();
  if (!auth.ok) return auth.response;
  try {
    await ensureMessageAttachmentsSchema();
    const b = (await req.json().catch(() => null)) as { messageId?: unknown; folderId?: unknown } | null;
    const messageId = typeof b?.messageId === "string" ? b.messageId : "";
    const folderId = typeof b?.folderId === "string" ? b.folderId : "";
    if (!messageId || !folderId) {
      return NextResponse.json({ error: "missing" }, { status: 400 });
    }
    const message = await prisma.message.findFirst({
      where: { id: messageId, userId: auth.userId, isActive: true },
    });
    if (!message) return NextResponse.json({ error: "message" }, { status: 404 });
    const folder = await prisma.folder.findFirst({
      where: { id: folderId, userId: auth.userId, isActive: true },
    });
    if (!folder) return NextResponse.json({ error: "folder" }, { status: 404 });
    if (folderId === (await sourceFolderId(messageId))) {
      return NextResponse.json({ error: "same" }, { status: 409 });
    }
    const last = await prisma.messageInFolder.findMany({
      where: { folderId, message: { userId: auth.userId, isActive: true } },
      select: { message: { select: { position: true } } },
    });
    const nextPos = last.reduce((m, r) => Math.max(m, r.message.position), -1) + 1;
    const copy = await prisma.message.create({
      data: {
        title: message.title,
        shortTitle: isWebsiteIconCode(message.shortTitle) ? "" : message.shortTitle,
        iconCode:
          message.iconCode ??
          (isWebsiteIconCode(message.shortTitle) ? message.shortTitle : null),
        body: message.body,
        position: nextPos,
        isActive: true,
        timesUsed: 0,
        userId: auth.userId,
      },
    });
    await prisma.messageInFolder.create({
      data: { folderId, messageId: copy.id },
    });
    const copiedAttachments = await copyAttachmentsToMessage(message.id, copy.id);
    return NextResponse.json(
      { ...copy, attachments: serializeAttachments(copiedAttachments) },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error: any) {
    Logger.error("Error copying message to folder", auth.userId, { error });
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

async function sourceFolderId(messageId: string) {
  const row = await prisma.messageInFolder.findFirst({
    where: { messageId },
    orderBy: { createdAt: "asc" },
    select: { folderId: true },
  });
  return row?.folderId ?? null;
}

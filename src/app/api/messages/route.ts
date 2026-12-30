import { NextRequest, NextResponse } from "next/server";
import prisma from "../_db/db";
import Logger from "../../../loggerServer";
import { Message } from "@prisma/client";
import { CreateMessage } from "../../../models/message";
import { requireMessagesAccess } from "../_utils/requireMessagesAccess";
import { isWebsiteIconCode } from "../../../lib/messageIconCode";
import { attachmentsInclude, serializeAttachments } from "@/lib/messageAttachments/db";
import { ensureMessageAttachmentsSchema } from "@/lib/messageAttachments/ensureSchema";

export async function GET(req: NextRequest): Promise<any> {
  const auth = await requireMessagesAccess();
  if (!auth.ok) {
    return auth.response;
  }

  try {
    await ensureMessageAttachmentsSchema();
    const userMessages = await prisma.message.findMany({
      where: {
        userId: auth.userId,
        isActive: true,
      },
      include: attachmentsInclude,
    });
    return NextResponse.json(
      userMessages.map(message => ({
        ...message,
        attachments: serializeAttachments(message.attachments),
      })),
      { status: 200 },
    );
  } catch (error: any) {
    Logger.error("Error getting user messages", auth.userId, {
      error,
    });
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest): Promise<any> {
  const auth = await requireMessagesAccess();
  if (!auth.ok) {
    return auth.response;
  }
  try {
    const { message, folderId }: { message: CreateMessage; folderId: string } =
      await req.json();
    if (!message || !folderId) {
      return NextResponse.json(
        { error: "Message or folder not found" },
        { status: 404 },
      );
    }

    const folder = await prisma.folder.findFirst({
      where: { id: folderId, userId: auth.userId },
    });
    if (!folder) {
      return NextResponse.json({ error: "Folder not found" }, { status: 404 });
    }

    const newMessage = await prisma.message.create({
      data: {
        title: message.title,
        // short_title is the Android app's emoji/text: never store a website icon code there.
        shortTitle:
          typeof message.shortTitle === "string" && !isWebsiteIconCode(message.shortTitle)
            ? message.shortTitle
            : "",
        iconCode: pickIconCode(message),
        body: message.body,
        position: message.position,
        createdAt: new Date(),
        isActive: true,
        timesUsed: 0,
        userId: auth.userId,
      },
    });
    await prisma.messageInFolder.create({
      data: {
        folderId: folderId,
        messageId: newMessage.id,
      },
    });
    return NextResponse.json({ ...newMessage, attachments: [] }, { status: 200 });
  } catch (error: any) {
    Logger.error("Error creating message", auth.userId, {
      error,
    });
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest): Promise<any> {
  const auth = await requireMessagesAccess();
  if (!auth.ok) {
    return auth.response;
  }
  try {
    const { id } = await req.json();
    if (!id) {
      return NextResponse.json({ error: "Message not found" }, { status: 404 });
    }
    const message = await prisma.message.findFirst({
      where: { id, userId: auth.userId },
    });
    if (!message) {
      return NextResponse.json({ error: "Message not found" }, { status: 404 });
    }
    await prisma.message.update({
      where: { id },
      data: { isActive: false },
    });
    return NextResponse.json({}, { status: 200 });
  } catch (error: any) {
    Logger.error("Error deleting message", auth.userId, { error });
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest): Promise<any> {
  const auth = await requireMessagesAccess();
  if (!auth.ok) {
    return auth.response;
  }
  try {
    const data: {
      message: Partial<Message>;
      messageId: string;
      folderId: string;
      oldFolderId?: string;
    } = await req.json();

    if (!data.messageId) {
      return NextResponse.json({ error: "Message not found" }, { status: 404 });
    }

    const message = await prisma.message.findFirst({
      where: { id: data.messageId, userId: auth.userId },
    });
    if (!message) {
      return NextResponse.json({ error: "Message not found" }, { status: 404 });
    }

    if (data.folderId) {
      const folder = await prisma.folder.findFirst({
        where: { id: data.folderId, userId: auth.userId },
      });
      if (!folder) {
        return NextResponse.json(
          { error: "Folder not found" },
          { status: 404 },
        );
      }
    }

    const messageUpdate: {
      title?: string;
      shortTitle?: string;
      iconCode?: string | null;
      body?: string;
      position?: number;
      isActive: boolean;
    } = { isActive: true };
    if (typeof data.message?.title === "string") {
      messageUpdate.title = data.message.title;
    }
    const incomingIconCode = (data.message as { iconCode?: unknown } | undefined)
      ?.iconCode;
    if (typeof data.message?.shortTitle === "string") {
      const incoming = data.message.shortTitle;
      if (isWebsiteIconCode(incoming)) {
        // Older web clients sent the icon id as shortTitle. Keep it in icon_code only.
        if (typeof incomingIconCode !== "string") {
          messageUpdate.iconCode = incoming.trim();
        }
      } else {
        messageUpdate.shortTitle = incoming;
      }
    }
    if (typeof incomingIconCode === "string") {
      messageUpdate.iconCode = incomingIconCode.trim() || null;
    } else if (incomingIconCode === null) {
      messageUpdate.iconCode = null;
    }
    if (typeof data.message?.body === "string") {
      messageUpdate.body = data.message.body;
    }
    if (typeof data.message?.position === "number") {
      messageUpdate.position = data.message.position;
    }

    await prisma.message.update({
      where: {
        id: data.messageId,
      },
      data: messageUpdate,
    });
    if (
      data.oldFolderId &&
      data.folderId &&
      data.folderId !== data.oldFolderId
    ) {
      await prisma.messageInFolder.update({
        where: {
          messageId_folderId: {
            messageId: data.messageId,
            folderId: data.oldFolderId,
          },
        },
        data: {
          folderId: data.folderId,
          messageId: data.messageId,
        },
      });
    }
    return NextResponse.json({}, { status: 200 });
  } catch (error: any) {
    Logger.error("Error updating message", auth.userId, { error });
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

/** Icon id from a create payload: explicit iconCode, or a legacy website icon shortTitle. */
function pickIconCode(message: {
  shortTitle?: string;
  iconCode?: string | null;
}): string {
  if (isWebsiteIconCode(message.iconCode)) return message.iconCode.trim();
  if (isWebsiteIconCode(message.shortTitle)) return message.shortTitle.trim();
  return "icon:unlinked-content:FileText";
}

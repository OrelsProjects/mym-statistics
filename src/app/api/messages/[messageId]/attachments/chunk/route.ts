import { NextRequest, NextResponse } from "next/server";
import prisma from "@/app/api/_db/db";
import Logger from "@/loggerServer";
import { requireMessagesAccess } from "@/app/api/_utils/requireMessagesAccess";
import { ownedActiveMessage } from "@/lib/messageAttachments/db";
import { persistAttachment, parseAttachmentKind } from "@/lib/messageAttachments/persist";
import { attachmentStorageMode } from "@/lib/messageAttachments/storage";
import {
  MAX_ATTACHMENT_BYTES,
  UPLOAD_CHUNK_BYTES,
} from "@/lib/messageAttachments/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(
  req: NextRequest,
  { params }: { params: { messageId: string } },
) {
  const auth = await requireMessagesAccess();
  if (!auth.ok) return auth.response;
  if (attachmentStorageMode() !== "db") {
    return NextResponse.json({ error: "chunked upload is only used in db mode" }, { status: 400 });
  }

  try {
    const message = await ownedActiveMessage(params.messageId, auth.userId);
    if (!message) return NextResponse.json({ error: "Message not found" }, { status: 404 });

    const form = await req.formData();
    const uploadId = String(form.get("uploadId") || "");
    const chunkIndex = Number(form.get("chunkIndex"));
    const chunkTotal = Number(form.get("chunkTotal"));
    const file = form.get("chunk");
    if (!uploadId || !Number.isInteger(chunkIndex) || !Number.isInteger(chunkTotal) || chunkTotal < 1) {
      return NextResponse.json({ error: "חסרים פרטי העלאה" }, { status: 400 });
    }
    if (!file || typeof file === "string" || typeof (file as Blob).arrayBuffer !== "function") {
      return NextResponse.json({ error: "חסר חלק מהקובץ" }, { status: 400 });
    }
    const bytes = Buffer.from(await (file as Blob).arrayBuffer());
    if (!bytes.length || bytes.length > UPLOAD_CHUNK_BYTES + 1024) {
      return NextResponse.json({ error: "חלק הקובץ גדול מדי" }, { status: 400 });
    }
    if (chunkIndex < 0 || chunkIndex >= chunkTotal || chunkTotal > Math.ceil(MAX_ATTACHMENT_BYTES / UPLOAD_CHUNK_BYTES) + 1) {
      return NextResponse.json({ error: "מספר החלק אינו תקין" }, { status: 400 });
    }

    await prisma.$executeRaw`
      INSERT INTO "message_attachment_chunks" ("upload_id", "chunk_index", "message_id", "data")
      VALUES (${uploadId}, ${chunkIndex}, ${params.messageId}, ${bytes})
      ON CONFLICT ("upload_id", "chunk_index") DO UPDATE SET "data" = EXCLUDED."data"
    `;

    const rows = await prisma.$queryRaw<Array<{ chunk_index: number; data: Buffer }>>`
      SELECT "chunk_index", "data"
      FROM "message_attachment_chunks"
      WHERE "upload_id" = ${uploadId} AND "message_id" = ${params.messageId}
      ORDER BY "chunk_index" ASC
    `;
    if (rows.length < chunkTotal) {
      return NextResponse.json({ received: rows.length, total: chunkTotal });
    }

    const assembled = Buffer.concat(rows.map(row => Buffer.from(row.data)));
    await prisma.$executeRaw`DELETE FROM "message_attachment_chunks" WHERE "upload_id" = ${uploadId}`;
    if (assembled.length > MAX_ATTACHMENT_BYTES) {
      return NextResponse.json({ error: "הקובץ גדול מ־10MB" }, { status: 400 });
    }

    return persistAttachment({
      message,
      userId: auth.userId,
      bytes: assembled,
      declaredMime: typeof form.get("mime") === "string" ? String(form.get("mime")) : null,
      declaredName: typeof form.get("name") === "string" ? String(form.get("name")) : "file",
      expectedKind: parseAttachmentKind(form.get("kind")),
    });
  } catch (error: any) {
    Logger.error("Error in chunked message attachment upload", auth.userId, { error });
    return NextResponse.json({ error: error.message || "upload failed" }, { status: 500 });
  }
}
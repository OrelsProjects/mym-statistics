import { NextRequest, NextResponse } from "next/server";
import prisma from "@/app/api/_db/db";
import { ensureMessageAttachmentsSchema } from "@/lib/messageAttachments/ensureSchema";
import { readAttachmentFile } from "@/lib/messageAttachments/storage";

export const dynamic = "force-dynamic";

/** Public download for a file the owner attached to a WhatsApp message. UUID is unguessable. */
export async function GET(
  _req: NextRequest,
  { params }: { params: { attachmentId: string } },
) {
  await ensureMessageAttachmentsSchema();
  const attachment = await prisma.messageAttachment.findUnique({
    where: { id: params.attachmentId },
    include: { message: { select: { isActive: true } } },
  });
  if (!attachment || !attachment.message.isActive) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  try {
    const bytes = await readAttachmentFile({
      attachmentId: attachment.id,
      url: attachment.url,
      data: attachment.data,
    });
    const asciiName = attachment.name.replace(/[^\x20-\x7E]/g, "_").replace(/"/g, "") || "file";
    const encodedName = encodeURIComponent(attachment.name);
    return new NextResponse(new Uint8Array(bytes), {
      status: 200,
      headers: {
        "Content-Type": attachment.mime || "application/octet-stream",
        "Content-Length": String(bytes.length),
        "Content-Disposition": `inline; filename="${asciiName}"; filename*=UTF-8''${encodedName}`,
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}

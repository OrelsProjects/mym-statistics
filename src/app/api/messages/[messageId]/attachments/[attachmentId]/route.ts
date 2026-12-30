import { NextRequest, NextResponse } from "next/server";
import prisma from "@/app/api/_db/db";
import Logger from "@/loggerServer";
import { requireMessagesAccess } from "@/app/api/_utils/requireMessagesAccess";
import { ownedActiveMessage, urlStillReferenced } from "@/lib/messageAttachments/db";
import { deleteAttachmentFile } from "@/lib/messageAttachments/storage";

export const dynamic = "force-dynamic";

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { messageId: string; attachmentId: string } },
) {
  const auth = await requireMessagesAccess();
  if (!auth.ok) return auth.response;
  try {
    const message = await ownedActiveMessage(params.messageId, auth.userId);
    if (!message) return NextResponse.json({ error: "Message not found" }, { status: 404 });
    const attachment = message.attachments.find(a => a.id === params.attachmentId);
    if (!attachment) return NextResponse.json({ error: "Attachment not found" }, { status: 404 });

    await prisma.messageAttachment.delete({ where: { id: attachment.id } });
    if (!(await urlStillReferenced(attachment.url))) {
      await deleteAttachmentFile({ attachmentId: attachment.id, url: attachment.url });
    }
    return NextResponse.json({}, { status: 200 });
  } catch (error: any) {
    Logger.error("Error deleting message attachment", auth.userId, { error });
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

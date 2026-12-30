import prisma from "@/app/api/_db/db";
import {
  CANCELLATION_MESSAGE_BODY,
  CANCELLATION_MESSAGE_ICON,
  CANCELLATION_MESSAGE_ID,
  CANCELLATION_MESSAGE_SHORT_TITLE,
  CANCELLATION_MESSAGE_TITLE,
} from "@/lib/cancellationMessage";

/**
 * Creates the owner's WhatsApp cancellation message if it is missing.
 * Safe to call on every messages load: an existing row is left untouched.
 */
export async function ensureCancellationMessage(userId: string | null | undefined): Promise<void> {
  if (!userId) return;
  const existing = await prisma.message.findUnique({ where: { id: CANCELLATION_MESSAGE_ID } });
  if (existing) return;

  const folder = await prisma.folder.findFirst({
    where: { userId, isActive: true },
    orderBy: { position: "asc" },
  });
  if (!folder) return;

  const last = await prisma.message.findFirst({
    where: { userId, isActive: true },
    orderBy: { position: "desc" },
    select: { position: true },
  });

  await prisma.message.create({
    data: {
      id: CANCELLATION_MESSAGE_ID,
      userId,
      title: CANCELLATION_MESSAGE_TITLE,
      shortTitle: CANCELLATION_MESSAGE_SHORT_TITLE,
      iconCode: CANCELLATION_MESSAGE_ICON,
      body: CANCELLATION_MESSAGE_BODY,
      position: (last?.position ?? 0) + 1,
      timesUsed: 0,
      isActive: true,
      createdAt: new Date(),
    },
  });
  await prisma.messageInFolder.create({
    data: {
      folderId: folder.id,
      messageId: CANCELLATION_MESSAGE_ID,
    },
  });
}

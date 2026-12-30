import prisma from "@/app/api/_db/db";
import { ensureMessageAttachmentsSchema } from "./ensureSchema";
import type { MessageAttachmentPublic } from "./types";

export const attachmentsInclude = {
  attachments: {
    orderBy: { sortOrder: "asc" as const },
    select: {
      id: true,
      kind: true,
      url: true,
      name: true,
      size: true,
      mime: true,
      sortOrder: true,
    },
  },
};

export function serializeAttachments(
  rows: Array<{
    id: string;
    kind: string;
    url: string;
    name: string;
    size: number;
    mime: string;
    sortOrder: number;
  }> | null | undefined,
): MessageAttachmentPublic[] {
  return (rows ?? []).map(row => ({
    id: row.id,
    kind: row.kind === "image" ? "image" : "pdf",
    url: publicAttachmentUrl(row),
    name: row.name,
    size: row.size,
    mime: row.mime,
    sortOrder: row.sortOrder,
  }));
}

export function publicAttachmentUrl(row: { id: string; url: string }): string {
  if (row.url.startsWith("/api/message-files/")) return row.url;
  return `/api/message-files/${row.id}`;
}

export async function ownedActiveMessage(messageId: string, userId: string) {
  await ensureMessageAttachmentsSchema();
  return prisma.message.findFirst({
    where: { id: messageId, userId, isActive: true },
    include: attachmentsInclude,
  });
}

export async function copyAttachmentsToMessage(fromMessageId: string, toMessageId: string) {
  await ensureMessageAttachmentsSchema();
  const rows = await prisma.messageAttachment.findMany({
    where: { messageId: fromMessageId },
    orderBy: { sortOrder: "asc" },
  });
  if (!rows.length) return [];
  await prisma.messageAttachment.createMany({
    data: rows.map(row => ({
      messageId: toMessageId,
      kind: row.kind,
      url: row.url,
      name: row.name,
      size: row.size,
      mime: row.mime,
      sortOrder: row.sortOrder,
      data: row.data,
    })),
  });
  return prisma.messageAttachment.findMany({
    where: { messageId: toMessageId },
    orderBy: { sortOrder: "asc" },
  });
}

export async function urlStillReferenced(url: string, exceptId?: string): Promise<boolean> {
  await ensureMessageAttachmentsSchema();
  const count = await prisma.messageAttachment.count({
    where: { url, ...(exceptId ? { id: { not: exceptId } } : {}) },
  });
  return count > 0;
}

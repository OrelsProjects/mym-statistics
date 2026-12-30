import { Folder, Message, MessageInFolder } from "@prisma/client";
import { FolderNoCreatedAt } from "./folder";
import type { MessageAttachmentPublic } from "@/lib/messageAttachments/types";

export type MessageWithNestedFolders = Message & {
  messagesInFolder: (MessageInFolder & {
    folder: Folder | null;
  })[];
  attachments?: MessageAttachmentPublic[];
};

export type MessageNoCreatedAt = Omit<Message, "createdAt"> & {
  attachments?: MessageAttachmentPublic[];
};

export type CreateMessage = Omit<
  Message,
  "id" | "createdAt" | "userId" | "timesUsed" | "isActive"
> & {
  attachments?: MessageAttachmentPublic[];
};

export type MessageWithFolder = MessageNoCreatedAt & {
  folder: FolderNoCreatedAt | null;
};

export type MessageAttachmentKind = "pdf" | "image";

export type MessageAttachmentPublic = {
  id: string;
  kind: MessageAttachmentKind;
  url: string;
  name: string;
  size: number;
  mime: string;
  sortOrder: number;
};

export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
export const MAX_MESSAGE_IMAGES = 10;

export const PDF_MIME = "application/pdf";
export const IMAGE_MIMES = ["image/jpeg", "image/png", "image/webp"] as const;

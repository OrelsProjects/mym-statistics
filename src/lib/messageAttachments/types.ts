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
/** Stay under Vercel's ~4.5MB request body limit, including multipart overhead. */
export const MAX_SERVER_UPLOAD_BYTES = 4 * 1024 * 1024;
export const UPLOAD_CHUNK_BYTES = 3 * 1024 * 1024;
export const MAX_MESSAGE_IMAGES = 10;
export const IMAGE_MAX_EDGE_PX = 1600;
export const IMAGE_COMPRESS_QUALITY = 0.85;
export const PDF_TOO_LARGE_HE = "קובץ PDF יכול להיות עד 10MB";
export const PDF_SERVER_LIMIT_HE = "קובץ PDF גדול מדי להעלאה בבקשה אחת. נסו שוב או בחרו קובץ עד 10MB.";

export const PDF_MIME = "application/pdf";
export const IMAGE_MIMES = ["image/jpeg", "image/png", "image/webp"] as const;

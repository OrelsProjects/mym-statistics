import { NextResponse } from "next/server";
import { requireMessagesAccess } from "@/app/api/_utils/requireMessagesAccess";
import { attachmentStorageMode, blobStorageConfigured } from "@/lib/messageAttachments/storage";
import { MAX_ATTACHMENT_BYTES, MAX_SERVER_UPLOAD_BYTES } from "@/lib/messageAttachments/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireMessagesAccess();
  if (!auth.ok) return auth.response;
  return NextResponse.json({
    blob: blobStorageConfigured(),
    mode: attachmentStorageMode(),
    maxBytes: MAX_ATTACHMENT_BYTES,
    maxServerUploadBytes: MAX_SERVER_UPLOAD_BYTES,
  });
}

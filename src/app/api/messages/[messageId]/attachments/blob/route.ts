import { NextRequest, NextResponse } from "next/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { requireMessagesAccess } from "@/app/api/_utils/requireMessagesAccess";
import { ownedActiveMessage } from "@/lib/messageAttachments/db";
import { blobStorageConfigured } from "@/lib/messageAttachments/storage";
import { MAX_ATTACHMENT_BYTES } from "@/lib/messageAttachments/types";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  { params }: { params: { messageId: string } },
) {
  if (!blobStorageConfigured()) {
    return NextResponse.json({ error: "Blob storage is not configured" }, { status: 503 });
  }

  const body = (await req.json()) as HandleUploadBody;
  try {
    const json = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async () => {
        const auth = await requireMessagesAccess();
        if (!auth.ok) throw new Error("Unauthorized");
        const message = await ownedActiveMessage(params.messageId, auth.userId);
        if (!message) throw new Error("Message not found");
        return {
          allowedContentTypes: ["application/pdf", "image/jpeg", "image/png", "image/webp"],
          maximumSizeInBytes: MAX_ATTACHMENT_BYTES,
          addRandomSuffix: true,
          tokenPayload: JSON.stringify({ messageId: params.messageId, userId: auth.userId }),
        };
      },
    });
    return NextResponse.json(json);
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "upload failed" }, { status: 400 });
  }
}

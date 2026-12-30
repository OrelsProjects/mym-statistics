import { NextResponse } from "next/server";
import { requireMessagesAccess } from "@/app/api/_utils/requireMessagesAccess";
import { blobStorageConfigured } from "@/lib/messageAttachments/storage";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireMessagesAccess();
  if (!auth.ok) return auth.response;
  return NextResponse.json({ blob: blobStorageConfigured() });
}

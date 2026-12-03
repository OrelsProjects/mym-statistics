import { NextResponse } from "next/server";
import { requireDiaryAccess } from "@/lib/diary/auth";

export const dynamic = "force-dynamic";

/** Used by the catalog header to decide whether to show the «יומן משימות» button: 200 for the owner only (401/403 otherwise). */
export async function GET() {
  const auth = await requireDiaryAccess();
  if (!auth.ok) return auth.response;
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}

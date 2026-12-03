import { NextRequest, NextResponse } from "next/server";
import { requireDiaryAccess } from "@/lib/diary/auth";
import { parseDiaryText } from "@/lib/diary/parse";

export const dynamic = "force-dynamic";

/** OWNER ONLY: turn a free Hebrew sentence for Moran into a draft item (nothing is saved here). */
export async function POST(req: NextRequest) {
  const auth = await requireDiaryAccess();
  if (!auth.ok) return auth.response;
  const b = (await req.json().catch(() => null)) as { text?: unknown } | null;
  const text = typeof b?.text === "string" ? b.text.trim().slice(0, 500) : "";
  if (!text) return NextResponse.json({ error: "text" }, { status: 400 });
  return NextResponse.json({ draft: parseDiaryText(text) }, { headers: { "Cache-Control": "no-store" } });
}

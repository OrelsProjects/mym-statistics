import { NextRequest, NextResponse } from "next/server";
import prisma from "../../_db/db";
import { requireOwner } from "../../_utils/requireOwner";

export const dynamic = "force-dynamic";

/** OWNER ONLY: detach the Google account from a code (the agent can link again). */
export async function POST(req: NextRequest) {
  const auth = await requireOwner();
  if (!auth.ok) return auth.response;
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const id = typeof b?.id === "string" ? b.id.slice(0, 60) : "";
  if (!id) return NextResponse.json({ error: "bad request" }, { status: 400 });
  const row = await prisma.agentCode
    .update({ where: { id }, data: { googleEmail: null, googleName: null, googlePhoto: null, linkedAt: null, lastLoginAt: null } })
    .catch(() => null);
  if (!row) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({ code: row });
}

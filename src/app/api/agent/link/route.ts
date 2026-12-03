import { NextRequest, NextResponse } from "next/server";
import prisma from "../../_db/db";
import { normCode } from "@/lib/catalogPrices/server";
import { boundCode, getAgentIdentity } from "@/lib/agentAccount.server";

export const dynamic = "force-dynamic";

// best-effort guess limiter (per server instance): 6 attempts per 10 minutes per Google account
const tries = new Map<string, { n: number; at: number }>();
const tooMany = (key: string) => {
  const now = Date.now();
  const t = tries.get(key);
  if (!t || now - t.at > 10 * 60_000) {
    tries.set(key, { n: 1, at: now });
    return false;
  }
  t.n += 1;
  return t.n > 6;
};

/** A signed-in agent enters the code Itzik gave them once; it is checked on the server and bound to their Google email. */
export async function POST(req: NextRequest) {
  const id = await getAgentIdentity();
  if (!id) return NextResponse.json({ error: "login" }, { status: 401 });
  if (id.isStaff) return NextResponse.json({ error: "staff" }, { status: 403 });
  if (!id.verified) return NextResponse.json({ error: "unverified" }, { status: 403 });
  if (await boundCode(id.email)) return NextResponse.json({ error: "already" }, { status: 409 });
  if (tooMany(id.email)) return NextResponse.json({ error: "slow" }, { status: 429 });
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const typed = typeof b?.code === "string" ? b.code.trim().slice(0, 40) : "";
  if (typed.length < 4) return NextResponse.json({ error: "code" }, { status: 400 });
  const c = await prisma.agentCode.findUnique({ where: { code: normCode(typed) } });
  if (!c) return NextResponse.json({ error: "code" }, { status: 400 });
  if (c.googleEmail) return NextResponse.json({ error: "taken" }, { status: 409 });
  const upd = await prisma.agentCode.updateMany({
    where: { id: c.id, googleEmail: null },
    data: { googleEmail: id.email, googleName: id.name, googlePhoto: id.image, linkedAt: new Date(), lastLoginAt: new Date() },
  });
  const row = upd.count ? true : null;
  if (!row) return NextResponse.json({ error: "taken" }, { status: 409 });
  return NextResponse.json({ ok: true });
}

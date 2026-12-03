import { NextRequest, NextResponse } from "next/server";
import prisma from "@/app/api/_db/db";
import { normCode } from "@/lib/catalogPrices/server";
import { agentSessionCookie } from "@/lib/agentCodeSession.server";
import { clientIp, makeAttemptLimiter } from "@/lib/agentCodeSession";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store" };

const limiter = makeAttemptLimiter(8, 15 * 60_000);

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

/** Public: enter the agent code Itzik issued. No Google. Sets a long-lived httpOnly session cookie. */
export async function POST(req: NextRequest) {
  const ip = clientIp(req.headers);
  const key = `ip:${ip}`;
  if (limiter.blocked(key)) {
    return json({ error: "slow", message: "ניסיתם יותר מדי פעמים. נסו שוב בעוד כמה דקות." }, 429);
  }

  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const typed = typeof b?.code === "string" ? b.code.trim().slice(0, 40) : "";
  if (typed.length < 2) {
    return json({ error: "empty", message: "נא להזין את קוד הסוכן שקיבלתם מהאתר." }, 400);
  }

  const row = await prisma.agentCode.findUnique({ where: { code: normCode(typed) } });
  if (!row) {
    const over = limiter.failed(key);
    const message = over
      ? "ניסיתם יותר מדי פעמים. נסו שוב בעוד כמה דקות."
      : "הקוד לא נמצא. בדקו את הקוד שקיבלתם מהאתר ונסו שוב.";
    return json({ error: over ? "slow" : "code", message }, over ? 429 : 401);
  }

  limiter.clear(key);
  await prisma.agentCode.update({ where: { id: row.id }, data: { lastLoginAt: new Date() } }).catch(() => undefined);
  const cookie = agentSessionCookie(row.code);
  const res = json({ ok: true, code: row.code, name: row.agentName || row.code });
  res.cookies.set(cookie.name, cookie.value, cookie.options);
  return res;
}

import { NextResponse } from "next/server";
import { clearAgentSessionCookie } from "@/lib/agentCodeSession.server";

export const dynamic = "force-dynamic";

/** Clear the agent-code session cookie. Does not affect a staff Google session. */
export async function POST() {
  const cookie = clearAgentSessionCookie();
  const res = NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  res.cookies.set(cookie.name, cookie.value, cookie.options);
  return res;
}

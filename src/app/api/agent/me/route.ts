import { NextRequest, NextResponse } from "next/server";
import type { AgentCode } from "@prisma/client";
import prisma from "../../_db/db";
import { getAgentIdentity, resolveAgentCode } from "@/lib/agentAccount.server";
import { getAgentCodeSession } from "@/lib/agentCodeSession.server";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store" };

async function quotesFor(code: string, want: boolean) {
  if (!want) return undefined;
  return prisma.packageQuote.findMany({
    where: { agentCode: code },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: { id: true, createdAt: true, format: true, packageUrl: true, groupType: true, tier: true, people: true, dates: true, days: true, itemCount: true, totalFixed: true },
  });
}

function codePayload(row: AgentCode, quotes: unknown) {
  return {
    signedIn: true,
    staff: false,
    linked: true,
    via: "code" as const,
    name: row.agentName || row.code,
    email: row.agentEmail || undefined,
    image: null,
    code: row.code,
    contact: { agentName: row.agentName, agentPhone: row.agentPhone, agentEmail: row.agentEmail },
    quotes,
  };
}

/**
 * The signed-in agent's own area: profile, whether a code is bound, the contact on that code,
 * and (with ?quotes=1) their own past quote requests. Accepts either the agent-code session cookie
 * or a Google session. Never returns the price list or anything about other agents.
 */
export async function GET(req: NextRequest) {
  const wantQuotes = req.nextUrl.searchParams.get("quotes") === "1";
  const id = await getAgentIdentity();
  if (!id) {
    const row = await getAgentCodeSession();
    if (!row) return NextResponse.json({ signedIn: false }, { headers: NO_STORE });
    return NextResponse.json(codePayload(row, await quotesFor(row.code, wantQuotes)), { headers: NO_STORE });
  }
  const profile = { name: id.name, email: id.email, image: id.image };
  const code = await resolveAgentCode(id);
  if (id.isStaff && !code) return NextResponse.json({ signedIn: true, staff: true, linked: false, via: "google", ...profile }, { headers: NO_STORE });
  if (!code) return NextResponse.json({ signedIn: true, staff: false, linked: false, verified: id.verified, via: "google", ...profile }, { headers: NO_STORE });
  return NextResponse.json(
    {
      signedIn: true,
      staff: id.isStaff,
      linked: true,
      via: "google",
      ...profile,
      code: code.code,
      contact: { agentName: code.agentName, agentPhone: code.agentPhone, agentEmail: code.agentEmail },
      quotes: await quotesFor(code.code, wantQuotes),
    },
    { headers: NO_STORE },
  );
}

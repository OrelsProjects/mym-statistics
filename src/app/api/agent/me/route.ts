import { NextRequest, NextResponse } from "next/server";
import prisma from "../../_db/db";
import { getAgentIdentity, resolveAgentCode } from "@/lib/agentAccount.server";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store" };

/**
 * The signed-in agent's own area: profile, whether a code is bound to their Google account, the contact on that code,
 * and (with ?quotes=1) their own past quote requests. Never returns the price list or anything about other agents.
 */
export async function GET(req: NextRequest) {
  const id = await getAgentIdentity();
  if (!id) return NextResponse.json({ signedIn: false }, { headers: NO_STORE });
  const profile = { name: id.name, email: id.email, image: id.image };
  if (id.isStaff) return NextResponse.json({ signedIn: true, staff: true, ...profile }, { headers: NO_STORE });
  const code = await resolveAgentCode(id);
  if (!code) return NextResponse.json({ signedIn: true, staff: false, linked: false, verified: id.verified, ...profile }, { headers: NO_STORE });
  const wantQuotes = req.nextUrl.searchParams.get("quotes") === "1";
  const quotes = wantQuotes
    ? await prisma.packageQuote.findMany({
        where: { agentCode: code.code },
        orderBy: { createdAt: "desc" },
        take: 50,
        select: { id: true, createdAt: true, format: true, packageUrl: true, groupType: true, tier: true, people: true, dates: true, days: true, itemCount: true, totalFixed: true },
      })
    : undefined;
  return NextResponse.json(
    {
      signedIn: true,
      staff: false,
      linked: true,
      ...profile,
      code: code.code,
      contact: { agentName: code.agentName, agentPhone: code.agentPhone, agentEmail: code.agentEmail },
      quotes,
    },
    { headers: NO_STORE },
  );
}

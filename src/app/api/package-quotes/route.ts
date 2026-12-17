import { NextRequest, NextResponse } from "next/server";
import prisma from "../_db/db";
import Logger from "../../../loggerServer";
import { requireOwner } from "../_utils/requireOwner";
import { LIST_NAMES, applyConsumerPrices, listPrices, normCode, type ListNo } from "@/lib/catalogPrices/server";
import { visiblePackageItems } from "@/lib/removedCatalogItems.server";
import { decodePackageToken, monthOf, seasonOfMonth, totalOf, withQty } from "@/app/(content)/sochnim/packageData";
import { fileName, makeDocx, makePdf, quoteData } from "@/app/(content)/sochnim/quoteDoc";

export const dynamic = "force-dynamic";

const str = (v: unknown, max: number): string | null => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);
const PHONE = /^[+\d][\d\s-]{6,19}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * PUBLIC: a travel agent asked for a quote file in the package builder. Stores the request (nothing is sent anywhere)
 * and returns the generated .pdf / .docx. Items and prices are re-derived on the server from the public package link,
 * never taken from the client.
 */
export async function POST(req: NextRequest) {
  try {
    const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!b) return NextResponse.json({ error: "bad request" }, { status: 400 });
    const format = b.format === "pdf" || b.format === "docx" ? b.format : null;
    const packageUrl = str(b.packageUrl, 600);
    if (!format || !packageUrl) return NextResponse.json({ error: "bad request" }, { status: 400 });
    let url: URL;
    try {
      url = new URL(packageUrl);
    } catch {
      return NextResponse.json({ error: "link" }, { status: 400 });
    }
    // Two paths. With an agent code: looked up server-side by exact code; name/phone/email come from the code's record.
    // Without a code: a regular visitor, who must give full name, mobile and email (no ID number); consumer prices.
    const typedCode = str(b.agentCode, 40);
    let list: ListNo = 1;
    let agentCode: string | null = null;
    let agentName: string | null;
    let agentPhone: string | null;
    let agentEmail: string | null;
    let requesterType: "agent" | "visitor";
    if (typedCode) {
      const c = await prisma.agentCode.findUnique({ where: { code: normCode(typedCode) } });
      if (!c) return NextResponse.json({ error: "code" }, { status: 400 });
      requesterType = "agent";
      agentCode = c.code;
      list = (c.list === 2 || c.list === 3 ? c.list : 1) as ListNo;
      agentName = c.agentName || str(b.agentName, 80);
      agentPhone = c.agentPhone || str(b.agentPhone, 30);
      agentEmail = c.agentEmail || str(b.agentEmail, 120);
      if (!agentName || agentName.length < 2) return NextResponse.json({ error: "name" }, { status: 400 });
      if (agentPhone && !PHONE.test(agentPhone)) return NextResponse.json({ error: "phone" }, { status: 400 });
      if (agentEmail && !EMAIL.test(agentEmail)) return NextResponse.json({ error: "email" }, { status: 400 });
    } else {
      requesterType = "visitor";
      agentName = str(b.agentName, 80);
      agentPhone = str(b.agentPhone, 30);
      agentEmail = str(b.agentEmail, 120);
      if (!agentName || agentName.length < 2) return NextResponse.json({ error: "name" }, { status: 400 });
      if (!agentPhone || !PHONE.test(agentPhone) || agentPhone.replace(/\D/g, "").length < 9) return NextResponse.json({ error: "phone" }, { status: 400 });
      if (!agentEmail || !EMAIL.test(agentEmail)) return NextResponse.json({ error: "email" }, { status: 400 });
    }
    await applyConsumerPrices();
    const m = url.pathname.match(/^\/k\/([^/]+)$/);
    const pkg = m ? decodePackageToken(decodeURIComponent(m[1]), await visiblePackageItems()) : null;
    if (!pkg) return NextResponse.json({ error: "link" }, { status: 400 });
    const q = (k: string) => str(url.searchParams.get(k), 40);
    const pc = b.surface === "pc";
    if (typedCode && pc) list = 3;
    const notesIn = b.notes && typeof b.notes === "object" && !Array.isArray(b.notes) ? (b.notes as Record<string, unknown>) : {};
    const noteOf = (id: string) => {
      const v = notesIn[id];
      return typeof v === "string" ? v.trim().slice(0, 500) : "";
    };
    const items = withQty(pkg.items, pkg.people);
    const prices = await listPrices(list, items.map(i => i.id));
    const amountOf = (i: (typeof items)[number]) => (pc && typedCode ? (prices[i.id] ?? null) : (prices[i.id] ?? i.amount));
    const linePrice = (i: (typeof items)[number]) => {
      const unit = amountOf(i);
      return unit == null ? null : unit * Math.max(1, i.qty ?? 1);
    };
    const t = totalOf(items.map(i => ({ ...i, amount: amountOf(i) })));
    const row = await prisma.packageQuote.create({
      data: {
        agentName,
        agentPhone,
        agentEmail,
        format,
        packageUrl: `https://www.0542444505.com${url.pathname}${url.search}`,
        groupType: q("g"),
        tier: q("t"),
        people: pkg.people,
        dates: q("d"),
        days: q("y"),
        hours: q("h"),
        itemCount: items.length,
        totalFixed: t.sum,
        items: items.map(i => ({ id: i.id, name: i.name, price: linePrice(i), qty: i.qty ?? 1, token: i.token, note: noteOf(i.id) })),
        agentCode,
        requesterType,
        priceList: list,
      },
      select: { id: true, createdAt: true },
    });
    const meta = { group: q("g"), tier: q("t"), people: pkg.people, dates: q("d"), days: q("y"), hours: q("h") };
    const data = quoteData({
      items,
      agent: { name: agentName, phone: agentPhone ?? undefined, email: agentEmail ?? undefined },
      meta: { ...meta, season: seasonOfMonth(monthOf(meta.dates).month) },
      link: `https://www.0542444505.com${url.pathname}${url.search}`,
      prices,
      strictPrices: !!(typedCode && pc),
      itemNotes: Object.fromEntries(pkg.items.map(i => [i.id, noteOf(i.id)]).filter(([, n]) => n)),
      priceNote: typedCode && pc ? "המחירים בהצעה הם מחירי סוכן בלבד." : list === 1 ? undefined : `המחירים בהצעה לפי ${LIST_NAMES[list]} (קוד סוכן אישי); פריט שאין לו מחיר במחירון זה מופיע במחיר לצרכן.`,
    });
    let bytes: Uint8Array;
    if (format === "pdf") {
      const origin = req.nextUrl.origin;
      const fonts = await Promise.all(
        ["IBMPlexSansHebrew-Regular.ttf", "IBMPlexSansHebrew-Bold.ttf"].map(f => fetch(`${origin}/fonts/${f}`).then(r => {
          if (!r.ok) throw new Error("font " + r.status);
          return r.arrayBuffer();
        })),
      );
      bytes = await makePdf(data, { fonts });
    } else bytes = await makeDocx(data);
    return new NextResponse(Buffer.from(bytes), {
      status: 200,
      headers: {
        "Content-Type": format === "pdf" ? "application/pdf" : "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${fileName(format)}"`,
        "Cache-Control": "no-store",
        "X-Quote-Id": row.id,
        "X-Agent-Code": agentCode ? "1" : "0",
      },
    });
  } catch (error: any) {
    Logger.error("Error saving package quote", "public", { error });
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

/** Owner only: list of the quote requests. */
export async function GET() {
  const auth = await requireOwner();
  if (!auth.ok) return auth.response;
  const quotes = await prisma.packageQuote.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
  return NextResponse.json({ quotes }, { status: 200, headers: { "Cache-Control": "no-store" } });
}

/** Owner only: mark one quote request as opened (sets viewedAt the first time). Returns the new unread count. */
export async function PATCH(req: NextRequest) {
  const auth = await requireOwner();
  if (!auth.ok) return auth.response;
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const id = typeof b?.id === "string" ? b.id.slice(0, 80) : "";
  if (!id) return NextResponse.json({ error: "bad request" }, { status: 400 });
  await prisma.packageQuote.updateMany({ where: { id, viewedAt: null }, data: { viewedAt: new Date() } });
  const unread = await prisma.packageQuote.count({ where: { viewedAt: null } });
  return NextResponse.json({ ok: true, unread }, { headers: { "Cache-Control": "no-store" } });
}

/** Owner only: delete one quote request (agent quote, visitor quote or lodging request) by id. Deletes only that row. */
export async function DELETE(req: NextRequest) {
  const auth = await requireOwner();
  if (!auth.ok) return auth.response;
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const fromQuery = req.nextUrl.searchParams.get("id");
  const raw = typeof b?.id === "string" ? b.id : fromQuery;
  const id = typeof raw === "string" ? raw.trim().slice(0, 80) : "";
  if (!id) return NextResponse.json({ error: "bad request" }, { status: 400, headers: { "Cache-Control": "no-store" } });
  try {
    const res = await prisma.packageQuote.deleteMany({ where: { id } });
    const unread = await prisma.packageQuote.count({ where: { viewedAt: null } });
    if (res.count === 0) return NextResponse.json({ error: "not found", unread }, { status: 404, headers: { "Cache-Control": "no-store" } });
    return NextResponse.json({ ok: true, deleted: res.count, unread }, { headers: { "Cache-Control": "no-store" } });
  } catch (error: any) {
    Logger.error("Error deleting package quote", auth.userId, { error });
    return NextResponse.json({ error: "Server error" }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}

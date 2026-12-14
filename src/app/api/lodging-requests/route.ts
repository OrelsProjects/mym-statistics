import { NextRequest, NextResponse } from "next/server";
import prisma from "../_db/db";
import Logger from "../../../loggerServer";
import { lodgingUnitById } from "@/app/(content)/deepsiam/lodgingUnits";
import { CERT_LEVELS, formatHebrewDate, isCertLevel, LODGING_BOOKING_ENABLED, lodgingReference, MIN_NIGHTS, nis } from "@/app/(content)/deepsiam/lodgingReference";

export const dynamic = "force-dynamic";

const PHONE = /^[+\d][\d\s()-]{8,20}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ISO = /^\d{4}-\d{2}-\d{2}$/;

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const num = (v: unknown, min: number, max: number) => {
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isInteger(n) || n < min || n > max) return null;
  return n;
};

function todayJerusalem() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

function nightsBetween(a: string, b: string) {
  const [ay, am, ad] = a.split("-").map(Number);
  const [by, bm, bd] = b.split("-").map(Number);
  const start = Date.UTC(ay, am - 1, ad);
  const end = Date.UTC(by, bm - 1, bd);
  return Math.round((end - start) / 86400000);
}

/**
 * Public lodging request. Saved in the existing quote-request table (format "lodging")
 * so it shows up for the club next to other leads. Nothing is sent to Mini Hotel, ScubaCloud, or deepsiam.co.il.
 */
export async function POST(req: NextRequest) {
  if (!LODGING_BOOKING_ENABLED) return NextResponse.json({ message: "המודול אינו פעיל כרגע." }, { status: 404 });
  try {
    const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!b) return NextResponse.json({ message: "בקשה לא תקינה." }, { status: 400 });

    const name = str(b.name, 80);
    const phone = str(b.phone, 30);
    const email = str(b.email, 120);
    const cert = str(b.cert, 40) || CERT_LEVELS[0];
    const notes = str(b.notes, 800);
    const unit = lodgingUnitById(str(b.unitId, 40));
    const checkIn = str(b.checkIn, 10);
    const checkOut = str(b.checkOut, 10);
    const adults = num(b.adults, 0, 12);
    const divers = num(b.divers, 0, 12);
    const kids = num(b.kids, 0, 8);
    const rooms = num(b.rooms, 1, 4);

    if (name.length < 2) return NextResponse.json({ message: "נא למלא שם מלא." }, { status: 400 });
    if (!phone || !PHONE.test(phone) || phone.replace(/\D/g, "").length < 9) return NextResponse.json({ message: "נא למלא טלפון תקין." }, { status: 400 });
    if (email && !EMAIL.test(email)) return NextResponse.json({ message: "הדוא״ל אינו תקין." }, { status: 400 });
    if (!isCertLevel(cert)) return NextResponse.json({ message: "דרגת ההסמכה אינה מוכרת." }, { status: 400 });
    if (!unit) return NextResponse.json({ message: "היחידה לא נמצאה." }, { status: 400 });
    if (!ISO.test(checkIn) || !ISO.test(checkOut)) return NextResponse.json({ message: "התאריכים אינם תקינים." }, { status: 400 });
    if (adults == null || divers == null || kids == null || rooms == null) return NextResponse.json({ message: "מספר האורחים אינו תקין." }, { status: 400 });
    if (adults + divers + kids < 1) return NextResponse.json({ message: "נא לבחור לפחות אורח אחד." }, { status: 400 });

    const today = todayJerusalem();
    if (checkIn < today) return NextResponse.json({ message: "תאריך הכניסה כבר עבר." }, { status: 400 });
    const nights = nightsBetween(checkIn, checkOut);
    if (nights < MIN_NIGHTS) return NextResponse.json({ message: `מינימום ${MIN_NIGHTS} לילות.` }, { status: 400 });

    const kindLabel = unit.kind === "dive" ? "לינת צוללים" : "לינה פרטית";
    const priceLines = unit.kind === "dive"
      ? [
          unit.packagePrice != null && unit.packageLabel ? `${unit.packageLabel} ללילה: ${nis(unit.packagePrice)}` : "",
          unit.listPrice != null ? `מחירון ללילה: ${nis(unit.listPrice)}` : "",
        ].filter(Boolean)
      : ["מחיר: באישור מול המועדון"];
    const summary = [
      "בקשת לינה — מועדון צלילה דיפ סיאם",
      `יחידה: ${unit.name} (${kindLabel})`,
      `כניסה: ${formatHebrewDate(checkIn)}`,
      `יציאה: ${formatHebrewDate(checkOut)}`,
      `לילות: ${nights}`,
      `אורחים: ${adults} מבוגרים, ${divers} צוללים, ${kids} ילדים${unit.kind === "private" ? `, ${rooms} יחידות` : ""}`,
      ...priceLines,
      `שם: ${name}`,
      `טלפון: ${phone}`,
      email ? `דוא״ל: ${email}` : "",
      `הסמכה: ${cert}`,
      notes ? `הערות: ${notes}` : "",
      "הזמינות תאושר סופית מול המועדון.",
    ].filter(Boolean).join("\n");

    const row = await prisma.packageQuote.create({
      data: {
        agentName: name,
        agentPhone: phone,
        agentEmail: email || null,
        format: "lodging",
        packageUrl: "https://www.0542444505.com/deepsiam/lodging-booking",
        groupType: kindLabel,
        tier: cert,
        people: `${adults} מבוגרים, ${divers} צוללים, ${kids} ילדים`,
        dates: `${checkIn} – ${checkOut}`,
        days: String(nights),
        hours: unit.kind === "private" ? String(rooms) : null,
        itemCount: 1,
        totalFixed: 0,
        items: [{
          id: unit.id,
          name: unit.name,
          price: null,
          listPrice: unit.listPrice,
          packagePrice: unit.packagePrice,
          packageLabel: unit.packageLabel,
          note: summary,
        }],
        agentCode: null,
        requesterType: "visitor",
        priceList: null,
      },
      select: { id: true },
    });

    const reference = lodgingReference(row.id);
    const withRef = `מספר פנייה: ${reference}\n${summary}`;
    await prisma.packageQuote.update({
      where: { id: row.id },
      data: { items: [{
        id: unit.id,
        name: unit.name,
        price: null,
        listPrice: unit.listPrice,
        packagePrice: unit.packagePrice,
        packageLabel: unit.packageLabel,
        note: withRef,
      }] },
    });

    return NextResponse.json({ reference, summary: withRef }, { headers: { "Cache-Control": "no-store" } });
  } catch (error: any) {
    Logger.error("Error saving lodging request", "public", { error });
    return NextResponse.json({ message: "לא הצלחנו לשמור את הבקשה. נסו שוב בעוד רגע." }, { status: 500 });
  }
}

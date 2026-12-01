import React from "react";
import Link from "next/link";
import { ChevronLeft, ExternalLink, MapPin, MessageCircle, Phone } from "lucide-react";
import { ShareButton } from "../prices/priceViews";
import Gallery from "../sochnim/gallery";
import { dtAllProductIds, dtCat, dtCover, dtCrumbs, dtProductsOf, type Block, type DtCategory, type DtInfo, type DtProduct } from "./catalog";

const BLUE = "#03B1DB";
const ORANGE = "#F48120";

export function DtHeader({ title, subtitle, small }: { title: string; subtitle?: string; small?: boolean }) {
  return (
    <header className="rgb-ring rounded-[1.75rem]">
      <div className="relative overflow-hidden rounded-[1.75rem] bg-[#06121C] px-5 pb-5 pt-5 text-white">
        <div className="pointer-events-none absolute -left-16 -top-20 h-52 w-52 rounded-full opacity-30 blur-3xl" style={{ background: ORANGE }} />
        <div className="pointer-events-none absolute bottom-[-5rem] right-0 h-52 w-52 rounded-full opacity-30 blur-3xl" style={{ background: BLUE }} />
        <div className="relative flex items-center gap-3">
          <span className="flex h-12 w-16 shrink-0 items-center justify-center rounded-2xl bg-white px-1.5 shadow-[0_4px_14px_rgba(3,177,219,0.45)]">
            <img src="/deeptours/logo.svg" alt="דיפ טורס" className="h-10 w-auto" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold tracking-[0.2em] text-white/60">deeptours.co.il</p>
            <h1 className={`rgb-text break-words font-black leading-tight ${small ? "text-2xl" : "text-[1.9rem]"}`}>{title}</h1>
          </div>
        </div>
        {subtitle && <p className="relative mt-2 text-sm font-semibold text-white/70">{subtitle}</p>}
      </div>
    </header>
  );
}

export function DtCrumbs({ path }: { path: string }) {
  const list = dtCrumbs(path);
  return (
    <nav aria-label="ניווט" className="-mx-1 flex items-center gap-1 overflow-x-auto px-1 text-sm font-bold text-[#64748B] scrollbar-hide">
      {list.map((c, i) => (
        <React.Fragment key={c.path}>
          {i > 0 && <ChevronLeft className="h-4 w-4 shrink-0 text-[#CBD5E1]" />}
          <Link href={c.path} className="shrink-0 rounded-full bg-white px-3 py-1 ring-1 ring-[#E2E8F0]">{c.title}</Link>
        </React.Fragment>
      ))}
    </nav>
  );
}

export function DtTile({ c, title }: { c: DtCategory; title?: string }) {
  const img = dtCover(c);
  return (
    <Link href={c.path} className="group relative block overflow-hidden rounded-[1.25rem] bg-white shadow-[0_6px_22px_rgba(15,23,42,0.12)] ring-1 ring-[#E2E8F0]">
      <span className="rgb-bar absolute inset-x-0 top-0 z-10 h-1" />
      {img ? (
        <img src={img} alt="" loading="lazy" className="block aspect-[16/10] w-full object-cover" />
      ) : (
        <span className="block aspect-[16/10] w-full bg-[#F1F5F9]" />
      )}
      <span className="block px-3.5 py-2.5 text-lg font-black leading-tight text-[#0F172A]">{title ?? c.title}</span>
    </Link>
  );
}

function PriceChip({ price, big }: { price: string | null; big?: boolean }) {
  if (!price) return <span className="text-xs font-semibold text-[#94A3B8]">ללא מחיר באתר</span>;
  return (
    <span className={`flex flex-col rounded-2xl ${big ? "px-4 py-2" : "px-3 py-1"}`} style={{ background: `${ORANGE}14`, boxShadow: `inset 0 0 0 1px ${ORANGE}40` }}>
      {big && <span className="text-[0.7rem] font-bold text-[#64748B]">רמת מחירים</span>}
      <span className={`${big ? "text-xl" : "text-sm"} font-black text-[#0F172A]`}>{price}</span>
    </span>
  );
}

export function DtCard({ p }: { p: DtProduct }) {
  return (
    <article className="overflow-hidden rounded-[1.25rem] bg-white shadow-[0_4px_18px_rgba(15,23,42,0.08)] ring-1 ring-[#E2E8F0]">
      <Link href={p.path} className="block">
        {p.thumb ? <img src={p.thumb} alt="" loading="lazy" className="aspect-[16/9] w-full object-cover" /> : <span className="block aspect-[16/9] w-full bg-[#F1F5F9]" />}
        <div className="flex flex-col gap-1 px-3.5 pb-2 pt-3">
          <h3 className="break-words text-base font-extrabold leading-snug text-[#0F172A]">{p.name}</h3>
          {p.short && <p className="line-clamp-3 break-words text-sm font-medium leading-snug text-[#64748B]">{p.short}</p>}
        </div>
      </Link>
      <div className="flex items-center justify-between gap-2 px-3.5 pb-3">
        <PriceChip price={p.price} />
        <ShareButton token={p.shareToken} title={p.name} basePath="/s" />
      </div>
    </article>
  );
}

export function DtBlocks({ blocks }: { blocks: Block[] }) {
  const out: React.ReactNode[] = [];
  let list: string[] = [];
  const flush = (k: number) => {
    if (list.length) out.push(<ul key={`ul${k}`} className="list-disc space-y-1 pr-5">{list.map((t, i) => <li key={i}>{t}</li>)}</ul>);
    list = [];
  };
  blocks.forEach((b, k) => {
    if (b.t === "li") { list.push(b.text); return; }
    flush(k);
    if (b.t === "h") out.push(<h2 key={k} className="pt-2 text-lg font-black leading-snug text-[#0F172A]">{b.text}</h2>);
    else if (b.t === "h3") out.push(<h3 key={k} className="pt-1 text-base font-extrabold text-[#0F172A]">{b.text}</h3>);
    else if (b.t === "a" && b.href) out.push(
      <a key={k} href={b.href} target="_blank" rel="noopener noreferrer" className="inline-flex w-fit items-center gap-1 font-bold underline" style={{ color: BLUE }}>
        {b.text} <ExternalLink className="h-3.5 w-3.5" />
      </a>,
    );
    else out.push(<p key={k} className="whitespace-pre-line">{b.text}</p>);
  });
  flush(blocks.length);
  return <div className="flex flex-col gap-2 break-words text-[0.95rem] leading-relaxed text-[#334155]">{out}</div>;
}

const card = "rounded-[1.5rem] bg-white px-4 py-4 shadow-[0_4px_18px_rgba(15,23,42,0.06)] ring-1 ring-[#E2E8F0]";

/** Full attraction view; used inside the site and on the public share page (standalone: no internal links). */
export function DtProductDetail({ p, standalone }: { p: DtProduct; standalone?: boolean }) {
  const specs = p.specs.filter(s => s.label !== "רמת מחירים");
  return (
    <div className="flex flex-col gap-4">
      <Gallery images={p.images.length ? p.images : p.thumb ? [p.thumb] : []} alt={p.name} />
      <section className="overflow-hidden rounded-[1.5rem] bg-white shadow-[0_8px_30px_rgba(15,23,42,0.08)] ring-1 ring-[#E2E8F0]">
        <div className="rgb-bar h-1.5 w-full" />
        <div className="flex flex-col gap-3 px-4 pb-4 pt-3">
          <h1 className="break-words text-2xl font-black leading-tight text-[#0F172A]">{p.name}</h1>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <PriceChip price={p.price} big />
            <ShareButton token={p.shareToken} title={p.name} basePath="/s" label="שיתוף המוצר" />
          </div>
          {specs.length > 0 && (
            <dl className="grid grid-cols-2 gap-2">
              {specs.map(s => (
                <div key={s.label} className="rounded-xl bg-[#F8FAFC] px-3 py-2 ring-1 ring-[#E2E8F0]">
                  <dt className="text-[0.7rem] font-bold text-[#64748B]">{s.label}</dt>
                  <dd className="break-words text-sm font-extrabold text-[#0F172A]">{s.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </section>
      {p.content.length > 0 && <section className={card}><DtBlocks blocks={p.content} /></section>}
      {p.qa.length > 0 && (
        <section className={card}>
          <h2 className="pb-2 text-lg font-black text-[#0F172A]">שאלות ותשובות</h2>
          <div className="flex flex-col gap-2">
            {p.qa.map((q, i) => (
              <details key={i} className="rounded-xl bg-[#F8FAFC] px-3 py-2 ring-1 ring-[#E2E8F0]">
                <summary className="cursor-pointer font-extrabold text-[#0F172A]">{q.q}</summary>
                <div className="pt-2"><DtBlocks blocks={q.a} /></div>
              </details>
            ))}
          </div>
        </section>
      )}
      {p.map && (
        <a href={`https://maps.google.com/maps?q=${encodeURIComponent(p.map)}`} target="_blank" rel="noopener noreferrer" className={`${card} flex items-center gap-3 !py-3`}>
          <MapPin className="h-5 w-5 shrink-0" style={{ color: BLUE }} />
          <span className="text-sm font-extrabold text-[#0F172A]">מיקום במפה</span>
        </a>
      )}
      <a href="tel:054-2444505" className="rgb-ring rounded-[1.5rem]">
        <span className="flex items-center gap-3 rounded-[1.5rem] bg-[#06121C] px-4 py-4 text-white">
          <span className="rgb-bg flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"><Phone className="h-5 w-5" /></span>
          <span className="flex flex-col">
            <span className="text-base font-extrabold">חייגו אלינו למידע נוסף</span>
            <span className="text-sm font-semibold text-white/75" dir="ltr">054-2444505</span>
          </span>
        </span>
      </a>
      <a href="https://wa.me/972542444505?text=%D7%94%D7%99%D7%99%20%D7%90%D7%A4%D7%A9%D7%A8%20%D7%9C%D7%A7%D7%91%D7%9C%20%D7%A4%D7%A8%D7%98%D7%99%D7%9D" target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 rounded-2xl bg-[#25D366] px-4 py-3 text-base font-extrabold text-white shadow-[0_6px_18px_rgba(37,211,102,0.35)]">
        <MessageCircle className="h-5 w-5" /> WhatsApp
      </a>
      {!standalone && (
        <a href={p.source} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-1.5 text-xs font-bold text-[#94A3B8]">
          המקור באתר deeptours.co.il <ExternalLink className="h-3.5 w-3.5" />
        </a>
      )}
    </div>
  );
}

export function DtCategoryView({ c }: { c: DtCategory }) {
  const subs = c.subs.map(dtCat).filter(s => s && dtAllProductIds(s).length > 0);
  const list = dtProductsOf(c);
  return (
    <div className="flex flex-col gap-4">
      {subs.length > 0 && <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">{subs.map(s => <DtTile key={s.id} c={s} />)}</div>}
      {c.intro.length > 0 && <section className={card}><DtBlocks blocks={c.intro} /></section>}
      {list.length > 0 && <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">{list.map(p => <DtCard key={p.id} p={p} />)}</div>}
      {!subs.length && !list.length && (
        <p className="rounded-[1.5rem] bg-white px-5 py-8 text-center text-sm font-semibold text-[#94A3B8] ring-1 ring-[#E2E8F0]">אין כרגע אטרקציות בקטגוריה הזו באתר המקורי.</p>
      )}
    </div>
  );
}

export function DtInfoView({ i }: { i: DtInfo }) {
  return (
    <div className="flex flex-col gap-4">
      {i.images.length > 0 && <Gallery images={i.images} alt={i.title} />}
      {i.content.length > 0 && <section className={card}><DtBlocks blocks={i.content} /></section>}
      <a href={i.source} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-1.5 text-xs font-bold text-[#94A3B8]">
        המקור באתר deeptours.co.il <ExternalLink className="h-3.5 w-3.5" />
      </a>
    </div>
  );
}

export function DtInfoLink({ i }: { i: DtInfo }) {
  return (
    <Link href={i.path} className="flex items-center gap-3 rounded-2xl bg-white p-2.5 shadow-sm ring-1 ring-[#E2E8F0]">
      {i.images[0] ? <img src={i.images[0]} alt="" loading="lazy" className="h-14 w-14 shrink-0 rounded-xl object-cover" /> : <span className="h-14 w-14 shrink-0 rounded-xl bg-[#F1F5F9]" />}
      <span className="min-w-0 flex-1 break-words text-sm font-extrabold text-[#0F172A]">{i.title}</span>
      <ChevronLeft className="h-4 w-4 shrink-0 text-[#CBD5E1]" />
    </Link>
  );
}

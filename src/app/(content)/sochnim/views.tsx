import React from "react";
import Link from "next/link";
import { ChevronLeft, ExternalLink, MessageCircle, Phone } from "lucide-react";
import { ShareButton } from "../prices/priceViews";
import Gallery from "./gallery";
import { coverOf, countProducts, crumbs, getCategory, productsOf, promotedOf, type Block, type Category, type Product } from "./catalog";

export const ORANGE = "#F95C19";

export function SochnimHeader({ title, subtitle, small }: { title: string; subtitle?: string; small?: boolean }) {
  return (
    <header className="rgb-ring rounded-[1.75rem]">
      <div className="relative overflow-hidden rounded-[1.75rem] bg-[#070B1A] px-5 pb-5 pt-5 text-white">
        <div className="pointer-events-none absolute -left-16 -top-20 h-52 w-52 rounded-full bg-[#F95C19] opacity-30 blur-3xl" />
        <div className="pointer-events-none absolute bottom-[-5rem] right-0 h-52 w-52 rounded-full bg-[#2979FF] opacity-30 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <img src="/sochnim/logo.svg" alt="הסוכנים" className="h-12 w-12 shrink-0 drop-shadow-[0_4px_14px_rgba(249,92,25,0.5)]" />
          <div className="min-w-0">
            <p className="text-xs font-bold tracking-[0.2em] text-white/60">הסוכנים · sochnim.net</p>
            <h1 className={`rgb-text font-black leading-tight ${small ? "text-2xl" : "text-[1.9rem]"}`}>{title}</h1>
          </div>
        </div>
        {subtitle && <p className="relative mt-2 text-sm font-semibold text-white/70">{subtitle}</p>}
      </div>
    </header>
  );
}

export function Crumbs({ path }: { path: string }) {
  const list = crumbs(path);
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

export function CategoryTile({ path, title, banner, text }: { path: string; title: string; banner?: string | null; text?: string }) {
  const c = getCategory(path);
  const img = banner ?? promotedOf(path)?.image ?? (c ? coverOf(c) : null);
  const n = c ? countProducts(c) : 0;
  return (
    <Link href={path} className="group relative block aspect-[16/10] overflow-hidden rounded-[1.25rem] bg-[#0B1224] shadow-[0_6px_22px_rgba(15,23,42,0.12)]">
      {img && <img src={img} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition group-active:scale-105" />}
      <span className="absolute inset-0 bg-gradient-to-t from-[#070B1A] via-[#070B1A]/40 to-transparent" />
      <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3 text-white">
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="text-lg font-black leading-tight drop-shadow">{title}</span>
          {text && <span className="line-clamp-2 text-xs font-semibold leading-snug text-white/80">{text}</span>}
        </span>
        {n > 0 && <span className="shrink-0 rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-extrabold backdrop-blur">{n}</span>}
      </span>
      <span className="rgb-bar absolute inset-x-0 top-0 h-1" />
    </Link>
  );
}

export function ProductCard({ p }: { p: Product }) {
  return (
    <article className="overflow-hidden rounded-[1.25rem] bg-white shadow-[0_4px_18px_rgba(15,23,42,0.08)] ring-1 ring-[#E2E8F0]">
      <Link href={p.path} className="block">
        {p.thumb ? (
          <img src={p.thumb} alt="" loading="lazy" className="aspect-[16/9] w-full object-cover" />
        ) : (
          <span className="block aspect-[16/9] w-full bg-[#F1F5F9]" />
        )}
        <div className="flex flex-col gap-1 px-3.5 pb-2 pt-3">
          <h3 className="break-words text-base font-extrabold leading-snug text-[#0F172A]">{p.name}</h3>
          {p.short && <p className="line-clamp-3 break-words text-sm font-medium leading-snug text-[#64748B]">{p.short}</p>}
        </div>
      </Link>
      <div className="flex items-center justify-between gap-2 px-3.5 pb-3">
        {p.price ? (
          <span className="rounded-xl px-3 py-1 text-lg font-black tabular-nums text-[#0F172A]" style={{ background: `${ORANGE}17`, boxShadow: `inset 0 0 0 1px ${ORANGE}40` }} dir="ltr">
            {p.price}
          </span>
        ) : (
          <span className="text-xs font-semibold text-[#94A3B8]">ללא מחיר באתר</span>
        )}
        <ShareButton token={p.shareToken} title={p.name} basePath="/s" />
      </div>
    </article>
  );
}

export function ContentBlocks({ blocks }: { blocks: Block[] }) {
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
    else out.push(<p key={k} className="whitespace-pre-line">{b.text}</p>);
  });
  flush(blocks.length);
  return <div className="flex flex-col gap-2 text-[0.95rem] leading-relaxed text-[#334155]">{out}</div>;
}

/** Full product view; used inside the site and on the public share page. */
export function ProductDetail({ p, standalone }: { p: Product; standalone?: boolean }) {
  return (
    <div className="flex flex-col gap-4">
      <Gallery images={p.images.length ? p.images : p.thumb ? [p.thumb] : []} alt={p.name} />
      <section className="overflow-hidden rounded-[1.5rem] bg-white shadow-[0_8px_30px_rgba(15,23,42,0.08)] ring-1 ring-[#E2E8F0]">
        <div className="rgb-bar h-1.5 w-full" />
        <div className="flex flex-col gap-3 px-4 pb-4 pt-3">
          <h1 className="break-words text-2xl font-black leading-tight text-[#0F172A]">{p.name}</h1>
          <div className="flex flex-wrap items-center justify-between gap-2">
            {p.price ? (
              <span className="flex flex-col rounded-2xl px-4 py-2" style={{ background: `${ORANGE}14`, boxShadow: `inset 0 0 0 1px ${ORANGE}40` }}>
                <span className="text-[0.7rem] font-bold text-[#64748B]">מחיר</span>
                <span className="text-2xl font-black tabular-nums text-[#0F172A]" dir="ltr">{p.price}</span>
              </span>
            ) : (
              <span className="text-sm font-semibold text-[#94A3B8]">ללא מחיר באתר</span>
            )}
            <ShareButton token={p.shareToken} title={p.name} basePath="/s" label="שיתוף המוצר" />
          </div>
          {p.short && <p className="text-sm font-semibold leading-relaxed text-[#64748B]">{p.short}</p>}
        </div>
      </section>
      {(p.content.length > 0 || p.about) && (
        <section className="rounded-[1.5rem] bg-white px-4 py-4 shadow-[0_4px_18px_rgba(15,23,42,0.06)] ring-1 ring-[#E2E8F0]">
          <ContentBlocks blocks={p.content.length ? p.content : [{ t: "p", text: p.about }]} />
        </section>
      )}
      <a href="tel:0542444505" className="rgb-ring rounded-[1.5rem]">
        <span className="flex items-center gap-3 rounded-[1.5rem] bg-[#070B1A] px-4 py-4 text-white">
          <span className="rgb-bg flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"><Phone className="h-5 w-5" /></span>
          <span className="flex flex-col">
            <span className="text-base font-extrabold">אנחנו כאן כדי לעזור לך בכל שאלה</span>
            <span className="text-sm font-semibold text-white/75" dir="ltr">054-2444505</span>
          </span>
        </span>
      </a>
      <a href="https://wa.me/972542444505" target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 rounded-2xl bg-[#25D366] px-4 py-3 text-base font-extrabold text-white shadow-[0_6px_18px_rgba(37,211,102,0.35)]">
        <MessageCircle className="h-5 w-5" /> WhatsApp
      </a>
      {!standalone && (
        <a href={p.source} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-1.5 text-xs font-bold text-[#94A3B8]">
          המקור באתר sochnim.net <ExternalLink className="h-3.5 w-3.5" />
        </a>
      )}
    </div>
  );
}

export function CategoryView({ c, title }: { c: Category; title: string }) {
  const subs = c.subs ?? [];
  return (
    <div className="flex flex-col gap-4">
      {subs.length > 0 && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {subs.map(s => <CategoryTile key={s.path} path={s.path} title={s.title} banner={s.banner} />)}
        </div>
      )}
      {c.intro && c.intro.length > 0 && (
        <section className="rounded-[1.5rem] bg-white px-4 py-4 ring-1 ring-[#E2E8F0]"><ContentBlocks blocks={c.intro} /></section>
      )}
      {c.iframe && (
        <section className="flex flex-col items-center gap-3 rounded-[1.5rem] bg-white px-5 py-8 text-center ring-1 ring-[#E2E8F0]">
          <p className="text-sm font-semibold text-[#64748B]">ההזמנה ב{title} נעשית במערכת הזמנות חיצונית באתר המקורי.</p>
          <a href={c.source} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 rounded-full bg-[#0F172A] px-4 py-2 text-sm font-extrabold text-white">
            לפתיחה ב-sochnim.net <ExternalLink className="h-4 w-4" />
          </a>
        </section>
      )}
      <ProductsGrid c={c} />
      {!subs.length && !c.products.length && !c.iframe && !(c.intro && c.intro.length) && (
        <p className="rounded-[1.5rem] bg-white px-5 py-8 text-center text-sm font-semibold text-[#94A3B8] ring-1 ring-[#E2E8F0]">אין כרגע מוצרים בקטגוריה הזו באתר המקורי.</p>
      )}
    </div>
  );
}

function ProductsGrid({ c }: { c: Category }) {
  const list = productsOf(c);
  if (!list.length) return null;
  return <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">{list.map(p => <ProductCard key={p.id} p={p} />)}</div>;
}

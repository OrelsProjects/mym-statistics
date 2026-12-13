import React from "react";
import Link from "next/link";
import { ChevronLeft, ExternalLink, MapPin, MessageCircle, Phone } from "lucide-react";
import { ShareButton } from "../prices/priceViews";
import { AgentProductPrice } from "@/components/agent/AgentProductPrice";
import Gallery from "./gallery";
import { galleryAlts, imageAlt } from "@/lib/imageAlt";
import { INFO_BY_ID, coverOf, crumbs, getCategory, productsOf, promotedOf, type Block, type Category, type InfoPage, type Product } from "./catalog";
import "./entryBanners.css";

export const ORANGE = "#F95C19";

/** In the public catalog copy (/c/<token>) every internal /sochnim link is rewritten to stay inside it. */
export const L = (path: string, base?: string) => (base && path.startsWith("/sochnim") ? base + path.slice("/sochnim".length) : path);

export function SochnimHeader({ title, subtitle, small, homeHref }: { title: string; subtitle?: string; small?: boolean; homeHref?: string }) {
  const href = homeHref ?? "/sochnim";
  return (
    <header className="rounded-[1.75rem] bg-white ring-1 ring-[#E2E8F0]">
      <div className="relative flex min-w-0 flex-col items-center px-4 pb-5 pt-4 text-center sm:px-5 sm:pt-5">
        <Link
          href={href}
          aria-label="אטרקציות באילת — דיפ תיירות מדבר וים"
          data-testid="header-logo"
          className="flex w-full max-w-full justify-center"
        >
          <img
            src="/images/logo-deep-tours.svg"
            alt="דיפ תיירות מדבר וים"
            width={209}
            height={116}
            decoding="async"
            className="h-auto w-[min(100%,14.5rem)] object-contain sm:w-[16.5rem] md:w-[18.5rem]"
          />
        </Link>
        <p data-testid="site-title" className="mt-2 max-w-full whitespace-nowrap text-[clamp(1.5rem,6.2vw,2rem)] font-black leading-tight text-[#0F172A]">
          אטרקציות באילת
        </p>
        <h1 className={`mt-1 max-w-full text-balance font-black leading-tight text-[#0F172A] ${small ? "text-lg sm:text-2xl" : "text-lg sm:text-xl md:text-[1.55rem]"}`}>{title}</h1>
        {subtitle && <p className="mt-1 max-w-full text-sm font-semibold text-[#64748B]">{subtitle}</p>}
      </div>
    </header>
  );
}

export function Crumbs({ path, base }: { path: string; base?: string }) {
  const list = crumbs(path);
  if (!list.length) return null;
  return (
    <nav aria-label="ניווט" className="-mx-1 flex items-center gap-1 overflow-x-auto px-1 text-sm font-bold text-[#64748B] scrollbar-hide">
      {list.map((c, i) => (
        <React.Fragment key={c.path}>
          {i > 0 && <ChevronLeft className="h-4 w-4 shrink-0 text-[#CBD5E1]" />}
          <Link href={L(c.path, base)} className="inline-flex min-h-11 shrink-0 items-center rounded-full bg-white px-3 ring-1 ring-[#E2E8F0]">{c.title}</Link>
        </React.Fragment>
      ))}
    </nav>
  );
}

export function CategoryTile({ path, title, banner, base, variant = "plain" }: { path: string; title: string; banner?: string | null; text?: string; base?: string; variant?: "plain" | "sand" }) {
  const c = getCategory(path);
  const img = banner ?? promotedOf(path)?.image ?? (c ? coverOf(c) : null);
  if (variant === "sand") {
    return (
      <Link href={L(path, base)} className="cat-banner cat-banner-sand">
        <span className="cat-banner-mast">
          <span className="cat-banner-kicker">
            <svg className="cat-banner-ico" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4 17 7M7 17l-1.6 1.6" />
            </svg>
            <span>{title}</span>
          </span>
          <svg className="cat-banner-wave" viewBox="0 0 400 24" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 18C48 6 96 22 160 14c72-8 120 10 168 4 28-2 48 2 72 0v6H0Z" fill="currentColor" />
          </svg>
        </span>
        <span className="cat-banner-body">
          <span className="cat-banner-plate">
            {img ? (
              <img src={img} alt={imageAlt(img, title)} loading="lazy" />
            ) : (
              <i />
            )}
          </span>
        </span>
      </Link>
    );
  }
  return (
    <Link href={L(path, base)} className="group relative block overflow-hidden rounded-[1.25rem] bg-white shadow-[0_6px_22px_rgba(15,23,42,0.12)] ring-1 ring-[#E2E8F0]">
      <span className="rgb-bar absolute inset-x-0 top-0 z-10 h-1" />
      {img ? (
        <img src={img} alt={imageAlt(img, title)} loading="lazy" className="block aspect-[16/10] w-full object-cover" />
      ) : (
        <span className="block aspect-[16/10] w-full bg-[#F1F5F9]" />
      )}
      <span className="block px-3.5 py-2.5 text-lg font-black leading-tight text-[#0F172A]">{title}</span>
    </Link>
  );
}

export function ProductCard({ p, base }: { p: Product; base?: string }) {
  return (
    <article className="overflow-hidden rounded-[1.25rem] bg-white shadow-[0_4px_18px_rgba(15,23,42,0.08)] ring-1 ring-[#E2E8F0]">
      <Link href={L(p.path, base)} className="block">
        {p.thumb ? (
          <img src={p.thumb} alt={imageAlt(p.thumb, p.name)} loading="lazy" className="aspect-[16/9] w-full object-cover" />
        ) : (
          <span className="block aspect-[16/9] w-full bg-[#F1F5F9]" />
        )}
        <div className="flex flex-col gap-1 px-3.5 pb-2 pt-3">
          <h3 className="break-words text-base font-extrabold leading-snug text-[#0F172A]">{p.name}</h3>
          {p.short && <p className="line-clamp-3 break-words text-sm font-medium leading-snug text-[#64748B]">{p.short}</p>}
        </div>
      </Link>
      <div className="flex items-center justify-between gap-2 px-3.5 pb-3">
        <AgentProductPrice itemId={p.id} catalogPrice={p.price} level={levelOf(p)} variant="card" />
        <ShareButton token={p.shareToken} title={p.name} basePath="/s" />
      </div>
    </article>
  );
}

/** Public price level copied from deeptours.co.il ("רמת מחירים"), used when sochnim.net shows no price. */
export const levelOf = (p: Product) => p.priceLevel ?? p.dt?.priceLevel ?? null;

/** First occurrence of each anchor phrase becomes an internal link. External "a" blocks stay external. */
function linkedText(text: string, links: { text: string; href: string }[] | undefined, base?: string) {
  if (!links?.length) return text;
  const sorted = [...links].sort((a, b) => b.text.length - a.text.length);
  type Part = { t: string; href?: string };
  let parts: Part[] = [{ t: text }];
  for (const link of sorted) {
    if (!link.text || !link.href) continue;
    const next: Part[] = [];
    for (const part of parts) {
      if (part.href) { next.push(part); continue; }
      const i = part.t.indexOf(link.text);
      if (i < 0) { next.push(part); continue; }
      if (i > 0) next.push({ t: part.t.slice(0, i) });
      next.push({ t: link.text, href: link.href });
      const rest = part.t.slice(i + link.text.length);
      if (rest) next.push({ t: rest });
    }
    parts = next;
  }
  return parts.map((part, i) => part.href
    ? <Link key={i} href={L(part.href, base)} className="font-bold text-[#0284C7] underline">{part.t}</Link>
    : <span key={i}>{part.t}</span>);
}

export function ContentBlocks({ blocks, base }: { blocks: Block[]; base?: string }) {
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
      <a key={k} href={b.href} target="_blank" rel="noopener noreferrer" className="inline-flex w-fit items-center gap-1 font-bold text-[#0284C7] underline">
        {b.text} <ExternalLink className="h-3.5 w-3.5" />
      </a>,
    );
    else out.push(<p key={k} className="whitespace-pre-line">{linkedText(b.text, b.links, base)}</p>);
  });
  flush(blocks.length);
  return <div className="flex flex-col gap-2 text-[0.95rem] leading-relaxed text-[#334155]">{out}</div>;
}

const card = "rounded-[1.5rem] bg-white px-4 py-4 shadow-[0_4px_18px_rgba(15,23,42,0.06)] ring-1 ring-[#E2E8F0]";

/** Full product view; used inside the site and on the public share page (standalone: no internal links). */
export function ProductDetail({ p, standalone }: { p: Product; standalone?: boolean }) {
  const images = Array.from(new Set([...p.images, ...(p.dt?.images ?? [])])).slice(0, 12);
  const level = levelOf(p);
  const specs = p.specs ?? p.dt?.specs ?? [];
  const qa = p.qa ?? p.dt?.qa ?? [];
  const map = p.map ?? p.dt?.map ?? null;
  const main = p.content.length ? p.content : p.about ? [{ t: "p", text: p.about } as Block] : [];
  const extra = p.dt?.content ?? [];
  const sources = [
    { href: p.source, label: p.origin === "deeptours" ? "deeptours.co.il" : "sochnim.net" },
    ...(p.dt ? [{ href: p.dt.source, label: "deeptours.co.il" }] : []),
  ].filter(s => !!s.href);
  return (
    <div className="flex flex-col gap-4">
      <Gallery images={images.length ? images : p.thumb ? [p.thumb] : []} alt={p.name} alts={galleryAlts(images.length ? images : p.thumb ? [p.thumb] : [], p.name)} />
      <section className="overflow-hidden rounded-[1.5rem] bg-white shadow-[0_8px_30px_rgba(15,23,42,0.08)] ring-1 ring-[#E2E8F0]">
        <div className="rgb-bar h-1.5 w-full" />
        <div className="flex flex-col gap-3 px-4 pb-4 pt-3">
          <h1 className="break-words text-2xl font-black leading-tight text-[#0F172A]">{p.seo?.h1 ?? p.name}</h1>
          <div className="flex flex-col gap-2">
            <AgentProductPrice itemId={p.id} catalogPrice={p.price} level={level} variant="detail" />
            <div className="self-end">
              <ShareButton token={p.shareToken} title={p.name} basePath="/s" label="שיתוף המוצר" />
            </div>
          </div>
          {p.seo?.intro?.length ? (
            <div className="text-sm font-semibold leading-relaxed text-[#64748B]">{p.seo.intro.map((b, i) => <p key={i}>{b.text}</p>)}</div>
          ) : p.short ? (
            <p className="text-sm font-semibold leading-relaxed text-[#64748B]">{p.short}</p>
          ) : null}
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
      {main.length > 0 && <section className={card}><ContentBlocks blocks={main} /></section>}
      {extra.length > 0 && <section className={card}><ContentBlocks blocks={extra} /></section>}
      {qa.length > 0 && (
        <section className={card}>
          <div className="flex flex-col gap-2">
            {qa.map((q, i) => (
              <details key={i} className="rounded-xl bg-[#F8FAFC] px-3 py-2 ring-1 ring-[#E2E8F0]">
                <summary className="cursor-pointer font-extrabold text-[#0F172A]">{q.q}</summary>
                <div className="pt-2"><ContentBlocks blocks={q.a} /></div>
              </details>
            ))}
          </div>
        </section>
      )}
      {map && (
        <a href={`https://maps.google.com/maps?q=${encodeURIComponent(map)}`} target="_blank" rel="noopener noreferrer" className={`${card} flex items-center gap-3 !py-3`}>
          <MapPin className="h-5 w-5 shrink-0 text-[#0284C7]" />
          <span className="text-sm font-extrabold text-[#0F172A]">מיקום במפה</span>
        </a>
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
      {!standalone &&
        sources.map(s => (
          <a key={s.href} href={s.href} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-1.5 text-xs font-bold text-[#94A3B8]">
            המקור באתר {s.label} <ExternalLink className="h-3.5 w-3.5" />
          </a>
        ))}
    </div>
  );
}

function InfoLink({ i, base }: { i: InfoPage; base?: string }) {
  return (
    <div className="flex items-center gap-2 rounded-2xl bg-white p-2.5 shadow-sm ring-1 ring-[#E2E8F0]">
      <Link href={L(i.path, base)} className="flex min-w-0 flex-1 items-center gap-3">
        {i.images[0] ? <img src={i.images[0]} alt={imageAlt(i.images[0], i.title)} loading="lazy" className="h-14 w-14 shrink-0 rounded-xl object-cover" /> : <span className="h-14 w-14 shrink-0 rounded-xl bg-[#F1F5F9]" />}
        <span className="min-w-0 flex-1 break-words text-sm font-extrabold text-[#0F172A]">{i.title}</span>
        <ChevronLeft className="h-4 w-4 shrink-0 text-[#CBD5E1]" />
      </Link>
      <ShareButton token={i.shareToken} title={i.title} basePath="/s" />
    </div>
  );
}

export function InfoView({ i, standalone, base }: { i: InfoPage; standalone?: boolean; base?: string }) {
  return (
    <div className="flex flex-col gap-4">
      {i.images.length > 0 && <Gallery images={i.images} alt={i.title} alts={galleryAlts(i.images, i.title)} />}
      <div className="flex justify-start">
        <ShareButton token={i.shareToken} title={i.title} basePath="/s" />
      </div>
      {i.imageCredit && (
        <p className="-mt-2 px-1 text-[11px] font-semibold text-[#94A3B8]">
          {i.imageCredit.kind === "ai" ? (
            "תמונה להמחשה (נוצרה ב-AI)"
          ) : i.imageCredit.kind === "site" ? (
            <>
              תמונה:{" "}
              <a href={i.imageCredit.source} target="_blank" rel="noopener noreferrer" className="underline">
                מתוך אתר דיפ טורס
              </a>
            </>
          ) : (
            <>
              תמונה:{" "}
              <a href={i.imageCredit.source} target="_blank" rel="noopener noreferrer" className="underline">
                {i.imageCredit.author || "Wikimedia Commons"}
              </a>{" "}
              / Wikimedia Commons,{" "}
              <a href={i.imageCredit.licenseUrl} target="_blank" rel="noopener noreferrer" className="underline" dir="ltr">
                {i.imageCredit.license}
              </a>
            </>
          )}
        </p>
      )}
      {i.seo?.intro?.length ? <section className={card}><ContentBlocks blocks={i.seo.intro} base={base} /></section> : null}
      {i.content.length > 0 && <section className={card}><ContentBlocks blocks={i.content} base={base} /></section>}
      {i.source ? (
        <a href={i.source} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-1.5 text-xs font-bold text-[#94A3B8]">
          המקור באתר deeptours.co.il <ExternalLink className="h-3.5 w-3.5" />
        </a>
      ) : null}
    </div>
  );
}

function InfoLists({ c, base }: { c: Category; base?: string }) {
  const info = (c.info ?? []).map(id => INFO_BY_ID[id]).filter(Boolean);
  const pages = (c.pages ?? []).map(id => INFO_BY_ID[id]).filter(Boolean);
  if (!info.length && !pages.length) return null;
  return (
    <div className="flex flex-col gap-4">
      {info.length > 0 && <div className="flex flex-col gap-2">{info.map(i => <InfoLink key={i.id} i={i} base={base} />)}</div>}
      {pages.length > 0 && (
        <div className="flex flex-col gap-2">
          <h2 className="px-1 pt-1 text-lg font-black text-[#0F172A]">דיפ טורס – עוד מידע</h2>
          {pages.map(i => <InfoLink key={i.id} i={i} base={base} />)}
        </div>
      )}
    </div>
  );
}

export function CategoryView({ c, title, base, removed }: { c: Category; title: string; base?: string; removed?: Set<string> }) {
  const subs = c.subs ?? [];
  return (
    <div className="flex flex-col gap-4">
      {subs.length > 0 && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {subs.map(s => <CategoryTile key={s.path} path={s.path} title={s.title} banner={s.banner} base={base} />)}
        </div>
      )}
      {c.seo?.intro?.length ? (
        <section className="rounded-[1.5rem] bg-white px-4 py-4 ring-1 ring-[#E2E8F0]"><ContentBlocks blocks={c.seo.intro} base={base} /></section>
      ) : null}
      {c.intro && c.intro.length > 0 && (
        <section className="rounded-[1.5rem] bg-white px-4 py-4 ring-1 ring-[#E2E8F0]"><ContentBlocks blocks={c.intro} base={base} /></section>
      )}
      {c.iframe && (
        <section className="flex flex-col items-center gap-3 rounded-[1.5rem] bg-white px-5 py-8 text-center ring-1 ring-[#E2E8F0]">
          <p className="text-sm font-semibold text-[#64748B]">ההזמנה ב{title} נעשית במערכת הזמנות חיצונית באתר המקורי.</p>
          <a href={c.source} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 rounded-full bg-[#0F172A] px-4 py-2 text-sm font-extrabold text-white">
            לפתיחה ב-sochnim.net <ExternalLink className="h-4 w-4" />
          </a>
        </section>
      )}
      <ProductsGrid c={c} base={base} removed={removed} />
      <InfoLists c={c} base={base} />
      {!subs.length && !c.products.length && !c.iframe && !(c.intro && c.intro.length) && !(c.info ?? []).length && (
        <p className="rounded-[1.5rem] bg-white px-5 py-8 text-center text-sm font-semibold text-[#94A3B8] ring-1 ring-[#E2E8F0]">אין כרגע מוצרים בקטגוריה הזו באתר המקורי.</p>
      )}
    </div>
  );
}

function ProductsGrid({ c, base, removed }: { c: Category; base?: string; removed?: Set<string> }) {
  const list = productsOf(c).filter(p => !removed?.has(p.id));
  if (!list.length) return null;
  return <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">{list.map(p => <ProductCard key={p.id} p={p} base={base} />)}</div>;
}

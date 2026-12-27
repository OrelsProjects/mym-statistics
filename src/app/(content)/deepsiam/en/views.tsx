import React from "react";
import Link from "next/link";
import { ChevronRight, MessageCircle, Phone } from "lucide-react";
import {
  CATALOG,
  DEEPSIAM_CATALOG_TOKEN,
  PRIVATE_LODGING_IDS,
  ROOT,
  coverOf,
  crumbs,
  deepsiamHomeTiles,
  discountPriceOf,
  fmtDiscountPrice,
  getCategory,
  getProductByPath,
  listedProductsOf,
  searchIndex,
  type Block,
  type Category,
  type Product,
} from "../catalog";
import { lodgingUnits } from "../lodgingUnits";
import { englishCheckoutUrl, englishExistingHref, englishHref } from "@/lib/deepsiamEnPaths";
import DeepSiamConcept from "../DeepSiamConcept";
import { imageDims } from "@/lib/imageDims";
import Gallery from "../../sochnim/gallery";
import { CourseFacts } from "../CourseFacts";
import { cartUrl, isLodging } from "../views";
import { LanguageSwitch } from "../LanguageSwitch";
import { ShareCurrent } from "./ShareCurrent";
import { enCopy, enName } from "./copy";
import { enFaqs } from "./faqs";
import "../seaTiles.css";
import "../deepsiam.css";

const INSURANCE_BUY = new Set(["1795", "1798", "1799", "1800", "1801"]);

function EnCrumbs({ path }: { path: string }) {
  const list = crumbs(path);
  return (
    <nav aria-label="Breadcrumb" className="-mx-1 flex items-center gap-1 overflow-x-auto px-1 text-sm font-bold text-[#64748B] scrollbar-hide">
      {list.map((c, i) => (
        <React.Fragment key={c.path}>
          {i > 0 && <ChevronRight className="h-4 w-4 shrink-0 text-[#8ec4d2]" />}
          <Link href={englishHref(c.path)} className="ds-crumb">{c.path === ROOT ? "Deep Siam" : enName(c.path, c.title)}</Link>
        </React.Fragment>
      ))}
    </nav>
  );
}

function EnHeader({ title, path }: { title: string; path: string }) {
  return (
    <header className="ds-page-head">
      <div className="flex items-center justify-between gap-2 px-1 pb-2">
        <Link href="/en/deepsiam" className="flex items-center gap-2">
          <img src="/images/logo-deepsiam.svg" alt="Deep Siam dive club logo" width={280} height={80} className="ds-page-logo" />
        </Link>
        <LanguageSwitch path={path} locale="en" />
      </div>
      <div className="ds-page-mast">
        <p data-testid="site-title" className="ds-page-brand">Deep Siam Dive Club Eilat</p>
        <h1 className="ds-page-title">{title}</h1>
        <svg className="ds-page-wave" viewBox="0 0 400 24" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 14c30 10 60 10 90 0s60-10 90 0 60 10 90 0 60-10 90 0 60 10 90 0 30 6 40 6V24H0Z" fill="currentColor" />
        </svg>
      </div>
    </header>
  );
}

function EnTile({ path, title, banner, alt }: { path: string; title: string; banner?: string | null; alt: string }) {
  const c = getCategory(path);
  const img = banner ?? (c ? coverOf(c) : null);
  return (
    <Link href={englishHref(path)} className="ds-tile ds-tile-sub ds-tile-en">
      <span className="ds-tile-body">
        <span className="ds-tile-plate">
          {img ? <img src={img} alt={alt} width={imageDims(img)?.width} height={imageDims(img)?.height} loading="lazy" /> : <i />}
        </span>
      </span>
      <span className="ds-tile-mast">
        <span className="ds-tile-kicker"><span>{title}</span></span>
      </span>
    </Link>
  );
}

function EnPrice({ p, big }: { p: Product; big?: boolean }) {
  if (!p.price) return <span className="text-xs font-semibold text-[#94A3B8]">Price on request</span>;
  const discount = discountPriceOf(p.price, p.id);
  return (
    <span className={`${big ? "rounded-2xl px-4 py-2" : "rounded-xl px-3 py-1"} flex flex-col bg-[#e5f4f8] shadow-[inset_0_0_0_1px_rgba(8,132,168,0.35)]`}>
      {big && <span className="text-[0.7rem] font-bold text-[#3d7384]">Price</span>}
      <span className={`${big ? "text-2xl" : "text-lg"} font-black tabular-nums text-[#06485c]`} dir="ltr">{p.price}</span>
      {discount != null && (
        <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 border-t border-[#00B2DD]/25 pt-0.5" data-testid="discount-price">
          <span className={`${big ? "text-xs" : "text-[0.7rem]"} font-bold text-[#7C3AED]`}>Discount eligible</span>
          <span className={`${big ? "text-lg" : "text-base"} font-black tabular-nums text-[#7C3AED]`} dir="ltr">{fmtDiscountPrice(discount)}</span>
        </span>
      )}
    </span>
  );
}

function BuyButton({ p }: { p: Product }) {
  const insurance = INSURANCE_BUY.has(p.id);
  const label = insurance ? "Buy insurance" : isLodging(p) ? "Book" : "Buy";
  return (
    <a
      href={englishCheckoutUrl(cartUrl(p))}
      target="_blank"
      rel="noopener noreferrer"
      title={label}
      aria-label={`${label}: ${enName(p.path, p.name)}`}
      data-testid="cart-link"
      className="flex min-h-11 shrink-0 items-center justify-center gap-1 rounded-full border border-[#7ecfcb] bg-[#9ee0df] px-3.5 text-xs font-extrabold text-[#16424b] shadow-[0_6px_14px_rgba(80,170,170,0.28)]"
    >
      {label}
    </a>
  );
}

function linkedText(text: string, links: { text: string; href: string }[] | undefined) {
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
      next.push({ t: link.text, href: englishHref(link.href) });
      const rest = part.t.slice(i + link.text.length);
      if (rest) next.push({ t: rest });
    }
    parts = next;
  }
  return parts.map((part, i) => part.href
    ? <Link key={i} href={part.href} className="font-bold text-[#0369A1] underline">{part.t}</Link>
    : <span key={i}>{part.t}</span>);
}

function EnBlocks({ blocks }: { blocks: Block[] }) {
  const out: React.ReactNode[] = [];
  let list: string[] = [];
  const flush = (k: number) => {
    if (list.length) out.push(<ul key={`ul${k}`} className="list-disc space-y-1 pl-5">{list.map((t, i) => <li key={i}>{t}</li>)}</ul>);
    list = [];
  };
  blocks.forEach((b, k) => {
    if (b.t === "li") { list.push(b.text); return; }
    flush(k);
    if (b.t === "h") out.push(<h2 key={k} className="pt-2 text-lg font-black leading-snug text-[#06485c]">{b.text}</h2>);
    else if (b.t === "h3") out.push(<h3 key={k} className="pt-1 text-base font-extrabold text-[#06485c]">{b.text}</h3>);
    else out.push(<p key={k} className="whitespace-pre-line">{linkedText(b.text, b.links)}</p>);
  });
  flush(blocks.length);
  return <div className="flex flex-col gap-2 text-[0.95rem] leading-relaxed text-[#334155]">{out}</div>;
}

function FaqList({ path }: { path: string }) {
  const faqs = enFaqs(path);
  if (!faqs.length) return null;
  return (
    <section className="ds-note">
      <h2 className="mb-2 text-lg font-black text-[#06485c]">Frequently asked questions</h2>
      <div className="flex flex-col gap-2">
        {faqs.map(faq => (
          <details key={faq.q} className="rounded-xl bg-white px-3 py-2 ring-1 ring-[rgba(8,132,168,0.22)]">
            <summary className="cursor-pointer font-extrabold text-[#06485c]">{faq.q}</summary>
            <p className="pt-2 text-[0.95rem] leading-relaxed text-[#334155]">{faq.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

function ProductCardEn({ p }: { p: Product }) {
  const copy = enCopy(p.path);
  const name = copy?.name || p.name;
  const alt = copy?.imageAlt || `${name} at Deep Siam Eilat`;
  return (
    <article className="ds-product">
      <Link href={englishHref(p.path)} className="block">
        {p.thumb ? <img src={p.thumb} alt={alt} width={imageDims(p.thumb)?.width} height={imageDims(p.thumb)?.height} loading="lazy" /> : <span className="ds-product-ph" />}
        <div className="ds-product-body">
          <h3 className="break-words">{name}</h3>
          {copy?.short && <p className="line-clamp-3 break-words">{copy.short}</p>}
        </div>
      </Link>
      <div className="ds-product-foot">
        {!isLodging(p) && <EnPrice p={p} />}
        <div className="flex shrink-0 flex-col items-stretch gap-1.5">
          <BuyButton p={p} />
          <ShareCurrent label={`Share ${name}`} />
        </div>
      </div>
    </article>
  );
}

function ProductDetailEn({ p }: { p: Product }) {
  const copy = enCopy(p.path);
  const name = copy?.h1 || p.name;
  const images = p.images.length ? p.images : p.thumb ? [p.thumb] : [];
  const alts = images.map((_, i) => (i === 0 ? (copy?.imageAlt || name) : `${copy?.imageAlt || name}, photo ${i + 1}`));
  const facts = copy?.facts ?? [];
  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      <Gallery images={images} alt={copy?.imageAlt || name} alts={alts} locale="en" />
      <section className="ds-detail">
        <div className="flex flex-col gap-3 px-4 pb-4 pt-3">
          <h1 className="break-words text-2xl font-black leading-tight text-[#06485c]">{name}</h1>
          <div className="flex flex-wrap items-end justify-between gap-2">
            {!isLodging(p) && <EnPrice p={p} big />}
            <div className="flex items-center gap-2">
              <BuyButton p={p} />
              <ShareCurrent label={`Share ${copy?.name || p.name}`} />
            </div>
          </div>
          {copy?.short && <p className="text-sm font-semibold leading-relaxed text-[#64748B]">{copy.short}</p>}
          {copy?.note && <p className="text-sm font-bold text-[#0b7d99]">{copy.note}</p>}
        </div>
      </section>
      {facts.length >= 2 && <CourseFacts facts={facts} locale="en" />}
      {copy?.content && copy.content.length > 0 && <section className="ds-note"><EnBlocks blocks={copy.content} /></section>}
      <FaqList path={p.path} />
      {p.path.startsWith("/deepsiam/insurance") && <InsuranceLinks current={p} />}
      <a href="tel:0542444505" className="ds-help">
        <span className="ds-help-ico"><Phone className="h-5 w-5" /></span>
        <span className="flex flex-col">
          <span className="text-base font-extrabold">We are here to help with any question</span>
          <span className="text-sm font-semibold text-[#3d7384]" dir="ltr">054-2444505</span>
        </span>
      </a>
      <a href="https://wa.me/972542444505" target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 rounded-2xl bg-[#25D366] px-4 py-3 text-base font-extrabold text-white shadow-[0_6px_18px_rgba(37,211,102,0.35)]">
        <MessageCircle className="h-5 w-5" /> WhatsApp
      </a>
    </div>
  );
}

function InsuranceLinks({ current }: { current: Product }) {
  const cat = getCategory("/deepsiam/insurance");
  const others = cat ? listedProductsOf(cat).filter(p => p.id !== current.id) : [];
  return (
    <nav aria-label="More diving insurance" className="ds-note">
      <h2 className="text-lg font-black text-[#06485c]">More diving insurance</h2>
      <ul className="mt-2 flex flex-col gap-1 text-sm font-bold text-[#0369A1]">
        <li><Link href="/en/deepsiam/insurance">All diving insurance</Link></li>
        {others.map(p => <li key={p.id}><Link href={englishHref(p.path)}>{enCopy(p.path)?.h1 || p.name}</Link></li>)}
      </ul>
    </nav>
  );
}

function CategoryViewEn({ c }: { c: Category }) {
  const copy = enCopy(c.path);
  const list = listedProductsOf(c);
  const subs = c.subs.filter(s => getCategory(s.path) && !getCategory(s.path).missing);
  return (
    <div className="flex flex-col gap-4">
      {subs.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {subs.map(s => (
            <EnTile key={s.path} path={s.path} title={enName(s.path, s.title)} banner={s.banner} alt={enCopy(s.path)?.imageAlt || `${enName(s.path, "Diving")} in Eilat`} />
          ))}
        </div>
      )}
      {copy?.intro && copy.intro.length > 0 && <section className="ds-note"><EnBlocks blocks={copy.intro} /></section>}
      {c.path === "/deepsiam/promotions" && (
        <nav className="ds-lodge-links" aria-label="Diver lodging">
          <Link href="/en/deepsiam/promotions/jacobeilat/divers-lodging-gold" className="ds-lodge-link">Gold diver lodging</Link>
          <Link href="/en/deepsiam/promotions/jacobeilat/divers-lodging-savings" className="ds-lodge-link">Savings diver lodging</Link>
          <Link href="/lodging" className="ds-lodge-link">Eilat lodging site</Link>
        </nav>
      )}
      {list.length > 0 && <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">{list.map(p => <ProductCardEn key={p.id} p={p} />)}</div>}
      <FaqList path={c.path} />
    </div>
  );
}

const EN_HOME_ALTS: Record<string, string> = {
  "/deepsiam/diving-school": "Illustration of a smiling jellyfish among pink coral and lights",
  "/deepsiam/scuba-diving/diving-with-instructor": "Illustration of purple seahorses on a dark background",
  "/deepsiam/scuba-diving/equipment-for-rent": "Illustration of two small crabs on white coral",
  "/deepsiam/insurance": "Illustration of jellyfish above a coral reef in blue water",
  "/deepsiam/cosumer-clubs": "Illustration of a yellow starfish on a sandy seabed with small fish",
};

const EN_HOME_TITLES: Record<string, string> = {
  "/deepsiam/cosumer-clubs": "Consumer clubs",
};

export function EnglishHomeView() {
  const copy = enCopy(ROOT);
  const moved = new Set<string>(Array.from(PRIVATE_LODGING_IDS).concat(lodgingUnits().map(unit => unit.id)));
  const tiles = deepsiamHomeTiles();
  const total = Object.keys(CATALOG.products).filter(id => !moved.has(id)).length;
  return (
    <DeepSiamConcept
      locale="en"
      heading={copy?.h1 || "Scuba Diving in Eilat with Deep Siam"}
      productCount={total}
      sectionCount={tiles.length}
      shareToken={DEEPSIAM_CATALOG_TOKEN}
      tiles={tiles.map(t => {
        const category = getCategory(t.path);
        const image = t.image ?? (category ? coverOf(category) : null);
        const title = EN_HOME_TITLES[t.path] || enName(t.path, t.title);
        return {
          path: englishExistingHref(t.path),
          title,
          image,
          alt: EN_HOME_ALTS[t.path] || enCopy(t.path)?.imageAlt || title,
        };
      })}
      hits={searchIndex().flatMap(item => {
        const translated = enCopy(item.path);
        if (!translated?.name) return [];
        const product = getProductByPath(item.path);
        const catPath = product?.categories[0] ?? "";
        return [{
          id: item.id,
          name: translated.name,
          short: (translated.short || item.short).slice(0, 90),
          path: englishExistingHref(item.path),
          thumb: item.thumb,
          cat: catPath ? (EN_HOME_TITLES[catPath] || enName(catPath, item.cat)) : item.cat,
        }];
      })}
      lodgeLinks={[
        { href: englishExistingHref("/deepsiam/promotions"), label: "Deep Siam lodging in Eilat" },
        { href: englishExistingHref("/deepsiam/promotions/jacobeilat/divers-lodging-gold"), label: "Gold diver lodging" },
        { href: englishExistingHref("/deepsiam/promotions/jacobeilat/divers-lodging-savings"), label: "Savings diver lodging" },
        { href: "/lodging", label: "Lodging site and booking" },
      ]}
      seoIntro={(copy?.intro ?? []).filter(block => block.t === "p").map(block => block.text)}
      seoFaqs={enFaqs(ROOT)}
    />
  );
}

export function EnglishPathView({ hePath }: { hePath: string }) {
  const wrap = (children: React.ReactNode) => (
    <div className="ds-site phone-footer-nav mx-auto flex w-full min-w-0 max-w-3xl flex-col gap-3 pb-10" dir="ltr" lang="en">{children}</div>
  );
  const product = getProductByPath(hePath);
  if (product) {
    return wrap(
      <>
        <div className="flex flex-col gap-2">
          <div className="flex justify-end">
            <LanguageSwitch path={hePath} locale="en" />
          </div>
          <EnCrumbs path={hePath} />
        </div>
        <ProductDetailEn p={product} />
      </>,
    );
  }
  const category = getCategory(hePath);
  if (!category || category.missing) return null;
  const copy = enCopy(hePath);
  return wrap(
    <>
      <EnCrumbs path={hePath} />
      <EnHeader title={copy?.h1 || enName(hePath, category.title || "Deep Siam")} path={hePath} />
      <div className="flex justify-start">
        <ShareCurrent label="Share this category" />
      </div>
      <CategoryViewEn c={category} />
    </>,
  );
}

export function englishSeo(hePath: string): { title: string; description: string } | null {
  const copy = enCopy(hePath);
  if (!copy) return null;
  return { title: copy.seoTitle, description: copy.metaDescription };
}

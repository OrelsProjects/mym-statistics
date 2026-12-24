import React from "react";
import Link from "next/link";
import { ChevronLeft, ExternalLink, MessageCircle, Phone } from "lucide-react";
import { ShareButton } from "../prices/priceViews";
import { galleryAlts, imageAlt } from "@/lib/imageAlt";
import { imageDims } from "@/lib/imageDims";
import Gallery from "../sochnim/gallery";
import { DISCOUNT_LABEL, PRIVATE_LODGING_IDS, ROOT, coverOf, discountPriceOf, fmtDiscountPrice, getCategory, isClosedDivingPath, isDivingIndexPath, listedProductsOf, productsOf, type Block, type Category, type Product } from "./catalog";
import { isCentralParkId } from "./centralPark";
import { LODGING_BOOKING_ENABLED } from "./lodgingReference";
import { CentralParkSection } from "./CentralParkSection";
import { DiscountWhoLink } from "./DiscountWhoLink";
import "./seaTiles.css";
import { crumbsInScope } from "./categoryShare";
import { CourseFacts, courseFactsOf } from "./CourseFacts";
import { PackageComparison } from "./ComparisonTable";

/** In the public catalog copy (/c/<token>) every internal /deepsiam link is rewritten to stay inside it. */
/**
 * The diver-lodging category /deepsiam/promotions/jacobeilat redirects (301) to /lodging,
 * so links on the public /deepsiam pages point straight at /lodging. Copies under /c/<token> keep their own links.
 */
const REDIRECTED_CATEGORY = "/deepsiam/promotions/jacobeilat";
export const L = (path: string, base?: string) =>
  base && path.startsWith(ROOT) ? base + path.slice(ROOT.length) : path === REDIRECTED_CATEGORY ? "/lodging" : path;

/** Keep Latin brand names together (and LTR) so mixed Hebrew/English headings wrap cleanly. Visible text is unchanged. */
function HeadingText({ text }: { text: string }) {
  const parts = text.split(/([A-Za-z][A-Za-z0-9&.,+/\- ]*[A-Za-z0-9]|[A-Za-z])/);
  return (
    <>
      {parts.map((part, i) =>
        /[A-Za-z]/.test(part) ? (
          <bdi key={i} dir="ltr" className="inline-block max-w-full">
            {part}
          </bdi>
        ) : (
          <React.Fragment key={i}>{part}</React.Fragment>
        ),
      )}
    </>
  );
}

export function DeepSiamHeader({ title, subtitle, small }: { title: string; subtitle?: string; small?: boolean }) {
  return (
    <header className="ds-page-head">
      <div className="ds-page-mast">
        <img
          src="/images/logo-deepsiam.svg"
          alt="Deep Siam"
          width={280}
          height={80}
          decoding="async"
          className="ds-page-logo"
        />
        <p data-testid="site-title" className="ds-page-brand">מועדון צלילה דיפ סיאם</p>
        <h1 className={small ? "ds-page-title ds-page-title-sm" : "ds-page-title"}><HeadingText text={title} /></h1>
        {subtitle && <p className="ds-page-sub">{subtitle}</p>}
        <svg className="ds-page-wave" viewBox="0 0 400 24" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 14c30 10 60 10 90 0s60-10 90 0 60 10 90 0 60-10 90 0 60 10 90 0 30 6 40 6V24H0Z" fill="currentColor" />
        </svg>
      </div>
    </header>
  );
}

export function Crumbs({ path, base, root }: { path: string; base?: string; root?: string }) {
  const list = crumbsInScope(path, root);
  return (
    <nav aria-label="ניווט" className="-mx-1 flex items-center gap-1 overflow-x-auto px-1 text-sm font-bold text-[#64748B] scrollbar-hide">
      {list.map((c, i) => (
        <React.Fragment key={c.path}>
          {i > 0 && <ChevronLeft className="h-4 w-4 shrink-0 text-[#8ec4d2]" />}
          <Link href={L(c.path, base)} className="ds-crumb">{c.title}</Link>
        </React.Fragment>
      ))}
    </nav>
  );
}

/** Subcategory card in the same light sea language as the Deep Siam entry tiles. */
export function CategoryTile({ path, title, banner, base, alt = "" }: { path: string; title: string; banner?: string | null; base?: string; alt?: string }) {
  const c = getCategory(path);
  const img = banner ?? (c ? coverOf(c) : null);
  return (
    <Link href={L(path, base)} className="ds-tile ds-tile-sub">
      <span className="ds-tile-mast">
        <span className="ds-tile-kicker">
          <svg className="ds-tile-ico" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M2 15c1.8 0 2.2-2 4-2s2.2 2 4 2 2.2-2 4-2 2.2 2 4 2 2.2-2 4-2" />
            <path d="M2 19c1.8 0 2.2-2 4-2s2.2 2 4 2 2.2-2 4-2 2.2 2 4 2 2.2-2 4-2" />
          </svg>
          <span>{title}</span>
        </span>
        <svg className="ds-tile-wave" viewBox="0 0 400 24" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 14c30 10 60 10 90 0s60-10 90 0 60 10 90 0 60-10 90 0 60 10 90 0 30 6 40 6V24H0Z" fill="currentColor" />
        </svg>
      </span>
      <span className="ds-tile-body">
        <span className="ds-tile-plate">
          {img ? <img src={img} alt={(alt || imageAlt(img, title)).trim()} width={imageDims(img)?.width} height={imageDims(img)?.height} loading="lazy" /> : <i />}
        </span>
      </span>
    </Link>
  );
}

function Price({ p, big }: { p: Product; big?: boolean }) {
  if (!p.price) return <span className="text-xs font-semibold text-[#94A3B8]">ללא מחיר באתר</span>;
  const discount = discountPriceOf(p.price, p.id);
  return (
    <span className={`${big ? "rounded-2xl px-4 py-2" : "rounded-xl px-3 py-1"} flex flex-col bg-[#e5f4f8] shadow-[inset_0_0_0_1px_rgba(8,132,168,0.35)]`}>
      {big && <span className="text-[0.7rem] font-bold text-[#3d7384]">מחיר</span>}
      <span className={`${big ? "text-2xl" : "text-lg"} font-black tabular-nums text-[#06485c]`} dir="ltr">{p.price}</span>
      {discount != null && (
        <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 border-t border-[#00B2DD]/25 pt-0.5" data-testid="discount-price">
          <span className={`${big ? "text-xs" : "text-[0.7rem]"} font-bold text-[#7C3AED]`}>{DISCOUNT_LABEL}</span>
          <DiscountWhoLink />
          <span className={`${big ? "text-lg" : "text-base"} font-black tabular-nums text-[#7C3AED]`} dir="ltr">{fmtDiscountPrice(discount)}</span>
        </span>
      )}
    </span>
  );
}

/**
 * Original deepsiam.co.il "order now" cart.
 * Most products: a JS action (initiateAddToCart) whose URL is <product page>?execute=addToCart.
 * Diving insurance: the original cart is a direct link to the external iDive buy page (live-checked).
 */
const INSURANCE_BUY_URLS: Record<string, string> = {
  "1795": "https://insurance.idive.co.il/Insurance/Buy?agentid=21627&onlyOneInsurance=1533",
  "1798": "https://insurance.idive.co.il/Insurance/Buy?agentid=21627&onlyOneInsurance=1560",
  "1799": "https://insurance.idive.co.il/Insurance/Buy?agentid=21627&onlyOneInsurance=1562",
  "1800": "https://insurance.idive.co.il/Insurance/Buy?agentid=21627&onlyOneInsurance=1531",
  "1801": "https://insurance.idive.co.il/Insurance/Buy?agentid=21627&onlyOneInsurance=1532",
};

/**
 * Private lodging ("לינה פרטית"): no prices are shown, and every unit's "הזמן עכשיו" on deepsiam.co.il
 * (a ScubaCloud site) opens the same Deep Siam hotel booking frame. Our purchase button goes to that same place.
 */
export const LODGING_CATEGORY = "/deepsiam/promotions/lina-pratit";
export const LODGING_BOOKING_URL = "https://frame1.hotelpms.io/BookingFrameClient/hotel/20C6E5743A6C0F557D420F76738BAF43/6373bb8a-5622-4976-87ff-a3717a322943/book/rooms";
export const isLodging = (p: Product) => (p.categories ?? []).includes(LODGING_CATEGORY);

export const cartUrl = (p: Product) => (isLodging(p) ? LODGING_BOOKING_URL : INSURANCE_BUY_URLS[p.id] ?? `${p.source}?execute=addToCart`);
const CART_SEA = "#9ee0df";

function CartIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className={className} fill="currentColor">
      <path d="M33.9,28.21H16.17a4.15,4.15,0,0,1-3.93-3.15l-3-13.55a2,2,0,0,0-1.8-1.44H2.31a.84.84,0,0,1-.84-.84v-.5a.83.83,0,0,1,.84-.84H7.43A4.15,4.15,0,0,1,11.36,11l3,13.55A2,2,0,0,0,16.17,26H33.9a.84.84,0,0,1,.84.84v.5A.85.85,0,0,1,33.9,28.21Z" />
      <path d="M18.67,24.62a3,3,0,0,1-2.84-2.3l-1.72-8.08A1.83,1.83,0,0,1,16,11.94H36.31a1.55,1.55,0,0,1,1.56,2.21l-2.95,8.26a3.59,3.59,0,0,1-3.15,2.21Z" />
      <path d="M18.25,30.78A1.77,1.77,0,1,1,16.48,29,1.77,1.77,0,0,1,18.25,30.78Z" />
      <path d="M34,30.78A1.77,1.77,0,1,1,32.28,29,1.76,1.76,0,0,1,34,30.78Z" />
    </svg>
  );
}

/** Sea "buy" pill: cart + "לרכישה" in white, same add-to-cart URL as before. */
function CartButton({ p, className = "" }: { p: Product; className?: string }) {
  const insurance = !!INSURANCE_BUY_URLS[p.id];
  const label = insurance ? "רכישת ביטוח" : "לרכישה";
  return (
    <a
      href={cartUrl(p)}
      target="_blank"
      rel="noopener noreferrer"
      title={label}
      aria-label={`${label}: ${p.name}`}
      data-testid="cart-link"
      className={`flex min-h-11 shrink-0 items-center justify-center gap-1 rounded-full border border-[#7ecfcb] px-3.5 text-xs font-extrabold text-[#16424b] shadow-[0_6px_14px_rgba(80,170,170,0.28)] transition-transform active:scale-95 ${className}`}
      style={{ backgroundColor: CART_SEA }}
    >
      <CartIcon className="block h-5 w-5" />
      {label}
    </a>
  );
}

/** Cart sits directly above the share button on cards, product pages and share pages. */
function CartAndShare({ p, shareLabel }: { p: Product; shareLabel?: string }) {
  if (isLodging(p)) {
    // Lodging: one full-width row, purchase on the right (RTL start), share on the left.
    return (
      <div className="flex w-full items-stretch gap-2" data-testid="lodging-actions">
        <CartButton p={p} className="flex-1 text-sm" />
        <ShareButton token={p.shareToken} title={p.name} basePath="/s" label={shareLabel} tone="sea" className="flex-1" />
      </div>
    );
  }
  return (
    <div className="flex shrink-0 flex-col items-stretch gap-1.5">
      <CartButton p={p} />
      <ShareButton token={p.shareToken} title={p.name} basePath="/s" label={shareLabel} tone="sea" />
    </div>
  );
}

const isInsurance = (p: Product) => (p.categories ?? []).includes("/deepsiam/insurance");

export function ProductCard({ p, base }: { p: Product; base?: string }) {
  return (
    <article className="ds-product">
      <Link href={L(p.path, base)} className="block">
        {p.thumb ? <img src={p.thumb} alt={imageAlt(p.thumb, p.seo?.h1 || p.name)} width={imageDims(p.thumb)?.width} height={imageDims(p.thumb)?.height} loading="lazy" /> : <span className="ds-product-ph" />}
        <div className="ds-product-body">
          <h3 className="break-words">{p.name}</h3>
          {p.short && <p className="line-clamp-3 break-words">{p.short}</p>}
          {p.note && <p className="ds-product-note">{p.note}</p>}
        </div>
      </Link>
      <div className="ds-product-foot">
        {!isLodging(p) && <Price p={p} />}
        <CartAndShare p={p} />
      </div>
    </article>
  );
}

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
    ? <Link key={i} href={L(part.href, base)} className="font-bold text-[#0369A1] underline">{part.t}</Link>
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
    if (b.t === "h") out.push(<h2 key={k} className="pt-2 text-lg font-black leading-snug text-[#06485c]">{b.text}</h2>);
    else if (b.t === "h3") out.push(<h3 key={k} className="pt-1 text-base font-extrabold text-[#06485c]">{b.text}</h3>);
    else out.push(<p key={k} className="whitespace-pre-line">{linkedText(b.text, b.links, base)}</p>);
  });
  flush(blocks.length);
  return <div className="flex flex-col gap-2 text-[0.95rem] leading-relaxed text-[#334155]">{out}</div>;
}

const card = "ds-note";

/** Gold and savings star 1+2: the lead sentence is the removed intro, so it stays off these two pages. Category cards still use it. */
const HIDE_PRODUCT_LEAD = new Set(["ede850a9", "d0cfa687"]);

/** Full product view; used inside the site and on the public pages (standalone: no link to the original site). */
export function ProductDetail({ p, standalone, base }: { p: Product; standalone?: boolean; base?: string }) {
  const images = p.images.length ? p.images : p.thumb ? [p.thumb] : [];
  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      <Gallery images={images} alt={p.name} alts={galleryAlts(images, p.seo?.h1 || p.name)} />
      <section className="ds-detail">
        <div className="flex flex-col gap-3 px-4 pb-4 pt-3">
          <h1 className="break-words text-2xl font-black leading-tight text-[#06485c]">{p.seo?.h1 ?? p.name}</h1>
          {LODGING_BOOKING_ENABLED && (p.categories ?? []).some(c => c.startsWith("/deepsiam/promotions")) && (
            <Link href="/lodging" className="text-sm font-extrabold text-[#0b7d99] underline">לאתר לינה באילת ולהזמנה</Link>
          )}
          <div className="flex flex-wrap items-end justify-between gap-2">
            {!isLodging(p) && <Price p={p} big />}
            <CartAndShare p={p} shareLabel="שיתוף המוצר" />
          </div>
          {p.short && !HIDE_PRODUCT_LEAD.has(p.id) && <p className="text-sm font-semibold leading-relaxed text-[#64748B]">{p.short}</p>}
          {p.note && <p className="text-sm font-bold text-[#0b7d99]">{p.note}</p>}
        </div>
      </section>
      <CourseFacts facts={courseFactsOf(p.id)} />
      {p.content.length > 0 && <section className={card}><ContentBlocks blocks={p.content} base={base} /></section>}
      {p.id === "ede850a9" && <PackageComparison base={base} />}
      {isInsurance(p) && <InsuranceLinks current={p} />}
      <a href="tel:0542444505" className="ds-help">
        <span className="ds-help-ico"><Phone className="h-5 w-5" /></span>
        <span className="flex flex-col">
          <span className="text-base font-extrabold">אנחנו כאן כדי לעזור לך בכל שאלה</span>
          <span className="text-sm font-semibold text-[#3d7384]" dir="ltr">054-2444505</span>
        </span>
      </a>
      <a href="https://wa.me/972542444505" target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 rounded-2xl bg-[#25D366] px-4 py-3 text-base font-extrabold text-white shadow-[0_6px_18px_rgba(37,211,102,0.35)]">
        <MessageCircle className="h-5 w-5" /> WhatsApp
      </a>
      {!standalone && (
        <a href={p.source} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-1.5 text-xs font-bold text-[#94A3B8]">
          המקור באתר deepsiam.co.il <ExternalLink className="h-3.5 w-3.5" />
        </a>
      )}
    </div>
  );
}

/** Other policies in the same category, so the insurance pages link to each other and not only to the source site. */
function InsuranceLinks({ current }: { current: Product }) {
  const cat = getCategory("/deepsiam/insurance");
  const others = cat ? productsOf(cat).filter(p => p.id !== current.id) : [];
  return (
    <nav aria-label="ביטוחי צלילה נוספים" className={card}>
      <h2 className="text-lg font-black text-[#06485c]">ביטוחי צלילה נוספים</h2>
      <ul className="mt-2 flex flex-col gap-1 text-sm font-bold text-[#0369A1]">
        <li><Link href="/deepsiam/insurance">כל ביטוחי הצלילה</Link></li>
        {others.map(p => <li key={p.id}><Link href={p.path}>{p.seo?.h1 || p.name}</Link></li>)}
      </ul>
    </nav>
  );
}

export function CategoryView({ c, base }: { c: Category; base?: string }) {
  const list = listedProductsOf(c).filter(p => !PRIVATE_LODGING_IDS.has(p.id) && !isCentralParkId(p.id));
  const subs = c.subs.filter(s => getCategory(s.path) && !getCategory(s.path).missing && !(isDivingIndexPath(c.path) && isClosedDivingPath(s.path)));
  return (
    <div className="flex flex-col gap-4">
      {c.path === "/deepsiam/promotions" && <CentralParkSection base={base} />}
      {LODGING_BOOKING_ENABLED && c.path === "/deepsiam/promotions" && (
        <Link href="/lodging" className="ds-lodge-cta" data-testid="lodging-booking-cta">
          <span className="ds-lodge-copy">
            <b>לינה באילת</b>
            <small>הזמנת לינה ליחידות האירוח ולצוללים — בעברית, באתר</small>
          </span>
          <span className="ds-lodge-go">להזמנת לינה</span>
        </Link>
      )}
      {subs.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {subs.map(s => <CategoryTile key={s.path} path={s.path} title={s.title} banner={s.banner} base={base} />)}
        </div>
      )}
      {c.intro && c.intro.length > 0 && <section className="ds-note"><ContentBlocks blocks={c.intro} base={base} /></section>}
      {c.path === "/deepsiam/promotions" && !base && (
        <nav className="ds-lodge-links" aria-label="לינת צוללים">
          <Link href="/deepsiam/promotions/jacobeilat/divers-lodging-gold" className="ds-lodge-link">לינת צוללים זהב — משעול רקפת 3</Link>
          <Link href="/deepsiam/promotions/jacobeilat/divers-lodging-savings" className="ds-lodge-link">לינת צוללים חיסכון — משעול רקפת 3</Link>
        </nav>
      )}
      {list.length > 0 && <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">{list.map(p => <ProductCard key={p.id} p={p} base={base} />)}</div>}
      {!subs.length && !list.length && !(c.intro && c.intro.length) && (
        <p className="ds-note text-center text-sm font-semibold text-[#3d7384]">אין כרגע מוצרים בקטגוריה הזו באתר המקורי.</p>
      )}
    </div>
  );
}

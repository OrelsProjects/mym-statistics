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
import { russianCheckoutUrl, russianExistingHref, russianHref } from "@/lib/deepsiamRuPaths";
import DeepSiamConcept from "../DeepSiamConcept";
import { imageDims } from "@/lib/imageDims";
import Gallery from "../../sochnim/gallery";
import { CourseFacts } from "../CourseFacts";
import { cartUrl, isLodging } from "../views";
import { LanguageSwitch } from "../LanguageSwitch";
import { ShareCurrent } from "./ShareCurrent";
import { ruCopy, ruName } from "./copy";
import { ruFaqs } from "./faqs";
import "../seaTiles.css";
import "../deepsiam.css";

const INSURANCE_BUY = new Set(["1795", "1798", "1799", "1800", "1801"]);

function RuCrumbs({ path }: { path: string }) {
  const list = crumbs(path);
  return (
    <nav aria-label="Навигационная цепочка" className="-mx-1 flex items-center gap-1 overflow-x-auto px-1 text-sm font-bold text-[#64748B] scrollbar-hide">
      {list.map((c, i) => (
        <React.Fragment key={c.path}>
          {i > 0 && <ChevronRight className="h-4 w-4 shrink-0 text-[#8ec4d2]" />}
          <Link href={russianHref(c.path)} className="ds-crumb">{c.path === ROOT ? "Deep Siam" : ruName(c.path, c.title)}</Link>
        </React.Fragment>
      ))}
    </nav>
  );
}

function RuHeader({ title, path }: { title: string; path: string }) {
  return (
    <header className="ds-page-head">
      <div className="flex items-center justify-between gap-2 px-1 pb-2">
        <Link href="/ru/deepsiam" className="flex items-center gap-2">
          <img src="/images/logo-deepsiam.svg" alt="Логотип дайв-клуба Deep Siam" width={280} height={80} className="ds-page-logo" />
        </Link>
        <LanguageSwitch path={path} locale="ru" />
      </div>
      <div className="ds-page-mast">
        <p data-testid="site-title" className="ds-page-brand">Дайв-клуб Deep Siam, Эйлат</p>
        <h1 className="ds-page-title">{title}</h1>
        <svg className="ds-page-wave" viewBox="0 0 400 24" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 14c30 10 60 10 90 0s60-10 90 0 60 10 90 0 60-10 90 0 60 10 90 0 30 6 40 6V24H0Z" fill="currentColor" />
        </svg>
      </div>
    </header>
  );
}

function RuTile({ path, title, banner, alt }: { path: string; title: string; banner?: string | null; alt: string }) {
  const c = getCategory(path);
  const img = banner ?? (c ? coverOf(c) : null);
  return (
    <Link href={russianHref(path)} className="ds-tile ds-tile-sub ds-tile-en">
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

function RuPrice({ p, big }: { p: Product; big?: boolean }) {
  if (!p.price) return <span className="text-xs font-semibold text-[#94A3B8]">Цена по запросу</span>;
  const discount = discountPriceOf(p.price, p.id);
  return (
    <span className={`${big ? "rounded-2xl px-4 py-2" : "rounded-xl px-3 py-1"} flex flex-col bg-[#e5f4f8] shadow-[inset_0_0_0_1px_rgba(8,132,168,0.35)]`}>
      {big && <span className="text-[0.7rem] font-bold text-[#3d7384]">Цена</span>}
      <span className={`${big ? "text-2xl" : "text-lg"} font-black tabular-nums text-[#06485c]`} dir="ltr">{p.price}</span>
      {discount != null && (
        <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 border-t border-[#00B2DD]/25 pt-0.5" data-testid="discount-price">
          <span className={`${big ? "text-xs" : "text-[0.7rem]"} font-bold text-[#7C3AED]`}>Есть скидка</span>
          <span className={`${big ? "text-lg" : "text-base"} font-black tabular-nums text-[#7C3AED]`} dir="ltr">{fmtDiscountPrice(discount)}</span>
        </span>
      )}
    </span>
  );
}

function BuyButton({ p }: { p: Product }) {
  const insurance = INSURANCE_BUY.has(p.id);
  const label = insurance ? "Купить страховку" : isLodging(p) ? "Забронировать" : "Купить";
  return (
    <a
      href={russianCheckoutUrl(cartUrl(p))}
      target="_blank"
      rel="noopener noreferrer"
      title={label}
      aria-label={`${label}: ${ruName(p.path, p.name)}`}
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
      next.push({ t: link.text, href: russianHref(link.href) });
      const rest = part.t.slice(i + link.text.length);
      if (rest) next.push({ t: rest });
    }
    parts = next;
  }
  return parts.map((part, i) => part.href
    ? <Link key={i} href={part.href} className="font-bold text-[#0369A1] underline">{part.t}</Link>
    : <span key={i}>{part.t}</span>);
}

function RuBlocks({ blocks }: { blocks: Block[] }) {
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
  const faqs = ruFaqs(path);
  if (!faqs.length) return null;
  return (
    <section className="ds-note">
      <h2 className="mb-2 text-lg font-black text-[#06485c]">Частые вопросы</h2>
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

function ProductCardRu({ p }: { p: Product }) {
  const copy = ruCopy(p.path);
  const name = copy?.name || p.name;
  const alt = copy?.imageAlt || `${name} в Deep Siam, Эйлат`;
  return (
    <article className="ds-product">
      <Link href={russianHref(p.path)} className="block">
        {p.thumb ? <img src={p.thumb} alt={alt} width={imageDims(p.thumb)?.width} height={imageDims(p.thumb)?.height} loading="lazy" /> : <span className="ds-product-ph" />}
        <div className="ds-product-body">
          <h3 className="break-words">{name}</h3>
          {copy?.short && <p className="line-clamp-3 break-words">{copy.short}</p>}
        </div>
      </Link>
      <div className="ds-product-foot">
        {!isLodging(p) && <RuPrice p={p} />}
        <div className="flex shrink-0 flex-col items-stretch gap-1.5">
          <BuyButton p={p} />
          <ShareCurrent label={`Поделиться: ${name}`} />
        </div>
      </div>
    </article>
  );
}

function ProductDetailRu({ p }: { p: Product }) {
  const copy = ruCopy(p.path);
  const name = copy?.h1 || p.name;
  const images = p.images.length ? p.images : p.thumb ? [p.thumb] : [];
  const alts = images.map((_, i) => (i === 0 ? (copy?.imageAlt || name) : `${copy?.imageAlt || name}, фото ${i + 1}`));
  const facts = copy?.facts ?? [];
  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      <Gallery images={images} alt={copy?.imageAlt || name} alts={alts} locale="ru" />
      <section className="ds-detail">
        <div className="flex flex-col gap-3 px-4 pb-4 pt-3">
          <h1 className="break-words text-2xl font-black leading-tight text-[#06485c]">{name}</h1>
          <div className="flex flex-wrap items-end justify-between gap-2">
            {!isLodging(p) && <RuPrice p={p} big />}
            <div className="flex items-center gap-2">
              <BuyButton p={p} />
              <ShareCurrent label={`Поделиться: ${copy?.name || p.name}`} />
            </div>
          </div>
          {copy?.short && <p className="text-sm font-semibold leading-relaxed text-[#64748B]">{copy.short}</p>}
          {copy?.note && <p className="text-sm font-bold text-[#0b7d99]">{copy.note}</p>}
        </div>
      </section>
      {facts.length >= 2 && <CourseFacts facts={facts} locale="ru" />}
      {copy?.content && copy.content.length > 0 && <section className="ds-note"><RuBlocks blocks={copy.content} /></section>}
      <FaqList path={p.path} />
      {p.path.startsWith("/deepsiam/insurance") && <InsuranceLinks current={p} />}
      <a href="tel:0542444505" className="ds-help">
        <span className="ds-help-ico"><Phone className="h-5 w-5" /></span>
        <span className="flex flex-col">
          <span className="text-base font-extrabold">Мы рядом, если есть любой вопрос</span>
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
    <nav aria-label="Другие варианты страховки" className="ds-note">
      <h2 className="text-lg font-black text-[#06485c]">Другие варианты страховки</h2>
      <ul className="mt-2 flex flex-col gap-1 text-sm font-bold text-[#0369A1]">
        <li><Link href="/ru/deepsiam/insurance">Все страховки для дайвинга</Link></li>
        {others.map(p => <li key={p.id}><Link href={russianHref(p.path)}>{ruCopy(p.path)?.h1 || p.name}</Link></li>)}
      </ul>
    </nav>
  );
}

function CategoryViewRu({ c }: { c: Category }) {
  const copy = ruCopy(c.path);
  const list = listedProductsOf(c);
  const subs = c.subs.filter(s => getCategory(s.path) && !getCategory(s.path).missing);
  return (
    <div className="flex flex-col gap-4">
      {subs.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {subs.map(s => (
            <RuTile key={s.path} path={s.path} title={ruName(s.path, s.title)} banner={s.banner} alt={ruCopy(s.path)?.imageAlt || `${ruName(s.path, "Дайвинг")} в Эйлате`} />
          ))}
        </div>
      )}
      {copy?.intro && copy.intro.length > 0 && <section className="ds-note"><RuBlocks blocks={copy.intro} /></section>}
      {c.path === "/deepsiam/promotions" && (
        <nav className="ds-lodge-links" aria-label="Проживание для дайверов">
          <Link href="/ru/deepsiam/promotions/jacobeilat/divers-lodging-gold" className="ds-lodge-link">Проживание Gold для дайверов</Link>
          <Link href="/ru/deepsiam/promotions/jacobeilat/divers-lodging-savings" className="ds-lodge-link">Проживание Savings для дайверов</Link>
          <Link href="/lodging" className="ds-lodge-link">Сайт проживания в Эйлате</Link>
        </nav>
      )}
      {list.length > 0 && <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">{list.map(p => <ProductCardRu key={p.id} p={p} />)}</div>}
      <FaqList path={c.path} />
    </div>
  );
}

const RU_HOME_ALTS: Record<string, string> = {
  "/deepsiam/diving-school": "Иллюстрация улыбающейся медузы среди розовых кораллов и огней",
  "/deepsiam/scuba-diving/diving-with-instructor": "Иллюстрация фиолетовых морских коньков на тёмном фоне",
  "/deepsiam/scuba-diving/equipment-for-rent": "Иллюстрация двух маленьких крабов на белом коралле",
  "/deepsiam/insurance": "Иллюстрация медуз над коралловым рифом в голубой воде",
  "/deepsiam/cosumer-clubs": "Иллюстрация жёлтой морской звезды на песчаном дне с маленькими рыбами",
};

const RU_HOME_TITLES: Record<string, string> = {
  "/deepsiam/cosumer-clubs": "Клубы потребителей",
};

export function RussianHomeView() {
  const copy = ruCopy(ROOT);
  const moved = new Set<string>(Array.from(PRIVATE_LODGING_IDS).concat(lodgingUnits().map(unit => unit.id)));
  const tiles = deepsiamHomeTiles();
  const total = Object.keys(CATALOG.products).filter(id => !moved.has(id)).length;
  return (
    <DeepSiamConcept
      locale="ru"
      heading={copy?.h1 || "Дайвинг в Эйлате с Deep Siam"}
      productCount={total}
      sectionCount={tiles.length}
      shareToken={DEEPSIAM_CATALOG_TOKEN}
      tiles={tiles.map(t => {
        const category = getCategory(t.path);
        const image = t.image ?? (category ? coverOf(category) : null);
        const title = RU_HOME_TITLES[t.path] || ruName(t.path, t.title);
        return {
          path: russianExistingHref(t.path),
          title,
          image,
          alt: RU_HOME_ALTS[t.path] || ruCopy(t.path)?.imageAlt || title,
        };
      })}
      hits={searchIndex().flatMap(item => {
        const translated = ruCopy(item.path);
        if (!translated?.name) return [];
        const product = getProductByPath(item.path);
        const catPath = product?.categories[0] ?? "";
        return [{
          id: item.id,
          name: translated.name,
          short: (translated.short || item.short).slice(0, 90),
          path: russianExistingHref(item.path),
          thumb: item.thumb,
          cat: catPath ? (RU_HOME_TITLES[catPath] || ruName(catPath, item.cat)) : item.cat,
        }];
      })}
      lodgeLinks={[
        { href: russianExistingHref("/deepsiam/promotions"), label: "Проживание Deep Siam в Эйлате" },
        { href: russianExistingHref("/deepsiam/promotions/jacobeilat/divers-lodging-gold"), label: "Проживание Gold для дайверов" },
        { href: russianExistingHref("/deepsiam/promotions/jacobeilat/divers-lodging-savings"), label: "Проживание Savings для дайверов" },
        { href: "/lodging", label: "Сайт проживания и бронирование" },
      ]}
      seoIntro={(copy?.intro ?? []).filter(block => block.t === "p").map(block => block.text)}
      seoFaqs={ruFaqs(ROOT)}
    />
  );
}

export function RussianPathView({ hePath }: { hePath: string }) {
  const wrap = (children: React.ReactNode) => (
    <div className="ds-site phone-footer-nav mx-auto flex w-full min-w-0 max-w-3xl flex-col gap-3 pb-10" dir="ltr" lang="ru">{children}</div>
  );
  const product = getProductByPath(hePath);
  if (product) {
    return wrap(
      <>
        <div className="flex flex-col gap-2">
          <div className="flex justify-end">
            <LanguageSwitch path={hePath} locale="ru" />
          </div>
          <RuCrumbs path={hePath} />
        </div>
        <ProductDetailRu p={product} />
      </>,
    );
  }
  const category = getCategory(hePath);
  if (!category || category.missing) return null;
  const copy = ruCopy(hePath);
  return wrap(
    <>
      <RuCrumbs path={hePath} />
      <RuHeader title={copy?.h1 || ruName(hePath, category.title || "Deep Siam")} path={hePath} />
      <div className="flex justify-start">
        <ShareCurrent label="Поделиться этой категорией" />
      </div>
      <CategoryViewRu c={category} />
    </>,
  );
}

export function russianSeo(hePath: string): { title: string; description: string } | null {
  const copy = ruCopy(hePath);
  if (!copy) return null;
  return { title: copy.seoTitle, description: copy.metaDescription };
}

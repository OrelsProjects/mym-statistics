import React from "react";
import Link from "next/link";
import { ChevronLeft, ExternalLink, MapPin, MessageCircle, Phone, Sparkles } from "lucide-react";
import { CATALOG, CATALOG_SHARE_TOKEN, CONSUMER_PRICES_PATH, HOME_SEO, INFO_BY_ID, countProducts, coverOf, getCategory, getInfoByPath, getProductByPath, homeTiles, infoSeo, productsOf, promotedOf, searchIndex, titleOf, type Block, type Category, type InfoPage, type Product } from "@/app/(content)/sochnim/catalog";
import { ConsumerPriceList } from "@/app/(content)/sochnim/consumerPrices";
import { ContentBlocks, Crumbs, L, levelOf } from "@/app/(content)/sochnim/views";
import { packageItems } from "@/app/(content)/sochnim/packageItems";
import PackageBuilder from "@/app/(content)/sochnim/packageBuilder";
import { ShareButton } from "@/app/(content)/prices/priceViews";
import { AgentProductPrice } from "@/components/agent/AgentProductPrice";
import { AccessControls } from "@/components/agent/AgentCircle";
import { removedItemIds } from "@/lib/removedCatalogItems.server";
import IpadSearch from "./IpadSearch";
import IpadGallery from "./IpadGallery";
import DesertSeaHero from "./DesertSeaHero";

const card = "rounded-[1.75rem] bg-white p-6 shadow-[0_4px_18px_rgba(15,23,42,0.06)] ring-1 ring-[#E2E8F0]";
const GRID_TILES = "grid grid-cols-[repeat(auto-fill,minmax(17rem,1fr))] gap-5";
const GRID_CARDS = "grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-5";

/** Wrapper: right-hand navigation rail (RTL) + wide content area. Everything on /ipad/<token> lives in it. */
async function Shell({ base, active, crumbsFor, children }: { base: string; active: string; crumbsFor?: string; children: React.ReactNode }) {
  const removed = await removedItemIds();
  const tiles = homeTiles();
  return (
    <div className="ipad-root min-h-[100dvh] bg-[#F8FAFC] font-heebo" dir="rtl">
      <div className="ipad-hero-bleed-wrap">
        <DesertSeaHero variant="bleed" />
      </div>
      <div className="ipad-body md:flex">
      <aside className="ipad-rail flex flex-col gap-4 bg-white p-4 ring-1 ring-[#E2E8F0] md:sticky md:top-0 md:h-[100dvh] md:w-[16.5rem] md:shrink-0 md:overflow-y-auto xl:w-[18.5rem]" aria-label="ניווט">
        <Link href={base} aria-label="אטרקציות באילת — דיפ תיירות מדבר וים" data-testid="header-logo" className="flex !min-h-0 flex-col items-center gap-1.5 !px-1">
          <img src="/images/logo-deep-tours.svg" alt="" width={209} height={116} decoding="async" className="h-auto w-full max-w-[14rem] object-contain" />
          <span data-testid="site-title" className="block w-full whitespace-nowrap text-center font-black leading-tight text-[#0F172A]">אטרקציות באילת</span>
        </Link>
        <AccessControls variant="stack" />
        <Link
          href={`${base}/package`}
          data-testid="ipad-package-link"
          className={`flex min-h-14 items-center justify-center gap-2 rounded-2xl px-4 text-lg font-black text-white shadow-[0_8px_22px_rgba(255,61,20,0.4)] active:scale-[0.98] ${active === "/package" ? "ring-4 ring-[#FED7AA]" : ""}`}
          style={{ background: "linear-gradient(135deg, #FF8A00 0%, #FF4D00 48%, #FF2D55 100%)" }}
        >
          <Sparkles className="h-6 w-6" /> הרכיבו חבילה
        </Link>
        <nav className="flex flex-col gap-1.5" aria-label="מדורים">
          <Link href={base} className={`ipad-nav-item ${active === "" ? "is-active" : ""}`}>ראשי</Link>
          {tiles.map(t => (
            <Link key={t.path} href={L(t.path, base)} className={`ipad-nav-item ${active === t.path ? "is-active" : ""}`}>
              {t.title}
            </Link>
          ))}
        </nav>
        <div className="mt-auto pt-2">
          <ShareButton token={CATALOG_SHARE_TOKEN} title="אתר סוכנים" basePath="/c" label="שיתוף האתר" className="!h-16 w-full !text-lg" />
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-5 pb-12 pt-5 xl:px-8">
        <div className="mx-auto flex w-full max-w-[84rem] flex-col gap-5">
          <div className="ipad-hero-inmain">
            <DesertSeaHero variant="card" />
          </div>
          <IpadSearch items={searchIndex().filter(i => !removed.has(i.id))} base={base} />
          {crumbsFor && <Crumbs path={crumbsFor} base={base} />}
          {children}
        </div>
      </main>
      </div>
    </div>
  );
}

function Tile({ path, title, image, base, count }: { path: string; title: string; image?: string | null; base: string; count?: number }) {
  const c = getCategory(path);
  const img = image ?? promotedOf(path)?.image ?? (c ? coverOf(c) : null);
  return (
    <Link href={L(path, base)} data-testid="ipad-cat-tile" className="ipad-cat-tile group relative block aspect-[16/10] overflow-hidden rounded-[1.75rem] bg-[#F1F5F9] shadow-[0_8px_26px_rgba(15,23,42,0.16)] ring-1 ring-[#E2E8F0] active:scale-[0.99]">
      {img ? <img src={img} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover object-center transition group-hover:scale-[1.03]" /> : <span className="absolute inset-0 bg-[#E2E8F0]" />}
      <span className="rgb-bar absolute inset-x-0 top-0 z-10 h-1.5" />
      <span className="absolute inset-x-0 bottom-0 z-10 flex items-end justify-between gap-2 bg-gradient-to-t from-white from-15% via-white/90 to-transparent px-5 pb-4 pt-14">
        <span className="text-2xl font-black leading-tight text-[#0F172A] [text-shadow:0_1px_0_rgba(255,255,255,0.8)]">{title}</span>
        {count ? <span className="shrink-0 rounded-full bg-white/95 px-3 py-1 text-sm font-bold text-[#0F172A] shadow-sm ring-1 ring-[#E2E8F0]">{count} מוצרים</span> : null}
      </span>
    </Link>
  );
}

function IpadProductCard({ p, base }: { p: Product; base: string }) {
  return (
    <article className="flex flex-col overflow-hidden rounded-[1.5rem] bg-white shadow-[0_4px_18px_rgba(15,23,42,0.08)] ring-1 ring-[#E2E8F0]">
      <Link href={L(p.path, base)} className="flex flex-1 flex-col active:bg-[#F8FAFC]">
        {p.thumb ? <img src={p.thumb} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover" /> : <span className="block aspect-[4/3] w-full bg-[#F1F5F9]" />}
        <div className="flex flex-col gap-1.5 px-4 pb-2 pt-3">
          <h3 className="break-words text-lg font-extrabold leading-snug text-[#0F172A]">{p.name}</h3>
          {p.short && <p className="line-clamp-2 break-words text-sm font-medium leading-snug text-[#64748B]">{p.short}</p>}
        </div>
      </Link>
      <div className="flex items-center justify-between gap-2 px-4 pb-4 pt-1">
        <AgentProductPrice itemId={p.id} catalogPrice={p.price} level={levelOf(p)} variant="card" />
        <ShareButton token={p.shareToken} title={p.name} basePath="/s" className="!min-h-16 !px-5 !text-lg" />
      </div>
    </article>
  );
}

function InfoCard({ i, base }: { i: InfoPage; base: string }) {
  return (
    <div className="flex min-h-[5.5rem] items-center gap-3 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-[#E2E8F0]">
      <Link href={L(i.path, base)} className="flex min-w-0 flex-1 items-center gap-3">
        {i.images[0] ? <img src={i.images[0]} alt="" loading="lazy" className="h-16 w-16 shrink-0 rounded-xl object-cover" /> : <span className="h-16 w-16 shrink-0 rounded-xl bg-[#F1F5F9]" />}
        <span className="min-w-0 flex-1 break-words text-base font-extrabold text-[#0F172A]">{i.title}</span>
        <ChevronLeft className="h-5 w-5 shrink-0 text-[#CBD5E1]" />
      </Link>
      <ShareButton token={i.shareToken} title={i.title} basePath="/s" className="!min-h-16 !px-5 !text-lg" />
    </div>
  );
}

function Heading({ title, sub }: { title: string; sub?: string }) {
  return (
    <header className="flex flex-col gap-1 px-1">
      <h1 className="text-4xl font-black leading-tight text-[#0F172A]">{title}</h1>
      {sub && <p className="text-base font-semibold text-[#64748B]">{sub}</p>}
    </header>
  );
}

const TextCard = ({ blocks, base }: { blocks: Block[]; base?: string }) => (
  <section className={`${card} ipad-cols`}><ContentBlocks blocks={blocks} base={base} /></section>
);

export async function IpadHome({ base }: { base: string }) {
  const removed = await removedItemIds();
  const secs = homeTiles();
  const total = Object.keys(CATALOG.products).filter(id => !removed.has(id)).length;
  return (
    <Shell base={base} active="">
      <section className="flex items-start gap-5">
        <div className={`${card} flex min-w-0 flex-1 flex-col justify-center gap-3`}>
          <h1 className="text-4xl font-black leading-tight text-[#0F172A]">{HOME_SEO.h1}</h1>
          <p className="text-base font-semibold text-[#64748B]">{`${total} מוצרים ב־${secs.length} מדורים`}</p>
          {HOME_SEO.intro?.length ? <div className="text-[1.05rem]"><ContentBlocks blocks={HOME_SEO.intro} base={base} /></div> : null}
        </div>
        <Link
          href={`${base}/package`}
          data-testid="ipad-home-package"
          aria-label="הרכיבו חבילה"
          className="ipad-home-package relative flex h-[260px] w-[260px] shrink-0 flex-col items-center justify-center gap-0.5 overflow-hidden rounded-full p-2 text-center text-white shadow-[0_10px_30px_rgba(255,61,20,0.35)] active:scale-[0.99]"
          style={{ background: "linear-gradient(135deg, #FF8A00 0%, #FF4D00 48%, #FF2D55 100%)" }}
        >
          <Sparkles className="h-12 w-12 shrink-0" />
          <span className="text-[1.6rem] font-black leading-tight">הרכיבו חבילה</span>
        </Link>
      </section>
      <div className={GRID_TILES}>
        {secs.map(s => {
          const c = getCategory(s.path);
          return <Tile key={s.path} path={s.path} title={s.title} image={s.image} base={base} count={c ? countProducts(c) : undefined} />;
        })}
      </div>
      <p className="pt-1 text-center text-xs font-semibold text-[#94A3B8]">התוכן הועתק מהדפים הפומביים של sochnim.net ({CATALOG.fetchedAt.split("-").reverse().join("/")}). ללא מחירי סוכן.</p>
    </Shell>
  );
}

function sectionOf(path: string) {
  const tiles = homeTiles();
  const hit = tiles.find(t => path === t.path || path.startsWith(t.path + "/"));
  return hit?.path ?? "";
}

export async function IpadPath({ path, base }: { path: string; base: string }) {
  const removed = await removedItemIds();
  const product = getProductByPath(path);
  if (product) {
    if (removed.has(product.id)) return null;
    const crumbPath = path;
    const sec = sectionOf(product.categories?.[0] ?? "");
    return <Shell base={base} active={sec} crumbsFor={crumbPath}><ProductPage p={product} /></Shell>;
  }
  if (path === CONSUMER_PRICES_PATH) {
    const seo = infoSeo("consumer-prices");
    if (!seo) return null;
    return (
      <Shell base={base} active="" crumbsFor={path}>
        <Heading title={seo.h1} />
        {seo.intro?.length ? <section className={card}><ContentBlocks blocks={seo.intro} base={base} /></section> : null}
        <ConsumerPriceList base={base} removed={removed} />
      </Shell>
    );
  }
  const info = getInfoByPath(path);
  if (info) return <Shell base={base} active="" crumbsFor={path}><InfoPage_ i={info} base={base} /></Shell>;
  const category = getCategory(path);
  if (!category || category.missing) return null;
  const title = titleOf(path);
  return (
    <Shell base={base} active={sectionOf(path)} crumbsFor={path}>
      <CategoryPage c={category} title={title} base={base} removed={removed} />
    </Shell>
  );
}

function CategoryPage({ c, title, base, removed }: { c: Category; title: string; base: string; removed: Set<string> }) {
  const subs = c.subs ?? [];
  const list = productsOf(c).filter(p => !removed.has(p.id));
  const info = (c.info ?? []).map(id => INFO_BY_ID[id]).filter(Boolean);
  const pages = (c.pages ?? []).map(id => INFO_BY_ID[id]).filter(Boolean);
  return (
    <>
      <Heading title={c.seo?.h1 ?? title} sub={list.length ? `${list.length} מוצרים` : undefined} />
      {subs.length > 0 && (
        <div className={GRID_TILES}>
          {subs.map(s => <Tile key={s.path} path={s.path} title={s.title} image={s.banner} base={base} />)}
        </div>
      )}
      {c.seo?.intro?.length ? <TextCard blocks={c.seo.intro} base={base} /> : null}
      {c.intro && c.intro.length > 0 && <TextCard blocks={c.intro} base={base} />}
      {c.iframe && (
        <section className={`${card} flex flex-col items-center gap-3 !py-8 text-center`}>
          <p className="text-base font-semibold text-[#64748B]">ההזמנה ב{title} נעשית במערכת הזמנות חיצונית באתר המקורי.</p>
          <a href={c.source} target="_blank" rel="noopener noreferrer" className="flex min-h-16 items-center gap-1.5 rounded-full bg-[#0F172A] px-5 text-base font-extrabold text-white">
            לפתיחה ב-sochnim.net <ExternalLink className="h-4 w-4" />
          </a>
        </section>
      )}
      {list.length > 0 && <div className={GRID_CARDS}>{list.map(p => <IpadProductCard key={p.id} p={p} base={base} />)}</div>}
      {info.length > 0 && <div className="grid grid-cols-[repeat(auto-fill,minmax(22rem,1fr))] gap-3">{info.map(i => <InfoCard key={i.id} i={i} base={base} />)}</div>}
      {pages.length > 0 && (
        <div className="flex flex-col gap-3">
          <h2 className="px-1 pt-1 text-2xl font-black text-[#0F172A]">דיפ טורס – עוד מידע</h2>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(22rem,1fr))] gap-3">{pages.map(i => <InfoCard key={i.id} i={i} base={base} />)}</div>
        </div>
      )}
      {!subs.length && !c.products.length && !c.iframe && !(c.intro && c.intro.length) && !info.length && (
        <p className={`${card} text-center text-base font-semibold text-[#94A3B8]`}>אין כרגע מוצרים בקטגוריה הזו באתר המקורי.</p>
      )}
    </>
  );
}

function ProductPage({ p }: { p: Product }) {
  const images = Array.from(new Set([...p.images, ...(p.dt?.images ?? [])])).slice(0, 12);
  const level = levelOf(p);
  const specs = p.specs ?? p.dt?.specs ?? [];
  const qa = p.qa ?? p.dt?.qa ?? [];
  const map = p.map ?? p.dt?.map ?? null;
  const main = p.content.length ? p.content : p.about ? [{ t: "p", text: p.about } as Block] : [];
  const extra = p.dt?.content ?? [];
  return (
    <>
      <section className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <IpadGallery images={images.length ? images : p.thumb ? [p.thumb] : []} alt={p.name} />
        <div className="flex flex-col gap-4 lg:sticky lg:top-5">
          <div className="overflow-hidden rounded-[1.75rem] bg-white shadow-[0_8px_30px_rgba(15,23,42,0.08)] ring-1 ring-[#E2E8F0]">
            <div className="rgb-bar h-1.5 w-full" />
            <div className="flex flex-col gap-4 p-6">
              <h1 className="break-words text-4xl font-black leading-tight text-[#0F172A]">{p.seo?.h1 ?? p.name}</h1>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <AgentProductPrice itemId={p.id} catalogPrice={p.price} level={level} variant="detail" />
                <ShareButton token={p.shareToken} title={p.name} basePath="/s" label="שיתוף המוצר" className="!min-h-16 !px-5 !text-lg" />
              </div>
              {p.seo?.intro?.length ? (
                <div className="text-base font-semibold leading-relaxed text-[#64748B]">{p.seo.intro.map((b, i) => <p key={i}>{b.text}</p>)}</div>
              ) : p.short ? (
                <p className="text-base font-semibold leading-relaxed text-[#64748B]">{p.short}</p>
              ) : null}
              {specs.length > 0 && (
                <dl className="grid grid-cols-2 gap-2.5">
                  {specs.map(s => (
                    <div key={s.label} className="rounded-xl bg-[#F8FAFC] px-3.5 py-2.5 ring-1 ring-[#E2E8F0]">
                      <dt className="text-xs font-bold text-[#64748B]">{s.label}</dt>
                      <dd className="break-words text-base font-extrabold text-[#0F172A]">{s.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
            <a href="tel:0542444505" className="flex min-h-16 items-center gap-3 rounded-2xl bg-[#070B1A] px-4 text-white">
              <span className="rgb-bg flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"><Phone className="h-5 w-5" /></span>
              <span className="flex flex-col"><span className="text-sm font-extrabold leading-tight">אנחנו כאן כדי לעזור לך בכל שאלה</span><span className="text-sm font-semibold text-white/75" dir="ltr">054-2444505</span></span>
            </a>
            <a href="https://wa.me/972542444505" target="_blank" rel="noopener noreferrer" className="flex min-h-16 items-center justify-center gap-2 rounded-2xl bg-[#25D366] px-4 text-lg font-extrabold text-white shadow-[0_6px_18px_rgba(37,211,102,0.35)]">
              <MessageCircle className="h-6 w-6" /> WhatsApp
            </a>
          </div>
        </div>
      </section>
      {main.length > 0 && <TextCard blocks={main} />}
      {extra.length > 0 && <TextCard blocks={extra} />}
      {qa.length > 0 && (
        <section className={`${card} grid items-start gap-3 lg:grid-cols-2`}>
          {qa.map((q, i) => (
            <details key={i} className="rounded-xl bg-[#F8FAFC] px-4 py-3 ring-1 ring-[#E2E8F0]">
              <summary className="min-h-16 cursor-pointer py-2 text-base font-extrabold text-[#0F172A]">{q.q}</summary>
              <div className="pt-2"><ContentBlocks blocks={q.a} /></div>
            </details>
          ))}
        </section>
      )}
      {map && (
        <a href={`https://maps.google.com/maps?q=${encodeURIComponent(map)}`} target="_blank" rel="noopener noreferrer" className={`${card} flex min-h-16 items-center gap-3 !py-3`}>
          <MapPin className="h-6 w-6 shrink-0 text-[#0284C7]" />
          <span className="text-base font-extrabold text-[#0F172A]">מיקום במפה</span>
        </a>
      )}
    </>
  );
}

function InfoPage_({ i, base }: { i: InfoPage; base: string }) {
  return (
    <>
      <Heading title={i.seo?.h1 ?? i.title} />
      <section className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        {i.images.length > 0 && <IpadGallery images={i.images} alt={i.title} />}
        <div className="flex flex-col gap-4">
          <div className="flex justify-start"><ShareButton token={i.shareToken} title={i.title} basePath="/s" className="!min-h-16 !px-5 !text-lg" /></div>
          {i.seo?.intro?.length ? <section className={card}><ContentBlocks blocks={i.seo.intro} base={base} /></section> : null}
        </div>
      </section>
      {i.content.length > 0 && <TextCard blocks={i.content} base={base} />}
      {i.source ? (
        <a href={i.source} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center justify-center gap-1.5 text-xs font-bold text-[#94A3B8]">
          המקור באתר deeptours.co.il <ExternalLink className="h-3.5 w-3.5" />
        </a>
      ) : null}
    </>
  );
}

export async function IpadPackage({ base }: { base: string }) {
  const removed = await removedItemIds();
  return (
    <Shell base={base} active="/package">
      <Heading title="הרכיבו חבילה" />
      <div className="ipad-builder">
        <PackageBuilder items={packageItems().filter(i => !removed.has(i.id))} />
      </div>
    </Shell>
  );
}

import React from "react";
import { CATALOG, DEEPSIAM_CATALOG_TOKEN, HOME_SEO, PRIVATE_LODGING_IDS, ROOT, coverOf, deepsiamHomeTiles, getCategory, getProductByPath, searchIndex, titleOf } from "./catalog";
import { lodgingUnits } from "./lodgingUnits";
import { shareTokenOfCategory } from "./categoryShare";
import { CategoryTile, CategoryView, ContentBlocks, Crumbs, DeepSiamHeader, ProductDetail } from "./views";
import { CentralParkDetail, PrivateLodgingCatalog } from "./CentralParkPages";
import { CENTRAL_PARK_CATEGORY, isCentralParkPath } from "./centralPark";
import SearchBox from "../sochnim/searchBox";
import { ShareButton } from "../prices/priceViews";
import DeepSiamConcept from "./DeepSiamConcept";
import { LanguageSwitch } from "./LanguageSwitch";

/** Deep Siam home. `base` set = public copy (/c/<token>): links stay inside it. */
export function HomeView({ base }: { base?: string }) {
  const moved = new Set<string>(Array.from(PRIVATE_LODGING_IDS).concat(lodgingUnits().map(unit => unit.id)));
  const tiles = deepsiamHomeTiles();
  const total = Object.keys(CATALOG.products).filter(id => !moved.has(id)).length;
  if (!base) {
    return (
      <DeepSiamConcept
        heading={HOME_SEO.h1}
        productCount={total}
        sectionCount={tiles.length}
        shareToken={DEEPSIAM_CATALOG_TOKEN}
        tiles={tiles.map(t => {
          const category = getCategory(t.path);
          const image = t.image ?? (category ? coverOf(category) : null);
          const alts: Record<string, string> = {
            "/deepsiam/diving-school": "איור של מדוזה מחייכת בין אלמוגים ורודים ואורות",
            "/deepsiam/scuba-diving/diving-with-instructor": "איור של סוסוני ים סגולים על רקע כהה",
            "/deepsiam/scuba-diving/equipment-for-rent": "איור של שני סרטנים קטנים על אלמוג לבן",
            "/deepsiam/insurance": "איור של מדוזות מעל שונית אלמוגים במים כחולים",
            "/deepsiam/cosumer-clubs": "איור של כוכב ים צהוב על קרקעית חולית עם דגים קטנים",
          };
          return { path: t.path, title: t.title, image, alt: alts[t.path] || t.title };
        })}
        hits={searchIndex().map(i => ({ id: i.id, name: i.name, short: i.short, path: i.path, thumb: i.thumb, cat: i.cat }))}
      />
    );
  }
  return (
    <div className="ds-site phone-footer-nav mx-auto flex w-full max-w-3xl flex-col gap-4 pb-10 font-heebo" dir="rtl">
      <DeepSiamHeader title={HOME_SEO.h1} subtitle={`${total} מוצרים ב־${tiles.length} מדורים`} />
      {HOME_SEO.intro.length > 0 && (
        <section className="ds-note"><ContentBlocks blocks={HOME_SEO.intro} /></section>
      )}
      <SearchBox items={searchIndex()} base={base} root={ROOT} shareToken={DEEPSIAM_CATALOG_TOKEN} shareTitle="Deep Siam" shareTone="sea" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {tiles.map(t => <CategoryTile key={t.path} path={t.path} title={t.title} banner={t.image} base={base} />)}
      </div>
      <p className="text-center text-sm font-extrabold"><a href="/deepsiam/promotions" className="text-[#0b7d99] underline">לינה באילת של Deep Siam</a></p>
      <p className="pt-1 text-center text-xs font-semibold text-[#94A3B8]">התוכן הועתק מהדפים הפומביים של deepsiam.co.il ({CATALOG.fetchedAt.split("-").reverse().join("/")}). מחירים רגילים בלבד, ללא מחירי סוכן.</p>
    </div>
  );
}

export function PathView({ path, base, shareRoot }: { path: string; base?: string; shareRoot?: string }) {
  const wrap = (children: React.ReactNode) => <div className="ds-site phone-footer-nav mx-auto flex w-full min-w-0 max-w-3xl flex-col gap-3 pb-10 font-heebo" dir="rtl">{!base && <div className="flex justify-start"><LanguageSwitch path={path} locale="he" /></div>}{children}</div>;
  if (path === CENTRAL_PARK_CATEGORY && !base) return <PrivateLodgingCatalog />;
  const product = getProductByPath(path);
  if (product && isCentralParkPath(product.path)) return <CentralParkDetail path={product.path} base={base} />;
  if (product) return wrap(<><Crumbs path={path} base={base} root={shareRoot} /><ProductDetail p={product} standalone={!!base} base={base} /></>);
  const category = getCategory(path);
  if (!category || category.missing) return null;
  const title = titleOf(path);
  const shareToken = shareTokenOfCategory(path);
  return wrap(
    <>
      <Crumbs path={path} base={base} root={shareRoot} />
      <DeepSiamHeader title={category.seo?.h1 ?? title} small />
      {shareToken && (
        <div className="flex justify-start">
          <ShareButton token={shareToken} title={title} basePath="/c" label="שיתוף הקטגוריה" tone="sea" className="h-11 px-4 py-0 text-[15px]" />
        </div>
      )}
      <CategoryView c={category} base={base} />
    </>,
  );
}

export function titleForPath(path: string) {
  return getProductByPath(path)?.name ?? (getCategory(path) ? titleOf(path) : "Deep Siam");
}

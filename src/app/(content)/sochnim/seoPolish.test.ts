import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import {
  CATALOG,
  INFO,
  PRODUCTS,
  getInfoByPath,
  getProductByPath,
  seoForPath,
} from "./catalog";
import { productFaqs } from "./productFaqs";
import { LODGING_APARTMENTS } from "@/lib/lodgingApartments";
import { LODGING_DESCRIPTION, LODGING_FAQS, LODGING_OG_DESCRIPTION, lodgingJsonLd, suites } from "@/lib/lodgingSite";
import { productJsonLd } from "@/lib/seoJsonLd";
import { CENTRAL_PARK_UNITS } from "@/app/(content)/deepsiam/centralPark";
import { RED_CANYON_JEEP_HIKE_PRICE } from "@/lib/retiredCatalogItems";
import { buildSitemap } from "@/lib/publicSitemap";
import nextConfig from "../../../../next.config.mjs";

const PRICE_PAGES: { slug: string; price: string }[] = [
  { slug: "beach-meals", price: "88" },
  { slug: "desert-acro-yoga", price: "150" },
  { slug: "desert-archery", price: "250" },
  { slug: "desert-chef-meal", price: "400" },
  { slug: "desert-odt", price: "150" },
  { slug: "desert-photography-workshop", price: "2,500" },
  { slug: "desert-sea-lectures", price: "75" },
  { slug: "desert-yoga-pilates", price: "150" },
  { slug: "field-meals-and-setup", price: "250" },
  { slug: "juggling-workshop", price: "150" },
  { slug: "sup-yoga-eilat", price: "390" },
  { slug: "eilat-rappelling-climbing", price: "350" },
  { slug: "omers-express-seaside", price: "125" },
  { slug: "omers-restaurant-meal", price: "125" },
  { slug: "desert-field-cooking-workshop", price: "250" },
  { slug: "red-canyon-jeep-hike", price: "210" },
];

const NO_PRICE_CLAIMS = [
  "אין מחיר מספרי בעמוד",
  "אין בעמוד מחיר מספרי",
  "בעמוד לא מופיע מחיר מספרי",
  "אין מחיר קבוע בעמוד",
  "אין מחיר מספרי בעמוד בעמוד הזה",
];

const ROBOTIC = [
  "אין הסבר את ההבדל, ולכן שני העמודים נשארו נפרדים ומסומנים לפי המחיר.",
  "אין בתיאור פירוט של גודל הכוס או של תנאי אחר, ולכן ההבדל היחיד שאפשר לציין הוא המחיר.",
  "בלי הסבר נוסף, העמודים נשארו נפרדים לפי המחיר.",
  "התיאור לא מפרט במה הם שונים מעבר למחיר, ולכן לא נוסף כאן הסבר שלא מופיע בעמוד.",
  "אין בתיאור הסבר להבדל המחיר בין שני השוברים של אותו משקה.",
  "בעמוד אין תיאור של משך, ציוד או מה בדיוק מצלמים. לכן העמוד לא מוסיף פרטים שלא מופיעים.",
  "בעמוד אין פירוט של מספר שעות או ציוד. לכן העמוד לא מוסיף אותם.",
  "משך מדויק לא צוין במחיר של 110 ש״ח, ולכן כדאי לברר את אורך השייט בתיאום.",
  "יש עמוד נפרד לאותו שם בלי מחיר רשום",
  "זה פריט נפרד בלי מחיר רשום.",
  "כדאי לקרוא את פירוט התוכנית בעמוד המקור לפני שבוחרים.",
  "אלה ציטוטים מהעמוד המקורי, בלי תוספת.",
  "התיאור המקורי כולל גם תרגול במים",
  "והקטלוג עצמו מתאר את המקום",
  "הקטלוג מתאר את המקום",
  "מחירי סוכן אינם מוצגים",
  "מחירי סוכן אינם מופיעים",
  "Accommodation in Eilat",
  "הפרטים המעודכנים מופיעים בעמוד הפעילות.",
  "פרטים מהעמוד:",
  "נק’ יציאה-",
  "נק’ סיום-",
  "בלי מחיר ללילה קבוע באתר",
  "כשהוא מפורסם באתר המקור",
  "מחיר ללילה מהאתר.",
  "אין כאן מחיר ללילה.",
  "והפרט הזה נשמר כאן.",
  "לפי תיאור הדירה",
  "לכל דירה עמוד נפרד עם מספר הדירה בכותרת",
];

const TRAIL_SLUGS = [
  "red-canyon-eilat",
  "mount-tzfahot-hike",
  "gevei-atek-hike",
  "meishar-seifim",
  "nahal-gesheron-to-mount-tzfahot",
  "amram-pillars-hike",
  "eilat-conquest-route",
];

const HUBS = [
  "src/app/(content)/sochnim/pages.tsx",
  "src/app/(content)/sochnim/views.tsx",
];

function productCopy(slug: string): string {
  const product = getProductByPath(`/sochnim/${slug}`);
  assert.ok(product, slug);
  const faqs = productFaqs(product.id).map(faq => `${faq.q}\n${faq.a}`).join("\n");
  return [
    product.seo?.seoTitle,
    product.seo?.metaDescription,
    product.seo?.h1,
    ...(product.seo?.intro ?? []).map(block => block.text),
    faqs,
  ].join("\n");
}

describe("Eilat attractions and lodging SEO polish", () => {
  it("does not claim a missing numeric price on pages with a displayed consumer price", () => {
    for (const row of PRICE_PAGES) {
      const copy = productCopy(row.slug);
      for (const phrase of NO_PRICE_CLAIMS) assert.equal(copy.includes(phrase), false, `${row.slug}: ${phrase}`);
      assert.match(copy, new RegExp(row.price.replace(",", ",?")));
    }
    const sea = getProductByPath("/sochnim/sea-land-attractions");
    assert.ok(sea);
    const seaCopy = `${sea?.seo?.metaDescription}\n${(sea?.seo?.intro ?? []).map(block => block.text).join("\n")}`;
    assert.equal(seaCopy.includes("אין מחיר מספרי בעמוד"), false);
    assert.match(seaCopy, /תיאום/);
    for (const product of PRODUCTS) {
      if (!product.price) continue;
      const copy = [
        product.seo?.metaDescription ?? "",
        ...(product.seo?.intro ?? []).map(block => block.text),
        ...productFaqs(product.id).map(faq => faq.a),
      ].join("\n");
      for (const phrase of NO_PRICE_CLAIMS) assert.equal(copy.includes(phrase), false, `${product.path}: ${phrase}`);
    }
  });

  it("cleans truncated and duplicated trail copy without inventing missing fragments", () => {
    const broken = [
      "ומתחילים את המסלול לפי הס",
      "יוצאים מחניון לילה שלמה תחתון ומ",
      "לנסוע דרך נחל רחם לנחל עת",
      "יש לנסו",
      "רכבי שטח עד משך",
      "נקודה מסוימת ב משך",
      "נגישות- רכבים פרטיים לנקודת משך",
      "משך המסלול- כחצי שעה משך המסלול- כחצי שעה",
      "עקבות מבצע עובדה לכיבוש אילת: טיול ג'יפים מהרי אילת לאום רשרש משך המסלול: כשעתיים עקבות",
    ];
    for (const slug of TRAIL_SLUGS) {
      const copy = productCopy(slug);
      for (const fragment of broken) assert.equal(copy.includes(fragment), false, `${slug}: ${fragment}`);
      assert.equal(copy.includes("פרטים מהעמוד"), false, slug);
      assert.equal(/נק[’'] יציאה-\s*(נק|$)/.test(copy), false, slug);
    }
    assert.match(productCopy("gevei-atek-hike"), /נחל עתק/);
    assert.match(productCopy("meishar-seifim"), /נקודת ההתחלה/);
    assert.match(productCopy("nahal-gesheron-to-mount-tzfahot"), /ההתחלה והסיום/);
  });

  it("keeps unique titles, descriptions, and H1s across attractions and lodging", () => {
    const titles = new Map<string, string>();
    const h1s = new Map<string, string>();
    const metas = new Map<string, string>();
    const add = (key: string, title: string, h1: string, meta: string) => {
      assert.equal(titles.has(title), false, `duplicate title ${title} (${titles.get(title)} / ${key})`);
      titles.set(title, key);
      if (h1) {
        assert.equal(h1s.has(h1), false, `duplicate h1 ${h1} (${h1s.get(h1)} / ${key})`);
        h1s.set(h1, key);
      }
      if (meta) {
        assert.equal(metas.has(meta), false, `duplicate meta ${meta} (${metas.get(meta)} / ${key})`);
        metas.set(meta, key);
      }
    };
    const home = seoForPath("/sochnim");
    add("home", home!.title, "אטרקציות באילת – ים, מדבר ולינה", home!.description ?? "");
    for (const category of Object.values(CATALOG.categories)) {
      if (category.missing || !category.seo) continue;
      add(category.path, category.seo.seoTitle, category.seo.h1, category.seo.metaDescription);
    }
    for (const product of PRODUCTS) {
      add(product.path, product.seo!.seoTitle, product.seo!.h1, product.seo!.metaDescription);
    }
    for (const info of INFO) {
      if (!info.seo) continue;
      add(info.path, info.seo.seoTitle, info.seo.h1, info.seo.metaDescription);
    }
    add("/lodging", "לינה באילת: דירות נופש, סוויטות ויחידות אירוח", "לינה באילת: דירות נופש, סוויטות ויחידות אירוח", LODGING_DESCRIPTION);
    for (const unit of LODGING_APARTMENTS) add(unit.path, unit.title, unit.h1, unit.meta);
    const activity = getProductByPath("/sochnim/red-canyon-eilat");
    const guide = getInfoByPath("/sochnim/info/red-canyon-trail");
    assert.notEqual(activity?.seo?.seoTitle, guide?.seo?.seoTitle);
    assert.match(activity?.seo?.seoTitle ?? "", /טיול הליכה/);
    assert.match(guide?.seo?.seoTitle ?? "", /מדריך מסלול/);
  });

  it("removes remaining internal or robotic public wording", () => {
    const blob = [
      readFileSync("src/app/(content)/sochnim/data/seo-overrides.json", "utf8"),
      readFileSync("src/app/(content)/sochnim/data/product-faqs.json", "utf8"),
      readFileSync("src/app/(content)/sochnim/consumerPrices.tsx", "utf8"),
      readFileSync("src/lib/lodgingSite.ts", "utf8"),
      readFileSync("src/lib/lodgingApartments.ts", "utf8"),
      readFileSync("src/app/lodging/LodgingHome.tsx", "utf8"),
      INFO.find(info => info.id === "g7954")?.title ?? "",
    ].join("\n");
    for (const phrase of ROBOTIC) assert.equal(blob.includes(phrase), false, phrase);
    assert.equal(LODGING_FAQS.some(faq => faq.a.includes("16:00") || faq.a.includes("10:00")), false);
    assert.equal(LODGING_FAQS.some(faq => faq.a.includes("15:00") && faq.a.includes("11:00")), true);
    assert.equal(suites().find(stay => stay.id === "2721")?.bullets.includes("Wi-Fi וחניה ציבורית"), true);
    assert.equal(JSON.stringify(suites()).includes("חניה צמודה"), false);
    const jeep = getProductByPath("/sochnim/red-canyon-jeep-hike");
    assert.equal(jeep?.price, RED_CANYON_JEEP_HIKE_PRICE);
    assert.match(jeep?.seo?.metaDescription ?? "", /210/);
    const ld = productJsonLd({
      name: jeep?.seo?.h1 || jeep!.name,
      url: "https://www.0542444505.com/eilat-attractions/red-canyon-jeep-hike",
      price: 210,
      crumbs: [{ name: "אטרקציות באילת", url: "https://www.0542444505.com/eilat-attractions" }],
    });
    const offer = ((ld["@graph"] as Record<string, unknown>[])[1].offers ?? {}) as Record<string, unknown>;
    assert.equal(offer.price, 210);
    assert.equal(offer.priceCurrency, "ILS");
    const desert = readFileSync("src/app/(content)/sochnim/data/seo-overrides.json", "utf8");
    assert.equal(desert.includes("חניה צמודה"), false);
    for (const unit of CENTRAL_PARK_UNITS) {
      const blob = JSON.stringify(unit);
      assert.equal(blob.includes("16:00"), false, unit.id);
      assert.equal(blob.includes("10:00"), false, unit.id);
      assert.match(blob, /15:00/);
      assert.match(blob, /11:00/);
    }
  });

  it("eager-loads the first hub or category image and keeps consumer-prices on the hub", () => {
    const pages = readFileSync(HUBS[0], "utf8");
    const views = readFileSync(HUBS[1], "utf8");
    assert.match(pages, /eager=\{i === 0\}/);
    assert.match(pages, /\/eilat-attractions\/consumer-prices/);
    assert.match(views, /fetchPriority=\{eager \? "high" : "auto"\}/);
    assert.match(views, /loading=\{eager \? "eager" : "lazy"\}/);
    assert.match(views, /eagerFirst=\{!subs.length\}/);
  });

  it("updates attractions and lodging sitemap lastmod to 24 Dec 2026", async () => {
    const sitemap = await buildSitemap();
    const attractions = sitemap.find(entry => entry.url === "https://www.0542444505.com/eilat-attractions");
    const lodging = sitemap.find(entry => entry.url === "https://www.0542444505.com/lodging");
    assert.equal(attractions?.lastModified.toISOString(), "2026-12-24T12:00:00.000Z");
    assert.equal(lodging?.lastModified.toISOString(), "2026-12-24T12:00:00.000Z");
    const gear = sitemap.find(entry => entry.url === "https://www.0542444505.com/diving-equipment");
    assert.equal(gear?.lastModified.toISOString(), "2026-12-16T12:00:00.000Z");
  });

  it("301s safe bare legacy lodging and catalog URLs in one hop", async () => {
    const redirects = (await nextConfig.redirects?.()) ?? [];
    const bySource = new Map(redirects.map(row => [row.source, row]));
    const cases: [string, string][] = [
      ["/accommodation-in-eilat", "/lodging"],
      ["/rentals", "/eilat-attractions"],
      ["/schools", "/eilat-attractions"],
      ...["7892", "6641", "6639", "6638", "6637", "6614", "6546", "6545"].map(id => [`/dt/${id}`, "/lodging"] as [string, string]),
    ];
    for (const [source, destination] of cases) {
      const row = bySource.get(source);
      assert.ok(row, source);
      assert.equal(row?.destination, destination, source);
      assert.equal(row?.statusCode, 301, source);
      assert.equal(bySource.has(destination), false, destination);
    }
    assert.equal(bySource.get("/ipad")?.destination, "/ipad/uiMqxpklD6CyuyT6Hw6FAi_4");
  });

  it("keeps lodging OG description aligned and omits fabricated availability", () => {
    assert.equal(LODGING_OG_DESCRIPTION, LODGING_DESCRIPTION);
    const json = JSON.stringify(lodgingJsonLd());
    assert.equal(json.includes("סמטת טורקיז"), false);
    assert.equal(json.includes("טורקיז 2"), false);
    assert.match(json, /"streetAddress":"משעול רקפת 3"/);
    const guide = JSON.stringify(INFO.find(info => info.id === "g7954")?.seo ?? {});
    const lodgingGuide = JSON.stringify(INFO.find(info => info.id === "g7548")?.seo ?? {});
    for (const blob of [guide, lodgingGuide, JSON.stringify(LODGING_FAQS)]) {
      assert.equal(blob.includes("סמטת טורקיז"), false);
      assert.equal(blob.includes("טורקיז 2"), false);
    }
    assert.match(guide, /משעול רקפת 3/);
    assert.match(lodgingGuide, /משעול רקפת 3/);
    assert.equal(json.includes("InStock"), false);
    assert.match(json, /CollectionPage/);
    assert.match(json, /ItemList/);
    assert.match(json, /"checkinTime":"15:00"/);
    assert.match(json, /"checkoutTime":"11:00"/);
    assert.equal(json.includes("16:00"), false);
    assert.equal(json.includes("חניה צמודה"), false);
    const lodgingHome = readFileSync("src/app/lodging/LodgingHome.tsx", "utf8");
    assert.equal(lodgingHome.includes("סמטת טורקיז"), false);
    assert.equal(lodgingHome.includes("טורקיז 2"), false);
    assert.match(lodgingHome, /משעול רקפת 3/);
    const unitPage = readFileSync("src/app/lodging/[slug]/page.tsx", "utf8");
    assert.match(unitPage, /siteName: "לינה באילת"/);
    const lodgingNotFound = readFileSync("src/app/lodging/not-found.tsx", "utf8");
    const attractionsNotFound = readFileSync("src/app/eilat-attractions/not-found.tsx", "utf8");
    const middleware = readFileSync("src/middleware.ts", "utf8");
    const publicNotFound = readFileSync("src/lib/publicNotFound.ts", "utf8");
    assert.match(middleware, /isUnknownAttractionsPath/);
    assert.match(middleware, /isUnknownLodgingPath/);
    assert.match(publicNotFound, /lang="he" dir="rtl"/);
    assert.match(publicNotFound, /<h1[^>]*>העמוד לא נמצא<\/h1>|<h1 style="margin:0;font-size:1.5rem">\$\{input.heading\}<\/h1>/);
    for (const source of [lodgingNotFound, attractionsNotFound]) {
      assert.match(source, /העמוד לא נמצא/);
      assert.match(source, /noindex|index: false/);
      assert.match(source, /follow: true/);
    }
  });
});

/**
 * Builds Phase 3 clean-slug and 301 maps from the live catalog sources.
 * Run: node scripts/generate-phase3-urls.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = join(root, "src/app/(content)/sochnim/data");
const catalog = JSON.parse(readFileSync(join(dataDir, "catalog.json"), "utf8"));
const merged = JSON.parse(readFileSync(join(dataDir, "merged.json"), "utf8"));
const pricelist = JSON.parse(readFileSync(join(dataDir, "pricelist-slugs.json"), "utf8"));
const deeptours = JSON.parse(readFileSync(join(dataDir, "redirects.json"), "utf8"));

const TOKEN = "uiMqxpklD6CyuyT6Hw6FAi_4";
const PUBLIC = "/eilat-attractions";
const IPAD = `/ipad/${TOKEN}`;
const OLD_PUBLIC = `/c/${TOKEN}`;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const CATEGORY_SLUGS = {
  "/sochnim/more/info": "/sochnim/info",
  "/sochnim/more/for-agents": "/sochnim/for-agents",
  "/sochnim/more/consumer-prices": "/sochnim/consumer-prices",
  "/sochnim/workshops/WorkshopsBoutique": "/sochnim/workshops/workshops-boutique",
  "/sochnim/workshops/workshopfree-diving": "/sochnim/workshops/freediving",
  "/sochnim/beach-events-and-parties/kisuski/kisos3": "/sochnim/beach-events-and-parties/kisuski/beach-parties",
  "/sochnim/beach-events-and-parties/kisuski/kisusextra": "/sochnim/beach-events-and-parties/kisuski/extras",
  "/sochnim/beach-events-and-parties/kisuski/kisusmeal": "/sochnim/beach-events-and-parties/kisuski/meals",
};

const PRODUCT_SLUGS = {
  "2682": "intro-dive-eilat",
  "2719": "couples-studio-rakefet",
  "2721": "agas-suite-eilat",
  "3235": "eilat-conquest-route",
  "3236": "jeep-tour-eilat-90-min",
  "3237": "jeep-tour-eilat-4-hours",
  "3238": "jeep-tour-eilat-full-day",
  "3239": "jeep-tour-flamingo-pools-arava",
  "3240": "star-gazing-eilat-mountains",
  "3242": "razer-tour-eilat",
  "3311": "barbis-restaurant-meal",
  "3314": "omers-restaurant-meal",
  "3320": "omers-express-seaside",
  "3322": "beach-bar-3-hours-up-to-50-people",
  dt7546: "summer-camp-6-days-yamidbar",
  dt7529: "summer-camp-10-days-yamidbar",
  dt7171: "desert-bike-tours",
  dt7151: "freediving-course-eilat",
  dt7115: "desert-glamping",
  dt6759: "sea-and-land-package",
  dt6730: "desert-to-sea-package",
  dt6714: "night-desert-experience",
  dt6709: "refreshing-summer-package",
  dt6609: "dive-course-package-1-plus-2",
  dt6541: "snorkel-gear-set",
  dt6539: "mountains-to-waves-package",
  dt6388: "thermocan-rental",
  dt6368: "bike-field-operations",
  dt6365: "sup-eilat-gulf",
  dt6364: "windsurfing-eilat",
  dt6363: "water-skiing-eilat",
  dt6362: "parasailing-eilat",
  dt6361: "hasake-eilat",
  dt6359: "jet-ski-eilat",
  dt6358: "kayak-eilat",
  dt6356: "banana-boat-eilat",
  dt6354: "tube-ride-eilat",
  dt6351: "self-drive-boats-eilat",
  dt6344: "mount-tzfahot-jeep-climb",
  dt6343: "nahal-gesheron-hike",
  dt6341: "nahal-gesheron-mountain-drive",
  dt6339: "shahorat-canyon-jeep-hike",
  dt6337: "red-canyon-jeep-hike",
  dt6334: "desert-field-setup",
  dt6332: "large-group-field-operations",
  dt6331: "camp-to-camp-gear-transfer",
  dt6330: "night-camp-gear-transfer",
  dt6329: "field-bbq",
  dt6328: "poike-pot-rental",
  dt6326: "cooking-utensils-rental",
  dt6325: "field-mat-rental",
  dt6324: "field-lighting-rental",
  dt6323: "field-mattress-rental",
  dt6322: "shade-shelter-rental",
  dt6321: "tent-10-people",
  dt6320: "tent-4-people",
  dt6317: "camping-gear-package",
  dt6316: "eilat-glamping-compound",
  dt6315: "camping-compound-setup",
  dt6254: "amram-pillars-hike",
  dt6246: "red-canyon-hike",
  dt6242: "beach-meals",
  dt6241: "sup-yoga-eilat",
  dt6240: "field-meals-and-setup",
  dt6239: "desert-field-cooking-workshop",
  dt6238: "desert-chef-meal",
  dt6237: "desert-sea-lectures",
  dt6231: "desert-photography-workshop",
  dt6230: "desert-yoga-pilates",
  dt6229: "desert-acro-yoga",
  dt6227: "juggling-workshop",
  dt6226: "desert-odt",
  dt6225: "desert-archery",
  dt6222: "eilat-rappelling-climbing",
  dt6162: "sea-of-sands",
  dt6139: "mount-amir-nahal-amir",
  dt6138: "shahorat-canyon-loop",
  dt6137: "gevei-atek-hike",
  dt6136: "meishar-seifim",
  dt6135: "red-canyon-eilat",
  dt6133: "mount-shahmon-nahal-yael",
  dt6132: "nahal-gesheron-to-mount-tzfahot",
  dt6131: "nahal-gesheron-loop",
  dt6130: "mount-tzfahot-hike",
  dt6120: "desert-balance",
  dt6119: "hiking-in-colors",
  dt6118: "interactive-package",
  dt6067: "sea-land-attractions",
  dt5375: "eilat-arava-lookout-tour",
  dt5371: "eilat-daily-adventure",
};

const INFO_SLUGS = {
  p6577: "shahorat-canyon-loop-trail",
  p6574: "amram-pillars-trail",
  p6572: "nahal-gesheron-to-mount-tzfahot-trail",
  p6570: "nahal-gesheron-loop-trail",
  p6566: "meishar-seifim-trail",
  p6564: "mount-shahmon-nahal-yael-trail",
  p6562: "mount-tzfahot-trail",
  p6558: "mount-amir-nahal-amir-trail",
  p6555: "red-canyon-trail",
  p6553: "gevei-atek-trail",
  p6454: "netafim-roded-oil-route",
  p6451: "nahal-shlomo-rahbaam-yehoshafat",
  p6450: "gevei-atek-pools",
  p6377: "caves-dive-site",
  p6376: "paradise-dive-site",
  p6285: "moses-rock-dive-site",
  p6148: "yatush-wreck-dive-site",
  p6147: "university-dive-site",
  p6144: "katzaa-deep-dive-site",
  p6143: "neptune-tables-dive-site",
  g8135: "event-production",
  g7954: "eilat-accommodation-guide",
  g7802: "rakefet-guest-house",
  g7548: "lodging-in-eilat-guide",
  g4460: "customer-recommendations",
  g4446: "about-us",
};

const LODGING_HASH = {
  "/sochnim/accommodation-in-eilat": "/lodging",
  "/sochnim/accommodation-in-eilat/couples-studio-room-": "/lodging#studio-rakefet",
  "/sochnim/accommodation-in-eilat/garden-suite": "/lodging#garden-suite",
  "/sochnim/accommodation-in-eilat/agas": "/lodging#agas",
  "/sochnim/accommodation-in-eilat/sea-view-family-suite": "/lodging#family-rakefet",
  "/sochnim/couples-studio-rakefet": "/lodging#studio-rakefet",
  "/sochnim/garden-suite": "/lodging#garden-suite",
  "/sochnim/agas-suite-eilat": "/lodging#agas",
  "/sochnim/sea-view-family-suite": "/lodging#family-rakefet",
};

const RETIRED = {
  "/sochnim/dt/6346": "/sochnim/desert-trips",
  "/sochnim/dt/6345": "/sochnim/desert-trips",
  "/sochnim/dt/6616": "/sochnim/marine-activity",
  "/sochnim/dt/6613": "/sochnim/marine-activity",
  "/sochnim/dt/6146": "/sochnim/marine-activity",
  "/sochnim/dt/6141": "/sochnim/marine-activity",
  "/sochnim/dt/6352": "/eilat-attractions/marine-activity",
  "/sochnim/speedboat-cruise-eilat": "/eilat-attractions/marine-activity",
  "/sochnim/dt/4991": "/eilat-attractions",
  "/sochnim/underwater-observatory-eilat": "/eilat-attractions",
  "/sochnim/dt/7892": "/lodging",
  "/sochnim/dt/6641": "/lodging",
  "/sochnim/dt/6639": "/lodging",
  "/sochnim/dt/6638": "/lodging",
  "/sochnim/dt/6637": "/lodging",
  "/sochnim/dt/6614": "/lodging",
  "/sochnim/dt/6546": "/lodging",
  "/sochnim/dt/6545": "/lodging",
  "/sochnim/more/78": "/eilat-attractions",
  "/sochnim/more/79": "/eilat-attractions",
  "/sochnim/more/80": "/eilat-attractions",
  "/sochnim/more/81": "/eilat-attractions",
  "/sochnim/more/82": "/eilat-attractions",
  "/sochnim/more/83": "/eilat-attractions",
  "/sochnim/more/95": "/eilat-attractions",
  "/sochnim/field-operations": "/eilat-attractions",
  "/sochnim/field-equipment-transfers": "/eilat-attractions",
  "/sochnim/group-field-operations": "/eilat-attractions",
  "/sochnim/desert-cold-refreshments": "/eilat-attractions",
  "/sochnim/eilat-glamping-site": "/eilat-attractions",
  "/sochnim/eilat-camping-site": "/eilat-attractions",
  "/sochnim/camping-gear-rental": "/eilat-attractions",
  "/sochnim/rentals": "/eilat-attractions",
  "/sochnim/schools": "/eilat-attractions",
  "/sochnim/workshops/WorkshopsBoutique": "/sochnim/workshops",
  "/sochnim/workshops/workshops-boutique": "/sochnim/workshops",
  "/sochnim/workshops/workshopfree-diving": "/sochnim/workshops",
  "/sochnim/workshops/freediving": "/sochnim/workshops",
  "/sochnim/dt/6315": "/eilat-attractions",
  "/sochnim/dt/6316": "/eilat-attractions",
  "/sochnim/dt/6317": "/eilat-attractions",
  "/sochnim/dt/6320": "/eilat-attractions",
  "/sochnim/dt/6321": "/eilat-attractions",
  "/sochnim/dt/6322": "/eilat-attractions",
  "/sochnim/dt/6323": "/eilat-attractions",
  "/sochnim/dt/6324": "/eilat-attractions",
  "/sochnim/dt/6325": "/eilat-attractions",
  "/sochnim/dt/6326": "/eilat-attractions",
  "/sochnim/dt/6328": "/eilat-attractions",
  "/sochnim/dt/6329": "/eilat-attractions",
  "/sochnim/dt/6330": "/eilat-attractions",
  "/sochnim/dt/6331": "/eilat-attractions",
  "/sochnim/dt/6332": "/eilat-attractions",
  "/sochnim/dt/6334": "/eilat-attractions",
  "/sochnim/dt/6368": "/eilat-attractions",
  "/sochnim/dt/6388": "/eilat-attractions",
  "/sochnim/camping-compound-setup": "/eilat-attractions",
  "/sochnim/eilat-glamping-compound": "/eilat-attractions",
  "/sochnim/camping-gear-package": "/eilat-attractions",
  "/sochnim/tent-4-people": "/eilat-attractions",
  "/sochnim/tent-10-people": "/eilat-attractions",
  "/sochnim/shade-shelter-rental": "/eilat-attractions",
  "/sochnim/field-mattress-rental": "/eilat-attractions",
  "/sochnim/field-lighting-rental": "/eilat-attractions",
  "/sochnim/field-mat-rental": "/eilat-attractions",
  "/sochnim/cooking-utensils-rental": "/eilat-attractions",
  "/sochnim/poike-pot-rental": "/eilat-attractions",
  "/sochnim/field-bbq": "/eilat-attractions",
  "/sochnim/night-camp-gear-transfer": "/eilat-attractions",
  "/sochnim/camp-to-camp-gear-transfer": "/eilat-attractions",
  "/sochnim/large-group-field-operations": "/eilat-attractions",
  "/sochnim/desert-field-setup": "/eilat-attractions",
  "/sochnim/bike-field-operations": "/eilat-attractions",
  "/sochnim/thermocan-rental": "/eilat-attractions",
};

const products = { ...catalog.products, ...merged.products };
const categories = {
  ...catalog.categories,
  ...Object.fromEntries((merged.newCats ?? []).map(c => [c.path, c])),
};

function rel(path) {
  return path === "/sochnim" ? "" : path.replace(/^\/sochnim/, "");
}

function lastSeg(path) {
  return path.split("/").filter(Boolean).pop();
}

function cleanProductSlug(id, path) {
  if (PRODUCT_SLUGS[id]) return PRODUCT_SLUGS[id];
  const last = lastSeg(path);
  if (SLUG_RE.test(last) && !/lawyer|law360|kisus1/.test(last)) return last;
  throw new Error(`no clean slug for ${id} ${path}`);
}

const cleanSlugs = { ...CATEGORY_SLUGS };
const reserved = new Set([
  "package",
  "info",
  "for-agents",
  "consumer-prices",
  "accommodation-in-eilat",
  ...Object.values(CATEGORY_SLUGS).map(lastSeg),
  ...Object.keys(categories).map(p => lastSeg(CATEGORY_SLUGS[p] ?? p)),
]);

const used = new Set(reserved);
for (const [id, product] of Object.entries(products)) {
  const current = pricelist[product.path] ?? product.path;
  const slug = cleanProductSlug(id, current);
  if (!SLUG_RE.test(slug)) throw new Error(`bad slug ${slug} for ${id}`);
  if (used.has(slug)) throw new Error(`duplicate slug ${slug} for ${id}`);
  used.add(slug);
  const next = `/sochnim/${slug}`;
  cleanSlugs[product.path] = next;
  cleanSlugs[current] = next;
}

for (const [from, to] of Object.entries(pricelist)) {
  cleanSlugs[from] = cleanSlugs[to] ?? cleanSlugs[from];
}

const usedInfo = new Set();
for (const info of Object.values(merged.info ?? {})) {
  const slug = INFO_SLUGS[info.id];
  if (!slug) throw new Error(`no clean slug for info ${info.id}`);
  if (!SLUG_RE.test(slug)) throw new Error(`bad info slug ${slug} for ${info.id}`);
  if (usedInfo.has(slug)) throw new Error(`duplicate info slug ${slug} for ${info.id}`);
  usedInfo.add(slug);
  cleanSlugs[info.path] = `/sochnim/info/${slug}`;
}

function remapCatalogPath(path) {
  if (LODGING_HASH[path]) return path;
  return cleanSlugs[path] ?? path;
}

function publicDest(catalogPath) {
  if (LODGING_HASH[catalogPath]) return LODGING_HASH[catalogPath];
  if (RETIRED[catalogPath]) {
    const dest = RETIRED[catalogPath];
    if (dest === "/lodging" || dest === PUBLIC || dest.startsWith(`${PUBLIC}/`)) return dest;
    return `${PUBLIC}${rel(dest)}`;
  }
  const next = remapCatalogPath(catalogPath);
  if (LODGING_HASH[next]) return LODGING_HASH[next];
  if (next === "/sochnim") return PUBLIC;
  return `${PUBLIC}${rel(next)}`;
}

function staffDest(catalogPath) {
  if (LODGING_HASH[catalogPath] || LODGING_HASH[remapCatalogPath(catalogPath)]) {
    return publicDest(catalogPath);
  }
  if (RETIRED[catalogPath]) {
    const dest = RETIRED[catalogPath];
    return dest;
  }
  return remapCatalogPath(catalogPath);
}

function ipadDest(catalogPath) {
  const dest = publicDest(catalogPath);
  if (dest.startsWith("/lodging") || dest === PUBLIC || dest.startsWith(`${PUBLIC}/`)) return dest;
  return dest.replace(PUBLIC, IPAD);
}

const oldCatalogPaths = new Set([
  "/sochnim",
  ...Object.keys(categories),
  ...Object.values(products).map(p => p.path),
  ...Object.values(products).map(p => pricelist[p.path]).filter(Boolean),
  ...Object.keys(pricelist),
  ...Object.keys(CATEGORY_SLUGS),
  ...Object.keys(RETIRED),
  ...Object.keys(LODGING_HASH),
  "/sochnim/more/for-agents",
  "/sochnim/more/consumer-prices",
  "/sochnim/desert-and-sea-packages/holyday-offers",
  "/sochnim/desert-and-sea-packages/packages",
  "/sochnim/beach-events-and-parties/kisuski/kisusmeal",
]);

for (const info of Object.values(merged.info ?? {})) oldCatalogPaths.add(info.path);

const EMPTY = {
  "/sochnim/desert-and-sea-packages/holyday-offers": "/sochnim/desert-and-sea-packages",
  "/sochnim/desert-and-sea-packages/packages": "/sochnim/desert-and-sea-packages",
  "/sochnim/beach-events-and-parties/kisuski/kisusmeal": "/sochnim/beach-events-and-parties/kisuski",
  "/sochnim/beach-events-and-parties/kisuski/meals": "/sochnim/beach-events-and-parties/kisuski",
};

function finalCatalogPath(path) {
  if (EMPTY[path]) return EMPTY[path];
  if (RETIRED[path]) return RETIRED[path];
  return remapCatalogPath(path);
}

const redirects = [];
const seen = new Set();
function add(source, destination) {
  if (!source || source === destination) return;
  const key = `${source} -> ${destination}`;
  if (seen.has(source)) return;
  seen.add(source);
  redirects.push({ source, destination, statusCode: 301 });
}

for (const path of oldCatalogPaths) {
  const catalogDest = finalCatalogPath(path);
  const pub = catalogDest === "/lodging" || String(publicDest(path)).startsWith("/lodging")
    ? publicDest(path)
    : publicDest(catalogDest === path ? path : catalogDest.startsWith("/lodging") ? catalogDest : catalogDest);
  const staff = staffDest(path);
  const ipad = ipadDest(path);
  const r = rel(path);

  add(`/sochnim${r}`, staff.startsWith("/lodging") ? staff : staff);
  add(`${OLD_PUBLIC}${r}`, publicDest(path.startsWith("/sochnim") ? (EMPTY[path] ? EMPTY[path] : path) : path));
  add(`${PUBLIC}${r}`, publicDest(EMPTY[path] ? EMPTY[path] : path));
  if (r) add(`${IPAD}${r}`, ipadDest(EMPTY[path] ? EMPTY[path] : path));

  // Also cover already-remapped relative paths on the old public base.
  const nextRel = rel(remapCatalogPath(path));
  if (nextRel !== r) {
    add(`${OLD_PUBLIC}${nextRel}`, publicDest(path));
    add(`${IPAD}${nextRel}`, ipadDest(path));
  }
}

add(OLD_PUBLIC, PUBLIC);
add(`${OLD_PUBLIC}/`, PUBLIC);

for (const row of deeptours) {
  let dest = row.destination;
  if (dest === "/sochnim") dest = PUBLIC;
  else if (dest.startsWith("/sochnim")) dest = publicDest(finalCatalogPath(dest) === dest ? dest : dest);
  add(row.source, dest);
}

// Catch-alls last: remaining old public URLs whose relative path is already canonical.
redirects.push({ source: `${OLD_PUBLIC}/:path*`, destination: `${PUBLIC}/:path*`, statusCode: 301 });

writeFileSync(join(dataDir, "clean-slugs.json"), JSON.stringify(cleanSlugs, null, 1) + "\n");
writeFileSync(join(dataDir, "phase3-redirects.json"), JSON.stringify(redirects, null, 1) + "\n");

const productCount = Object.keys(products).length;
console.log(JSON.stringify({
  products: productCount,
  cleanSlugs: Object.keys(cleanSlugs).length,
  redirects: redirects.length,
  lodging: Object.keys(LODGING_HASH).length,
}, null, 2));

/**
 * Builds data/readable-slugs.json from the live Deep Siam catalog.
 * Old PricelistItem / asdfgh paths stay in catalog.json so a recrawl keeps the 301 keys.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = join(root, "src/app/(content)/deepsiam/data");

const catalog = JSON.parse(readFileSync(join(dataDir, "catalog.json"), "utf8"));
const edits = JSON.parse(readFileSync(join(dataDir, "catalog-edits.json"), "utf8"));
const seo = JSON.parse(readFileSync(join(dataDir, "seo-overrides.json"), "utf8"));

const HEBREW = {
  א: "a", ב: "b", ג: "g", ד: "d", ה: "h", ו: "v", ז: "z", ח: "h", ט: "t",
  י: "y", כ: "k", ך: "k", ל: "l", מ: "m", ם: "m", נ: "n", ן: "n", ס: "s",
  ע: "a", פ: "p", ף: "p", צ: "ts", ץ: "ts", ק: "k", ר: "r", ש: "sh", ת: "t",
};

const originalPaths = Object.fromEntries(Object.values(catalog.products).map(product => [product.id, product.path]));
const products = { ...catalog.products };
for (const move of edits.moveProducts) {
  const product = products[move.id];
  if (!product) continue;
  product.categories = [move.to];
  if (move.path) product.path = move.path;
}
for (const id of edits.removeProducts) delete products[id];
for (const path of edits.removeCategories) {
  const category = catalog.categories[path];
  if (!category) continue;
  for (const id of category.products) {
    const product = products[id];
    if (product && (product.categories ?? []).every(item => item === path)) delete products[id];
  }
}
const LODGING_CANONICAL_PATHS = {
  "10ca02d1": "/deepsiam/promotions/jacobeilat/divers-lodging-gold",
  "493799e2": "/deepsiam/promotions/jacobeilat/divers-lodging-savings",
};
for (const [id, path] of Object.entries(LODGING_CANONICAL_PATHS)) {
  if (products[id]) products[id].path = path;
}

function transliterate(text) {
  let out = "";
  for (const char of text) out += HEBREW[char] ?? char;
  return out;
}

function slugify(text) {
  return transliterate(String(text ?? ""))
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-")
    .slice(0, 72)
    .replace(/-+$/g, "");
}

/** Prefer the Latin brand/model tokens already present in the product name. */
function readableSlug(text) {
  const latin = [...String(text ?? "").matchAll(/[A-Za-z][A-Za-z0-9+./-]*/g)].map(match => match[0]);
  const numbers = [...String(text ?? "").matchAll(/\d+(?:\.\d+)?/g)].map(match => match[0]);
  const latinSlug = slugify([...latin, ...numbers].join(" "));
  if (latinSlug.length >= 6 && /[a-z]/.test(latinSlug) && latinSlug.split("-").length >= 2) return latinSlug;
  return slugify(text);
}

function parentOf(path) {
  return path.slice(0, path.lastIndexOf("/"));
}

function leafOf(path) {
  return path.slice(path.lastIndexOf("/") + 1);
}

function needsRename(path) {
  return /(?:^|\/)PricelistItem\d+$/.test(path) || /(?:^|\/)asdfgh$/.test(path);
}

const live = Object.values(products);
const reserved = new Map();
for (const product of live) {
  const parent = parentOf(product.path);
  if (!reserved.has(parent)) reserved.set(parent, new Set());
  if (!needsRename(product.path)) reserved.get(parent).add(leafOf(product.path).toLowerCase());
}

const mapping = {};
const used = new Map();

function takeSlug(parent, base, id) {
  if (!used.has(parent)) used.set(parent, new Set(reserved.get(parent) ?? []));
  const taken = used.get(parent);
  let slug = base || `item-${id}`;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) slug = `item-${id}`;
  if (taken.has(slug) || slug === "asdfgh" || /^pricelistitem\d+$/.test(slug)) {
    slug = `${slug}-${id}`.replace(/-{2,}/g, "-");
  }
  let unique = slug;
  let n = 2;
  while (taken.has(unique)) {
    unique = `${slug}-${n}`;
    n += 1;
  }
  taken.add(unique);
  return unique;
}

const rename = live.filter(product => needsRename(product.path)).sort((a, b) => a.path.localeCompare(b.path));
for (const product of rename) {
  const parent = parentOf(product.path);
  const source = seo.products?.[product.id]?.h1 || product.name;
  const slug = takeSlug(parent, readableSlug(source), product.id);
  const destination = `${parent}/${slug}`;
  mapping[product.path] = destination;
  const original = originalPaths[product.id];
  if (original && original !== product.path && needsRename(original)) mapping[original] = destination;
}

const destinations = new Set(Object.values(mapping));
if (destinations.size !== live.filter(product => needsRename(product.path)).length) {
  throw new Error("readable slug destinations are not unique per live product");
}
for (const [from, to] of Object.entries(mapping)) {
  if (from === to) throw new Error(`slug did not change: ${from}`);
  if (/PricelistItem\d+|\/asdfgh$/.test(to)) throw new Error(`destination still opaque: ${to}`);
}

writeFileSync(join(dataDir, "readable-slugs.json"), `${JSON.stringify(mapping, null, 1)}\n`);

const liveRenames = live.filter(product => needsRename(product.path));
const bySection = {};
for (const product of liveRenames) {
  const section = product.path.split("/").slice(0, 3).join("/");
  bySection[section] = (bySection[section] ?? 0) + 1;
}
console.log(JSON.stringify({
  liveRenames: liveRenames.length,
  redirectKeys: Object.keys(mapping).length,
  bySection,
  asdfgh: mapping["/deepsiam/scuba-diving/equipment-for-rent/asdfgh"],
  lodging: mapping["/deepsiam/promotions/jacobeilat/PricelistItem19244169342839"],
  tech: mapping["/deepsiam/diving-school/technical/PricelistItem1484148332226"],
}, null, 2));

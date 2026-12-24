import type { Product } from "@/app/(content)/deepsiam/catalog";

type BrandRule = { name: string; pattern: RegExp };

/** Canonical manufacturer spellings. Longer / more specific aliases first. */
const BRANDS: BrandRule[] = [
  { name: "Dive Rite", pattern: /\b(?:dive[\s-]?rite|diverite)\b/i },
  { name: "Scubapro", pattern: /\b(?:scuba[\s-]?pro|scubapro)\b/i },
  { name: "Scuba Force", pattern: /\b(?:scuba[\s-]?force|scubaforce)\b/i },
  { name: "Aqua Lung", pattern: /\b(?:aqua[\s-]?lung|aqualung)\b/i },
  { name: "Fourth Element", pattern: /\bfourth[\s-]?element\b/i },
  { name: "Shearwater", pattern: /\bshearwater\b/i },
  { name: "Atomic", pattern: /\batomic\b/i },
  { name: "Hollis", pattern: /\bhollis\b/i },
  { name: "Oceanic", pattern: /\boceanic\b/i },
  { name: "Apeks", pattern: /\bapeks\b/i },
  { name: "Mares", pattern: /\bmares\b/i },
  { name: "Cressi", pattern: /\bcressi\b/i },
  { name: "Suunto", pattern: /\bsuunto\b/i },
  { name: "Garmin", pattern: /\bgarmin\b/i },
  { name: "Zeagle", pattern: /\bzeagle\b/i },
  { name: "Halcyon", pattern: /\bhalcyon\b/i },
  { name: "xDeep", pattern: /\bxdeep\b/i },
  { name: "Tecline", pattern: /\btecline\b/i },
  { name: "OMS", pattern: /\boms\b/i },
  { name: "TUSA", pattern: /\btusa\b/i },
  { name: "Beuchat", pattern: /\bbeuchat\b/i },
  { name: "Seacraft", pattern: /\bseacraft\b/i },
  { name: "Waterproof", pattern: /\bwaterproof\b/i },
  { name: "Bare", pattern: /\bbare\b/i },
  { name: "Henderson", pattern: /\bhenderson\b/i },
  { name: "Lavacore", pattern: /\blavacore\b/i },
  { name: "Sharkskin", pattern: /\bsharkskin\b/i },
];

const PATH_BRANDS: Record<string, string> = {
  diverite: "Dive Rite",
  scubapro: "Scubapro",
  scubaforce: "Scuba Force",
  aqualung: "Aqua Lung",
  hollis: "Hollis",
  atomic: "Atomic",
  apeks: "Apeks",
  oceanic: "Oceanic",
};

const CLUB_NAME = /deep\s*siam|דיפ[\s-]?סיאם|דיפסיאם/i;

function haystack(product: Product): string {
  return [product.seo?.h1, product.name, product.path.replace(/^\/deepsiam/, "")].filter(Boolean).join(" ");
}

function brandFromPath(path: string): string | null {
  for (const segment of path.split("/")) {
    const key = segment.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (PATH_BRANDS[key]) return PATH_BRANDS[key];
  }
  return null;
}

function isClubOffering(product: Product): boolean {
  const path = product.path;
  if (path.startsWith("/deepsiam/diving-school") || path.startsWith("/deepsiam/scuba-diving") || path.startsWith("/deepsiam/insurance")) {
    return true;
  }
  return CLUB_NAME.test(`${product.seo?.h1 ?? ""} ${product.name}`);
}

/** Verified brand for JSON-LD, or null when the manufacturer cannot be confirmed from the product's own data. */
export function productBrandName(product: Product): string | null {
  const text = haystack(product);
  for (const brand of BRANDS) {
    if (brand.pattern.test(text)) return brand.name;
  }
  const fromPath = brandFromPath(product.path) ?? brandFromPath((product.categories ?? []).join("/"));
  if (fromPath) return fromPath;
  if (isClubOffering(product)) return "Deep Siam";
  return null;
}

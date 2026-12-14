import { deepsiamCanonical, SITE_ORIGIN } from "@/lib/agentsSeo";
import type { JsonLd } from "@/lib/seoJsonLd";
import { PRIVATE_LODGING_IDS, getCategory, getProductByPath, isIndexableDeepSiamPath, productsOf, type Category, type Product } from "./catalog";
import { centralParkByPath } from "./centralPark";

const BUSINESS = {
  "@type": "LodgingBusiness",
  name: "Deep Siam – לינה באילת",
  telephone: "+972-54-244-4505",
  address: {
    "@type": "PostalAddress",
    streetAddress: "חוף אלמוג, סמטת טורקיז 2",
    addressLocality: "אילת",
    addressCountry: "IL",
  },
};

function abs(src: string): string {
  return src.startsWith("http") ? src : `${SITE_ORIGIN}${src.startsWith("/") ? src : `/${src}`}`;
}

/** Occupancy only when the page text already states it. */
function guests(p: Product): number | null {
  const text = [p.short, p.seo?.metaDescription ?? "", ...p.content.map(b => b.text)].join("\n");
  const m = text.match(/עד\s*(\d+)/) || text.match(/מקסימום\s*(\d+)/);
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isFinite(n) && n > 0 && n < 30 ? n : null;
}

function unitType(p: Product): "Suite" | "Room" {
  return p.path.includes("/lina-pratit/") ? "Suite" : "Room";
}

function place(p: Product, nestBusiness: boolean): Record<string, unknown> {
  const node: Record<string, unknown> = {
    "@type": unitType(p),
    name: p.seo?.h1 || p.name,
    url: deepsiamCanonical(p.path),
    description: p.seo?.metaDescription || p.short,
  };
  const n = guests(p);
  if (n) node.occupancy = { "@type": "QuantitativeValue", maxValue: n, unitText: "אורחים" };
  const img = p.images[0] || p.thumb;
  if (img) node.image = abs(img);
  if (nestBusiness) node.containedInPlace = BUSINESS;
  return node;
}

function unitsOf(c: Category): Product[] {
  const direct = productsOf(c).filter(p => isIndexableDeepSiamPath(p.path) && !PRIVATE_LODGING_IDS.has(p.id));
  const nested = (c.subs ?? []).flatMap(s => {
    const child = getCategory(s.path);
    return child ? unitsOf(child) : [];
  });
  return [...direct, ...nested];
}

/** Suite (private units) or Room (diver lodging) inside LodgingBusiness. Offer only for a live Central Park nightly price. */
export function lodgingJsonLd(path: string, prices: Record<string, number> = {}): JsonLd | null {
  if (!path.startsWith("/deepsiam/promotions") || !isIndexableDeepSiamPath(path)) return null;
  const product = getProductByPath(path);
  if (product) {
    if (PRIVATE_LODGING_IDS.has(product.id)) return null;
    const node = place(product, true);
    const unit = centralParkByPath(product.path);
    const shekels = unit ? prices[unit.id] : undefined;
    if (shekels != null) {
      node.offers = {
        "@type": "Offer",
        price: shekels,
        priceCurrency: "ILS",
        url: deepsiamCanonical(product.path),
      };
    }
    return { "@context": "https://schema.org", ...node };
  }
  const category = getCategory(path);
  if (!category || category.missing) return null;
  const units = unitsOf(category);
  return {
    "@context": "https://schema.org",
    ...BUSINESS,
    url: deepsiamCanonical(path),
    description: category.seo?.metaDescription,
    containsPlace: units.map(p => place(p, false)),
  };
}

import { deepsiamCanonical, SITE_ORIGIN } from "@/lib/agentsSeo";
import type { JsonLd } from "@/lib/seoJsonLd";
import { PRIVATE_LODGING_IDS, getCategory, getProductByPath, isIndexableDeepSiamPath, productsOf, type Block, type Category, type Product } from "./catalog";
import { centralParkByPath } from "./centralPark";
import {
  AGAS_ADDRESS,
  CENTRAL_PARK_POSTAL,
  DIVER_GOLD,
  DIVER_SAVINGS,
  RAKEFET_ADDRESS,
  postalAddress,
} from "@/lib/lodgingFacts";

const BUSINESS = {
  "@type": "LodgingBusiness",
  name: "Deep Siam – לינה באילת",
  telephone: "+972-54-244-4505",
};

function lodgingBusiness(address?: ReturnType<typeof postalAddress>) {
  return address ? { ...BUSINESS, address } : { ...BUSINESS };
}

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

function unitAddress(p: Product) {
  if (centralParkByPath(p.path)) return postalAddress(CENTRAL_PARK_POSTAL.streetAddress, CENTRAL_PARK_POSTAL.postalCode);
  if (p.id === "3009") return postalAddress(AGAS_ADDRESS.streetAddress);
  if (p.path.includes("/lina-pratit/")) return postalAddress(RAKEFET_ADDRESS.streetAddress);
  if (p.id === "10ca02d1" || p.id === "493799e2") return postalAddress(RAKEFET_ADDRESS.streetAddress);
  return postalAddress(RAKEFET_ADDRESS.streetAddress);
}

function place(p: Product, nestBusiness: boolean): Record<string, unknown> {
  const node: Record<string, unknown> = {
    "@type": unitType(p),
    name: p.seo?.h1 || p.name,
    url: deepsiamCanonical(p.path),
    description: p.seo?.metaDescription || p.short,
    address: unitAddress(p),
  };
  const n = guests(p);
  if (n) node.occupancy = { "@type": "QuantitativeValue", maxValue: n, unitText: "אורחים" };
  const img = p.images[0] || p.thumb;
  if (img) node.image = abs(img);
  if (nestBusiness) node.containedInPlace = lodgingBusiness(unitAddress(p));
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

/** Visible Q&A only: a "שאלות נפוצות" heading followed by h3/p pairs. */
export function lodgingFaqs(blocks: Block[] | undefined): { q: string; a: string }[] {
  if (!blocks?.length) return [];
  const start = blocks.findIndex(block => block.t === "h" && block.text.trim() === "שאלות נפוצות");
  if (start < 0) return [];
  const faqs: { q: string; a: string }[] = [];
  for (let i = start + 1; i < blocks.length; i++) {
    const block = blocks[i];
    if (block.t === "h") break;
    if (block.t !== "h3") continue;
    const answer = blocks[i + 1];
    if (!answer || answer.t !== "p" || !block.text.trim() || !answer.text.trim()) continue;
    faqs.push({ q: block.text.trim(), a: answer.text.trim() });
  }
  return faqs;
}

function faqNode(faqs: { q: string; a: string }[]): Record<string, unknown> | null {
  if (!faqs.length) return null;
  return {
    "@type": "FAQPage",
    mainEntity: faqs.map(faq => ({
      "@type": "Question",
      name: faq.q,
      acceptedAnswer: { "@type": "Answer", text: faq.a },
    })),
  };
}

function breadcrumbs(path: string, name: string): Record<string, unknown> {
  return {
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "לינה באילת", item: `${SITE_ORIGIN}/lodging` },
      { "@type": "ListItem", position: 2, name, item: deepsiamCanonical(path) },
    ],
  };
}

/** Suite (private units) or Room (diver lodging) inside LodgingBusiness. Offer only for a live Central Park nightly price or a published diver price. */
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
    } else if (product.id === "10ca02d1" || product.id === "493799e2") {
      node.offers = {
        "@type": "Offer",
        price: product.id === "10ca02d1" ? DIVER_GOLD.list : DIVER_SAVINGS.list,
        priceCurrency: "ILS",
        url: deepsiamCanonical(product.path),
      };
    }
    const faq = faqNode(lodgingFaqs(product.content));
    return {
      "@context": "https://schema.org",
      "@graph": faq ? [node, breadcrumbs(product.path, product.seo?.h1 || product.name), faq] : [node, breadcrumbs(product.path, product.seo?.h1 || product.name)],
    };
  }
  const category = getCategory(path);
  if (!category || category.missing) return null;
  const units = unitsOf(category);
  const faq = faqNode(lodgingFaqs(category.intro));
  const graph: Record<string, unknown>[] = [
    {
      ...lodgingBusiness(path.includes("jacobeilat") ? postalAddress(RAKEFET_ADDRESS.streetAddress) : undefined),
      url: deepsiamCanonical(path),
      description: category.seo?.metaDescription,
      containsPlace: units.map(p => place(p, false)),
    },
    breadcrumbs(path, category.seo?.h1 || category.title || "לינה באילת"),
  ];
  if (faq) graph.push(faq);
  return {
    "@context": "https://schema.org",
    "@graph": graph,
  };
}

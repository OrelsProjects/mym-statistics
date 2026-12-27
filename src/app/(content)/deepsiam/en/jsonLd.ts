import { SITE_ORIGIN, deepsiamCanonical } from "@/lib/agentsSeo";
import type { JsonLd } from "@/lib/seoJsonLd";
import {
  ROOT,
  crumbs,
  getCategory,
  getProductByPath,
  isDivingIndexPath,
  isIndexableDeepSiamPath,
  listedProductsOf,
  priceValue,
  type Category,
  type Product,
} from "../catalog";
import { enPathFromHe } from "@/lib/deepsiamEnPaths";
import { enCopy, enName } from "./copy";
import { enFaqs } from "./faqs";

const CLUB_ID = `${SITE_ORIGIN}/en/deepsiam#club`;
const abs = (src: string) => (src.startsWith("http") ? src : `${SITE_ORIGIN}${src.startsWith("/") ? src : `/${src}`}`);
const enUrl = (hePath: string) => deepsiamCanonical(enPathFromHe(hePath) ?? `/en${hePath}`);

const CLUB = {
  "@type": ["SportsActivityLocation", "LocalBusiness"],
  additionalType: "https://schema.org/DiveShop",
  "@id": CLUB_ID,
  name: "Deep Siam Dive Club",
  alternateName: "Deep Siam",
  url: enUrl(ROOT),
  telephone: "+972-54-244-4505",
  logo: `${SITE_ORIGIN}/images/logo-deepsiam.svg`,
  address: {
    "@type": "PostalAddress",
    streetAddress: "Coral Beach, Turquoise Alley 2",
    addressLocality: "Eilat",
    addressCountry: "IL",
  },
  areaServed: "Eilat, Red Sea, Israel",
  sameAs: ["https://deepsiam.co.il"],
};

function breadcrumb(path: string, leafName?: string) {
  const trail = crumbs(path).map(c => ({
    name: c.path === ROOT ? "Deep Siam Dive Club" : enName(c.path, c.title),
    item: enUrl(c.path),
  }));
  if (leafName) trail.push({ name: leafName, item: enUrl(path) });
  return {
    "@type": "BreadcrumbList",
    itemListElement: trail.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: c.item })),
  };
}

function faqNode(path: string) {
  const faqs = enFaqs(path);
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

function offerOf(product: Product, url: string) {
  const price = priceValue(product.price);
  if (!price || price <= 1) return undefined;
  return {
    "@type": "Offer",
    price,
    priceCurrency: "ILS",
    url,
    seller: { "@id": CLUB_ID },
    availability: "https://schema.org/InStock",
  };
}

function productType(path: string): string {
  if (path.startsWith("/deepsiam/diving-school")) return "Course";
  if (path.includes("/equipment-for-rent")) return "Service";
  return "Product";
}

function productNode(product: Product): Record<string, unknown> {
  const copy = enCopy(product.path);
  const name = copy?.h1 || copy?.name || product.name;
  const url = enUrl(product.path);
  const type = productType(product.path);
  const node: Record<string, unknown> = {
    "@type": type,
    name,
    url,
    description: copy?.metaDescription || copy?.short || undefined,
    provider: { "@id": CLUB_ID },
  };
  if (type !== "Course") {
    node.brand = { "@type": "Brand", name: "Deep Siam" };
    if (product.sku) node.sku = product.sku;
  }
  const offers = offerOf(product, url);
  if (offers) node.offers = offers;
  const images = [product.thumb, ...product.images].filter((x): x is string => !!x).slice(0, 3).map(abs);
  if (images.length) node.image = Array.from(new Set(images));
  return node;
}

function categoryItems(c: Category) {
  const subs = (c.subs ?? [])
    .filter(s => isDivingIndexPath(s.path) || isIndexableDeepSiamPath(s.path))
    .map(s => ({ name: enName(s.path, s.title), url: enUrl(s.path) }));
  const products = listedProductsOf(c)
    .filter(p => isDivingIndexPath(p.path) || isIndexableDeepSiamPath(p.path))
    .map(p => ({ name: enCopy(p.path)?.h1 || enName(p.path, p.name), url: enUrl(p.path) }));
  return [...subs, ...products];
}

export function englishDivingJsonLd(hePath: string): JsonLd | null {
  const faqs = faqNode(hePath);
  if (hePath === ROOT) {
    const graph: JsonLd[] = [CLUB];
    if (faqs) graph.push(faqs);
    return { "@context": "https://schema.org", "@graph": graph };
  }
  if (!(isDivingIndexPath(hePath) || isIndexableDeepSiamPath(hePath))) return null;
  const product = getProductByPath(hePath);
  if (product) {
    const name = enCopy(hePath)?.h1 || product.name;
    const graph: JsonLd[] = [breadcrumb(hePath, name), productNode(product), CLUB];
    if (faqs) graph.push(faqs);
    return { "@context": "https://schema.org", "@graph": graph };
  }
  const category = getCategory(hePath);
  if (!category || category.missing) return null;
  const copy = enCopy(hePath);
  const name = copy?.h1 || category.seo?.h1 || category.title || hePath;
  const items = categoryItems(category);
  const page: Record<string, unknown> = {
    "@type": "CollectionPage",
    name,
    url: enUrl(hePath),
    description: copy?.metaDescription,
    about: { "@id": CLUB_ID },
    inLanguage: "en",
  };
  if (items.length) {
    page.mainEntity = {
      "@type": "ItemList",
      itemListElement: items.map((item, i) => ({ "@type": "ListItem", position: i + 1, name: item.name, url: item.url })),
    };
  }
  const graph: JsonLd[] = [breadcrumb(hePath, name), page, CLUB];
  if (faqs) graph.push(faqs);
  return { "@context": "https://schema.org", "@graph": graph };
}

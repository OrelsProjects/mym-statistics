import { SITE_ORIGIN, deepsiamCanonical } from "@/lib/agentsSeo";
import type { JsonLd } from "@/lib/seoJsonLd";
import { ROOT, crumbs, getCategory, getProductByPath, isDivingIndexPath, isIndexableDeepSiamPath, listedProductsOf, priceValue, titleOf, type Category, type Product } from "./catalog";
import { productBrandName } from "@/lib/productBrand";

const CLUB_ID = `${SITE_ORIGIN}/deepsiam#club`;

const abs = (src: string) => (src.startsWith("http") ? src : `${SITE_ORIGIN}${src.startsWith("/") ? src : `/${src}`}`);

/** The dive club behind the public diving pages. Address and phone as on the site's other structured data. */
const CLUB = {
  "@type": "SportsActivityLocation",
  "@id": CLUB_ID,
  name: "מועדון צלילה דיפ סיאם",
  alternateName: "Deep Siam",
  url: deepsiamCanonical(ROOT),
  telephone: "+972-54-244-4505",
  logo: `${SITE_ORIGIN}/images/logo-deepsiam.svg`,
  address: {
    "@type": "PostalAddress",
    streetAddress: "חוף אלמוג, סמטת טורקיז 2",
    addressLocality: "אילת",
    addressCountry: "IL",
  },
  sameAs: ["https://deepsiam.co.il"],
};

function breadcrumb(path: string, leafName?: string) {
  const trail = crumbs(path).map(c => ({ name: c.path === ROOT ? "מועדון צלילה דיפ סיאם" : c.title, item: deepsiamCanonical(c.path) }));
  if (leafName) trail.push({ name: leafName, item: deepsiamCanonical(path) });
  return {
    "@type": "BreadcrumbList",
    itemListElement: trail.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: c.item })),
  };
}

function categoryItems(c: Category) {
  const subs = (c.subs ?? []).filter(s => isDivingIndexPath(s.path)).map(s => ({ name: s.title, url: deepsiamCanonical(s.path) }));
  const products = listedProductsOf(c).filter(p => isDivingIndexPath(p.path)).map(p => ({ name: p.seo?.h1 || p.name, url: deepsiamCanonical(p.path) }));
  return [...subs, ...products];
}

/**
 * Structured data for the public diving pages opened to Google: the club on the Deep Siam home,
 * BreadcrumbList + CollectionPage/ItemList on a diving category, BreadcrumbList + Product on a product.
 * Offer uses the regular public price shown on the page (never agent prices). Insurance keeps its earlier setup.
 */
export function divingJsonLd(path: string): JsonLd | null {
  if (!isDivingIndexPath(path)) return null;
  if (path === ROOT) {
    return { "@context": "https://schema.org", "@graph": [CLUB] };
  }
  const product = getProductByPath(path);
  if (product) {
    const name = product.seo?.h1 || product.name;
    const node: Record<string, unknown> = {
      "@type": "Product",
      name,
      url: deepsiamCanonical(path),
      description: product.seo?.metaDescription || product.short || undefined,
    };
    const brand = productBrandName(product);
    if (brand) node.brand = { "@type": "Brand", name: brand };
    if (product.sku) node.sku = product.sku;
    const images = [product.thumb, ...product.images].filter((x): x is string => !!x).slice(0, 3).map(abs);
    if (images.length) node.image = Array.from(new Set(images));
    const price = priceValue(product.price);
    // Club offers priced at ₪1 are placeholders on the source site, not a real price.
    if (price && price > 1) {
      node.offers = {
        "@type": "Offer",
        price,
        priceCurrency: "ILS",
        url: deepsiamCanonical(path),
        seller: { "@id": CLUB_ID },
      };
    }
    return { "@context": "https://schema.org", "@graph": [breadcrumb(path, name), node, CLUB] };
  }
  const category = getCategory(path);
  if (!category || category.missing) return null;
  const name = category.seo?.h1 || titleOf(path);
  const items = categoryItems(category);
  const page: Record<string, unknown> = {
    "@type": "CollectionPage",
    name,
    url: deepsiamCanonical(path),
    description: category.seo?.metaDescription,
    about: { "@id": CLUB_ID },
  };
  if (items.length) {
    page.mainEntity = {
      "@type": "ItemList",
      itemListElement: items.map((item, i) => ({ "@type": "ListItem", position: i + 1, name: item.name, url: item.url })),
    };
  }
  return { "@context": "https://schema.org", "@graph": [breadcrumb(path, name), page, CLUB] };
}

function insuranceProductNode(product: Product): Record<string, unknown> {
  const name = product.seo?.h1 || product.name;
  const node: Record<string, unknown> = {
    "@type": "Product",
    name,
    url: deepsiamCanonical(product.path),
    description: product.seo?.metaDescription || product.short || undefined,
    brand: { "@type": "Brand", name: "Deep Siam" },
  };
  if (product.sku) node.sku = product.sku;
  const images = [product.thumb, ...product.images].filter((x): x is string => !!x).slice(0, 3).map(abs);
  if (images.length) node.image = Array.from(new Set(images));
  const price = priceValue(product.price);
  if (price && price > 1) {
    node.offers = {
      "@type": "Offer",
      price,
      priceCurrency: "ILS",
      url: deepsiamCanonical(product.path),
      seller: { "@id": CLUB_ID },
    };
  }
  return node;
}

/** Product/Offer JSON-LD for the public diving-insurance pages. Buy links stay on the page, not in this graph. */
export function insuranceJsonLd(path: string): JsonLd | null {
  if (!(path === "/deepsiam/insurance" || path.startsWith("/deepsiam/insurance/"))) return null;
  if (!isIndexableDeepSiamPath(path)) return null;
  const product = getProductByPath(path);
  if (product) {
    const name = product.seo?.h1 || product.name;
    return { "@context": "https://schema.org", "@graph": [breadcrumb(path, name), insuranceProductNode(product), CLUB] };
  }
  const category = getCategory(path);
  if (!category || category.missing) return null;
  const name = category.seo?.h1 || titleOf(path);
  const items = listedProductsOf(category);
  const page: Record<string, unknown> = {
    "@type": "CollectionPage",
    name,
    url: deepsiamCanonical(path),
    description: category.seo?.metaDescription,
    about: { "@id": CLUB_ID },
  };
  if (items.length) {
    page.mainEntity = {
      "@type": "ItemList",
      itemListElement: items.map((item, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: item.seo?.h1 || item.name,
        url: deepsiamCanonical(item.path),
        item: insuranceProductNode(item),
      })),
    };
  }
  return { "@context": "https://schema.org", "@graph": [breadcrumb(path, name), page, CLUB] };
}

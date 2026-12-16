import { SITE_ORIGIN } from "@/lib/agentsSeo";

const ORIGIN = SITE_ORIGIN;
const ORG_ID = `${ORIGIN}/#org`;
const SITE_ID = `${ORIGIN}/#site`;

export type JsonLd = Record<string, unknown>;

/** TravelAgency + WebSite + CollectionPage for the public catalog home. Address and phone confirmed 11 Dec 2026. */
export function homeJsonLd(): JsonLd {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "TravelAgency",
        "@id": ORG_ID,
        name: "הסוכנים – Deep Siam ו-Deep Tours",
        url: `${ORIGIN}/`,
        logo: `${ORIGIN}/images/logo-deep-tours.svg`,
        image: `${ORIGIN}/sochnim/header-desert-sea.webp`,
        telephone: "+972-54-244-4505",
        address: {
          "@type": "PostalAddress",
          streetAddress: "חוף אלמוג, סמטת טורקיז 2",
          addressLocality: "אילת",
          postalCode: "8810001",
          addressCountry: "IL",
        },
        geo: { "@type": "GeoCoordinates", latitude: 29.5134, longitude: 34.9258 },
        areaServed: "אילת והערבה הדרומית",
        sameAs: ["https://deepsiam.co.il", "https://deeptours.co.il"],
      },
      {
        "@type": "WebSite",
        "@id": SITE_ID,
        url: `${ORIGIN}/`,
        name: "הסוכנים",
        inLanguage: "he",
        publisher: { "@id": ORG_ID },
      },
      {
        "@type": "CollectionPage",
        url: `${ORIGIN}/c/uiMqxpklD6CyuyT6Hw6FAi_4`,
        name: "אטרקציות באילת לסוכנים ולקבוצות",
        isPartOf: { "@id": SITE_ID },
        about: { "@id": ORG_ID },
      },
    ],
  };
}

export type JsonLdCrumb = { name: string; url: string };
export type JsonLdItem = { name: string; url: string };

/** BreadcrumbList + CollectionPage/ItemList for a public catalog section or category. */
export function categoryJsonLd(input: { name: string; url: string; crumbs: JsonLdCrumb[]; items: JsonLdItem[] }): JsonLd {
  const graph: JsonLd[] = [
    {
      "@type": "BreadcrumbList",
      itemListElement: input.crumbs.map((c, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: c.name,
        item: c.url,
      })),
    },
  ];
  const page: Record<string, unknown> = {
    "@type": "CollectionPage",
    name: input.name,
    url: input.url,
    isPartOf: { "@id": SITE_ID },
  };
  if (input.items.length) {
    page.mainEntity = {
      "@type": "ItemList",
      itemListElement: input.items.map((item, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: item.name,
        url: item.url,
      })),
    };
  }
  graph.push(page);
  return { "@context": "https://schema.org", "@graph": graph };
}

export function jsonLdHtml(data: JsonLd): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

const absUrl = (src: string) => (src.startsWith("http") ? src : `${ORIGIN}${src.startsWith("/") ? src : `/${src}`}`);

function breadcrumbNode(crumbs: JsonLdCrumb[]): JsonLd {
  return {
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: c.url })),
  };
}

/** BreadcrumbList + Product for a public attractions-catalog product. Offer only with the consumer price shown on the page. */
export function productJsonLd(input: { name: string; url: string; description?: string; image?: string | null; price: number | null; crumbs: JsonLdCrumb[] }): JsonLd {
  const product: Record<string, unknown> = { "@type": "Product", name: input.name, url: input.url };
  if (input.description) product.description = input.description;
  if (input.image) product.image = absUrl(input.image);
  if (input.price) {
    product.offers = { "@type": "Offer", price: input.price, priceCurrency: "ILS", url: input.url };
  }
  return { "@context": "https://schema.org", "@graph": [breadcrumbNode(input.crumbs), product] };
}

/** BreadcrumbList + WebPage for a public attractions-catalog info page (dive sites, hiking routes, about pages). */
export function infoJsonLd(input: { name: string; url: string; description?: string; crumbs: JsonLdCrumb[] }): JsonLd {
  const page: Record<string, unknown> = { "@type": "WebPage", name: input.name, url: input.url, inLanguage: "he-IL" };
  if (input.description) page.description = input.description;
  return { "@context": "https://schema.org", "@graph": [breadcrumbNode(input.crumbs), page] };
}

import { SITE_ORIGIN } from "@/lib/agentsSeo";

const ORIGIN = SITE_ORIGIN;
const ORG_ID = `${ORIGIN}/#org`;
const SITE_ID = `${ORIGIN}/#site`;
const BRAND = "אטרקציות באילת";
const PHONE = "+972-54-244-4505";

export type JsonLd = Record<string, unknown>;

const PROVIDER = {
  "@type": "TravelAgency",
  "@id": ORG_ID,
  name: BRAND,
  url: `${ORIGIN}/`,
  telephone: PHONE,
};

const EILAT_PLACE = {
  "@type": "Place",
  name: "אילת",
  address: { "@type": "PostalAddress", addressLocality: "אילת", addressCountry: "IL" },
};

/** TravelAgency + WebSite + CollectionPage for the public catalog home. Address and phone confirmed 11 Dec 2026. */
export function homeJsonLd(): JsonLd {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "TravelAgency",
        "@id": ORG_ID,
        name: BRAND,
        url: `${ORIGIN}/`,
        logo: `${ORIGIN}/images/logo-deep-tours.svg`,
        image: `${ORIGIN}/sochnim/header-desert-sea.webp`,
        telephone: PHONE,
        address: {
          "@type": "PostalAddress",
          streetAddress: "חוף אלמוג, סמטת טורקיז 2",
          addressLocality: "אילת",
          postalCode: "8810001",
          addressCountry: "IL",
        },
        geo: { "@type": "GeoCoordinates", latitude: 29.5134, longitude: 34.9258 },
        areaServed: "אילת והערבה הדרומית",
        sameAs: ["https://deepsiam.co.il"],
      },
      {
        "@type": "WebSite",
        "@id": SITE_ID,
        url: `${ORIGIN}/`,
        name: BRAND,
        inLanguage: "he",
        publisher: { "@id": ORG_ID },
      },
      {
        "@type": "CollectionPage",
        url: `${ORIGIN}/eilat-attractions`,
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

export type ProductJsonLdInput = {
  name: string;
  url: string;
  description?: string;
  image?: string | null;
  price: number | null;
  crumbs: JsonLdCrumb[];
  /** Service for rentals, logistics and add-ons; TouristAttraction for activities, lodging and packages. */
  schemaType?: "TouristAttraction" | "Service";
  faqs?: { q: string; a: string }[];
};

/** BreadcrumbList + Product (with Offer) when a real consumer price exists; otherwise TouristAttraction or Service. Never invents a price. */
export function productJsonLd(input: ProductJsonLdInput): JsonLd {
  const priced = typeof input.price === "number" && Number.isFinite(input.price) && input.price > 0;
  const node: Record<string, unknown> = priced
    ? { "@type": "Product", name: input.name, url: input.url }
    : { "@type": input.schemaType ?? "TouristAttraction", name: input.name, url: input.url };
  if (input.description) node.description = input.description;
  if (input.image) node.image = absUrl(input.image);
  if (priced) {
    node.offers = {
      "@type": "Offer",
      price: input.price,
      priceCurrency: "ILS",
      availability: "https://schema.org/InStock",
      url: input.url,
    };
  } else {
    node.areaServed = "אילת";
    node.provider = PROVIDER;
    if ((input.schemaType ?? "TouristAttraction") === "TouristAttraction") {
      node.touristType = "מטיילים וקבוצות";
      node.containedInPlace = EILAT_PLACE;
    } else {
      node.serviceArea = EILAT_PLACE;
    }
  }
  const graph: JsonLd[] = [breadcrumbNode(input.crumbs), node];
  if (input.faqs?.length) {
    graph.push({
      "@type": "FAQPage",
      mainEntity: input.faqs.map(faq => ({
        "@type": "Question",
        name: faq.q,
        acceptedAnswer: { "@type": "Answer", text: faq.a },
      })),
    });
  }
  return { "@context": "https://schema.org", "@graph": graph };
}

/** BreadcrumbList + WebPage for a public attractions-catalog info page (dive sites, hiking routes, about pages). */
export function infoJsonLd(input: { name: string; url: string; description?: string; crumbs: JsonLdCrumb[] }): JsonLd {
  const page: Record<string, unknown> = { "@type": "WebPage", name: input.name, url: input.url, inLanguage: "he-IL" };
  if (input.description) page.description = input.description;
  return { "@context": "https://schema.org", "@graph": [breadcrumbNode(input.crumbs), page] };
}

import type { Metadata } from "next";
import { CATALOG, ROOT, getCategory, getProductByPath, productsOf, titleOf, type Category, type Product } from "@/app/(content)/deepsiam/catalog";
import { SITE_ORIGIN } from "@/lib/agentsSeo";
import { withAssetVersion } from "@/lib/defaultOg";

/** JPEG share image size WhatsApp and Facebook accept reliably. */
export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

/** Gold 1+2 hero. Used when a Deep Siam page has no product photo of its own. */
export const DEEPSIAM_OG_FALLBACK_ID = "ede850a9";

export function ogImageUrl(id: string) {
  return withAssetVersion(`${SITE_ORIGIN}/ds-og/${id}.jpg`);
}

function productImage(p: Product): string | null {
  return p.images?.[0] || p.thumb || null;
}

function firstProductWithImage(c: Category): Product | null {
  for (const p of productsOf(c)) if (productImage(p)) return p;
  for (const s of c.subs) {
    const child = getCategory(s.path);
    if (!child || child.missing) continue;
    const found = firstProductWithImage(child);
    if (found) return found;
  }
  return null;
}

/** Which catalog product's hero a Deep Siam path should share, plus the alt text. */
export function ogChoice(path: string): { id: string; alt: string } {
  const fallbackAlt = CATALOG.products[DEEPSIAM_OG_FALLBACK_ID]?.name ?? "Deep Siam";
  const product = getProductByPath(path);
  if (product) {
    return { id: productImage(product) ? product.id : DEEPSIAM_OG_FALLBACK_ID, alt: product.name };
  }
  const category = getCategory(path);
  if (category && !category.missing) {
    const picked = firstProductWithImage(category);
    return { id: picked?.id ?? DEEPSIAM_OG_FALLBACK_ID, alt: titleOf(path) };
  }
  return { id: DEEPSIAM_OG_FALLBACK_ID, alt: path === ROOT ? fallbackAlt : fallbackAlt };
}

/** Remote or site-relative hero for a product id. Null when the id is unknown or has no photo. */
export function imageSourceForProduct(id: string): string | null {
  const p = CATALOG.products[id];
  if (!p) return null;
  return productImage(p);
}

/** Open Graph and Twitter tags for one Deep Siam path. The image is always a product photo. */
export function deepsiamShare(path: string, title: string, description?: string, locale: "he_IL" | "en_US" | "ru_RU" = "he_IL"): { url: string; meta: Pick<Metadata, "openGraph" | "twitter"> } {
  const { id, alt } = ogChoice(path);
  const url = ogImageUrl(id);
  const image = { url, width: OG_WIDTH, height: OG_HEIGHT, alt: locale === "he_IL" ? alt : title, type: "image/jpeg" as const };
  const alternateLocale = locale === "en_US" ? ["he_IL", "ru_RU"] : locale === "ru_RU" ? ["he_IL", "en_US"] : undefined;
  return {
    url,
    meta: {
      openGraph: {
        title: { absolute: title },
        description,
        siteName: "Deep Siam",
        locale,
        alternateLocale,
        type: "website",
        images: [image],
      },
      twitter: { card: "summary_large_image", title: { absolute: title }, description, images: [image] },
    },
  };
}

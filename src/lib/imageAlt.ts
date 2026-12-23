import raw from "@/app/(content)/sochnim/data/image-alts.json";
import { LODGING_IMAGES } from "@/lib/lodgingImages";

/** Descriptive Hebrew alts, keyed by image URL. A recrawl of catalog.json does not wipe this file. */
const MAP = raw as Record<string, string>;

/** Alt for one image: the curated text when we have it, otherwise a verified fallback (product or section name). */
export function imageAlt(src: string | null | undefined, fallback: string): string {
  const key = (src ?? "").split("?")[0];
  const bare = key.replace(/-thumb(\.[a-z0-9]+)$/i, "$1");
  const lodging = (key && LODGING_IMAGES[key]?.alt) || (bare && LODGING_IMAGES[bare]?.alt) || "";
  const curated = lodging || (key && MAP[key]) || (bare && MAP[bare]) || "";
  const text = (curated || fallback || "").replace(/\s+/g, " ").trim();
  if (text.length <= 125) return text;
  const cut = text.slice(0, 125).replace(/\s+\S*$/, "").trim();
  return cut || text.slice(0, 125).trim();
}

/** One alt per gallery image. Curated alts win; later photos stay non-empty without inventing a scene. */
export function galleryAlts(images: string[], name: string): string[] {
  const label = name.trim() || "תמונה";
  return images.map((src, n) => imageAlt(src, n === 0 ? label : `${label} – תמונה ${n + 1}`));
}

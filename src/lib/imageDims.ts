import raw from "@/app/(content)/sochnim/data/image-dims.json";
import { LODGING_IMAGES } from "@/lib/lodgingImages";

const DIMS = raw as Record<string, { width: number; height: number }>;

/** Intrinsic size for a local catalog image, when the file was measured. */
export function imageDims(src: string | null | undefined): { width: number; height: number } | null {
  if (!src) return null;
  const key = src.split("?")[0];
  const lodging = LODGING_IMAGES[key];
  if (lodging) return { width: lodging.width, height: lodging.height };
  return DIMS[key] ?? DIMS[key.replace(/-thumb(\.[a-z0-9]+)$/i, "$1")] ?? null;
}

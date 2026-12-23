import raw from "@/app/(content)/sochnim/data/image-dims.json";

const DIMS = raw as Record<string, { width: number; height: number }>;

/** Intrinsic size for a local catalog image, when the file was measured. */
export function imageDims(src: string | null | undefined): { width: number; height: number } | null {
  if (!src) return null;
  const key = src.split("?")[0];
  return DIMS[key] ?? DIMS[key.replace(/-thumb(\.[a-z0-9]+)$/i, "$1")] ?? null;
}

import { readFile } from "fs/promises";
import path from "path";
import { DEEPSIAM_OG_FALLBACK_ID, imageSourceForProduct } from "@/lib/deepsiamOg";
import { renderOgJpeg } from "@/lib/deepsiamOgImage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const FETCH_HEADERS = { "User-Agent": "Mozilla/5.0 (compatible; DeepSiamOg/1.0; +https://www.0542444505.com)" };

async function loadSource(src: string): Promise<Buffer | null> {
  try {
    if (src.startsWith("/")) {
      const file = path.join(process.cwd(), "public", src.replace(/^\/+/, ""));
      return await readFile(file);
    }
    const res = await fetch(src, { headers: FETCH_HEADERS, cache: "force-cache" });
    if (!res.ok) return null;
    return Buffer.from(await res.arrayBuffer());
  } catch {
    return null;
  }
}

export async function GET(_req: Request, { params }: { params: { file: string } }) {
  const id = decodeURIComponent(params.file).replace(/\.jpe?g$/i, "");
  const own = imageSourceForProduct(id);
  const fallback = id === DEEPSIAM_OG_FALLBACK_ID ? null : imageSourceForProduct(DEEPSIAM_OG_FALLBACK_ID);
  const src = own ?? fallback;
  if (!src) return new Response("not found", { status: 404 });
  const bytes = (await loadSource(src)) ?? (own && fallback && fallback !== own ? await loadSource(fallback) : null);
  if (!bytes) return new Response("not found", { status: 404 });
  const jpeg = await renderOgJpeg(bytes);
  return new Response(new Uint8Array(jpeg), {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400",
    },
  });
}

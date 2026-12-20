import { readFile } from "fs/promises";
import path from "path";
import { renderOgJpeg } from "@/lib/deepsiamOgImage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_PREFIXES = ["/sochnim/", "/deepsiam/img/", "/lodging/", "/images/", "/og/"];
const SOURCE_EXTS = [".webp", ".jpg", ".jpeg", ".png"];

function safePublicPath(parts: string[]): string | null {
  if (!parts.length) return null;
  if (parts.some(part => !part || part === "." || part === ".." || part.includes("\\"))) return null;
  const last = parts[parts.length - 1];
  if (!last.toLowerCase().endsWith(".jpg")) return null;
  const stem = "/" + [...parts.slice(0, -1), last.slice(0, -4)].join("/");
  if (!ALLOWED_PREFIXES.some(prefix => stem.startsWith(prefix) || `${stem}/`.startsWith(prefix))) return null;
  return stem;
}

async function loadSource(stem: string): Promise<Buffer | null> {
  const root = path.join(process.cwd(), "public");
  for (const ext of SOURCE_EXTS) {
    const file = path.join(root, `${stem}${ext}`.replace(/^\/+/, ""));
    if (!file.startsWith(root)) continue;
    try {
      return await readFile(file);
    } catch {
      // try the next extension
    }
  }
  return null;
}

export async function GET(_req: Request, { params }: { params: { file: string[] } }) {
  const stem = safePublicPath(params.file ?? []);
  if (!stem) return new Response("not found", { status: 404 });
  const bytes = await loadSource(stem);
  if (!bytes) return new Response("not found", { status: 404 });
  const jpeg = await renderOgJpeg(bytes);
  return new Response(new Uint8Array(jpeg), {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400",
    },
  });
}

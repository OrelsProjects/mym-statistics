import { buildSitemap } from "@/lib/publicSitemap";

export const revalidate = 3600;

function xmlEscape(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Sitemap with real lastmod dates and image:image entries. MetadataRoute.Sitemap in Next 14.2 has no images field. */
export async function GET() {
  const entries = await buildSitemap();
  const urls = entries.map(entry => {
    const images = (entry.images ?? [])
      .map(img => `    <image:image><image:loc>${xmlEscape(img)}</image:loc></image:image>`)
      .join("\n");
    return [
      "  <url>",
      `    <loc>${xmlEscape(entry.url)}</loc>`,
      `    <lastmod>${entry.lastModified.toISOString()}</lastmod>`,
      `    <changefreq>${entry.changeFrequency}</changefreq>`,
      `    <priority>${entry.priority.toFixed(1)}</priority>`,
      images,
      "  </url>",
    ].filter(Boolean).join("\n");
  }).join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls}\n</urlset>\n`;
  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=3600",
    },
  });
}

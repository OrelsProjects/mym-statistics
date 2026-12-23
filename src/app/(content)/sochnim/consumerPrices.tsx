import Link from "next/link";
import { getCategory, homeTiles, isLodgingAttractionPath, productsOf, type Category, type Product } from "./catalog";
import { L } from "./views";

const LODGING_PUBLIC: Record<string, string> = {
  "/sochnim/couples-studio-rakefet": "/lodging#studio-rakefet",
  "/sochnim/garden-suite": "/lodging#garden-suite",
  "/sochnim/agas-suite-eilat": "/lodging#agas",
  "/sochnim/sea-view-family-suite": "/lodging#family-rakefet",
};

/**
 * Public consumer price list. Reads only the price already shown on the public catalog card
 * (catalog.json, then list 1 from applyConsumerPrices). Never reads agent or client prices.
 */
function shekel(price: string | null): number | null {
  if (!price) return null;
  const n = Number(price.replace(/[^\d.]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : null;
}

function collect(c: Category, removed: Set<string>, seen: Set<string>, out: Product[]) {
  for (const p of productsOf(c)) {
    if (seen.has(p.id) || removed.has(p.id) || shekel(p.price) == null) continue;
    seen.add(p.id);
    out.push(p);
  }
  for (const s of c.subs ?? []) {
    const child = getCategory(s.path);
    if (child && !child.missing) collect(child, removed, seen, out);
  }
}

export function ConsumerPriceList({ base, removed }: { base?: string; removed: Set<string> }) {
  const seen = new Set<string>();
  const sections = homeTiles().filter(tile => !isLodgingAttractionPath(tile.path)).map(tile => {
    const c = getCategory(tile.path);
    const items: Product[] = [];
    if (c) collect(c, removed, seen, items);
    items.sort((a, b) => a.name.localeCompare(b.name, "he"));
    return { path: tile.path, title: tile.title, items };
  }).filter(s => s.items.length > 0);

  return (
    <div className="flex flex-col gap-4">
      {sections.map(s => (
        <section key={s.path} className="flex flex-col gap-2">
          <h2 className="px-1 text-lg font-black text-[#7c2d12]">
            <Link href={L(s.path, base)} className="underline decoration-[#f0c9a4] underline-offset-4">{s.title}</Link>
          </h2>
          <ul className="flex flex-col gap-2">
            {s.items.map(p => (
              <li key={p.id} className="flex items-center justify-between gap-3 rounded-2xl bg-white px-3.5 py-3 ring-1 ring-[rgba(194,90,20,0.28)]">
                <Link href={LODGING_PUBLIC[p.path] ?? L(p.path, base)} className="min-w-0 flex-1 break-words text-sm font-extrabold leading-snug text-[#7c2d12]">{p.name}</Link>
                <span dir="ltr" className="shrink-0 text-sm font-black tabular-nums text-[#9a3412]">{p.price}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="px-1 text-center text-xs font-semibold text-[#94A3B8]">מחיר לצרכן כפי שמופיע בכרטיס הפעילות. מחירי סוכן אינם מוצגים כאן.</p>
    </div>
  );
}

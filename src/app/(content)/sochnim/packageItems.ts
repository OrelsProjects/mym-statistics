import { PRODUCTS, titleOf } from "./catalog";
import { INTERESTS, parseAmount, slotOf, type PackageItem } from "./packageData";
import { placeOf } from "./places";

const textLen = (blocks: { text: string }[] | undefined) => (blocks ?? []).reduce((n, b) => n + b.text.length, 0);

/** Package-builder view of the existing copied catalog (public data only). Computed once on the server. */
export function packageItems(): PackageItem[] {
  return PRODUCTS.map(p => {
    const cats = p.categories ?? [];
    const head = [p.name, p.short ?? "", ...(p.specs ?? []).map(x => `${x.label} ${x.value}`), p.map ?? "", p.dt?.map ?? ""].join(" ");
    const interests = INTERESTS.filter(i => i.paths.some(root => cats.some(c => c === root || c.startsWith(root + "/")))).map(i => i.key);
    const amount = parseAmount(p.price);
    const content = textLen(p.content) + textLen(p.dt?.content);
    const rank = (p.thumb ? 3 : 0) + (amount != null ? 1 : 0) + Math.min(content, 3000) / 1000 + (p.short ? 0.5 : 0);
    return {
      id: p.id,
      key: p.shareToken.slice(0, 5),
      name: p.name,
      short: (p.short ?? "").slice(0, 140),
      path: p.path,
      token: p.shareToken,
      price: p.price,
      amount,
      level: p.price ? null : p.priceLevel ?? p.dt?.priceLevel ?? null,
      thumb: p.thumb,
      interests,
      cat: titleOf(cats[0] ?? ""),
      rank,
      place: placeOf(head, interests),
      slot: slotOf(`${p.name} ${p.short ?? ""}`, interests),
    };
  });
}

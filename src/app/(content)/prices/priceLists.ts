/**
 * Price lists shown on /prices (מחירונים).
 * Every list is a separate price file. Content is extracted from the original
 * files (see data/*.json), never retyped by hand.
 */
import sochnim from "./data/sochnim-2026-11-23.json";
import suppliers from "./data/suppliers-2026.json";

export interface PriceItem {
  name: string;
  link: string | null;
  image: string | null;
  short: string;
  details: string[];
  /** One entry per category.priceColumns, each a list of lines as written in the file. */
  prices: string[][];
  min: string[];
  notes: string[];
}

export interface PriceSection {
  title: string | null;
  items: PriceItem[];
}

export interface PriceCategory {
  id: string;
  title: string;
  declaredCount: number | null;
  priceColumns: string[];
  minLabel: string | null;
  sections: PriceSection[];
}

export interface PriceList {
  id: string;
  kind?: "catalog";
  title: string;
  /** Short name for the tab when there are several lists. */
  tab?: string;
  subtitle?: string;
  dateLine?: string;
  banner?: string;
  color?: string;
  contact?: string[];
  categories: PriceCategory[];
}

/** A plain price list: headings, each with the lines written under it (verbatim). */
export interface SimpleRow {
  text: string;
  label?: string;
  price?: string | null;
}
export interface SimpleGroup {
  title: string;
  rows: SimpleRow[];
}
export interface SimplePriceList {
  id: string;
  kind: "simple";
  title: string;
  tab?: string;
  subtitle?: string | null;
  color?: string;
  groups: SimpleGroup[];
}

export type AnyPriceList = PriceList | SimplePriceList;
export const isSimple = (l: AnyPriceList): l is SimplePriceList => l.kind === "simple";

export const PRICE_LISTS: AnyPriceList[] = [
  { ...(sochnim as Omit<PriceList, "tab" | "color">), kind: "catalog", tab: "הסוכנים", color: "#00C2FF" },
  { ...(suppliers as Omit<SimplePriceList, "tab" | "color" | "kind">), kind: "simple", tab: "אטלנטיס", color: "#FF2D55" },
];

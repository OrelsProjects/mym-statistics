/**
 * Price lists shown on /prices (מחירונים).
 * Every list is a separate price file. Content is extracted from the original
 * files (see data/*.json), never retyped by hand.
 */
import sochnim from "./data/sochnim-2026-11-23.json";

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

export const PRICE_LISTS: PriceList[] = [
  { ...(sochnim as Omit<PriceList, "tab" | "color">), tab: "הסוכנים", color: "#00C2FF" },
];

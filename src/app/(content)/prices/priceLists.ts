/**
 * Price lists shown on /prices (מחירונים).
 * Every list is a separate price file. Content is extracted from the original
 * files (see data/*.json), never retyped by hand.
 */
import sochnim from "./data/sochnim-2026-11-23.json";
import suppliers from "./data/suppliers-2026.json";
import { AGENTS_SHARE_TOKEN, SUPPLIERS_SHARE_TOKEN } from "@/lib/pricelistShareTokens";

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
  /** Unguessable id for the public share link /p/<shareToken>. */
  shareToken?: string;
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
  /** Stable id for owner price overrides; also derived if missing. */
  id?: string;
  text: string;
  label?: string;
  price?: string | null;
  /** Optional note under the price line. */
  note?: string;
}
export interface SimpleGroup {
  title: string;
  /** When set, these groups are shown as their own supplier section. */
  supplier?: string;
  contact?: string[];
  notes?: string[];
  rows: SimpleRow[];
}
export interface SimplePriceList {
  id: string;
  kind: "simple";
  shareToken?: string;
  title: string;
  tab?: string;
  subtitle?: string | null;
  color?: string;
  groups: SimpleGroup[];
}

export type AnyPriceList = PriceList | SimplePriceList;
export const isSimple = (l: AnyPriceList): l is SimplePriceList => l.kind === "simple";

export const PRICE_LISTS: AnyPriceList[] = [
  { ...(sochnim as Omit<PriceList, "tab" | "color">), kind: "catalog", tab: "סוכנים", shareToken: AGENTS_SHARE_TOKEN, color: "#00C2FF" },
  { ...(suppliers as Omit<SimplePriceList, "tab" | "color" | "kind">), kind: "simple", tab: "ספקים", shareToken: SUPPLIERS_SHARE_TOKEN, color: "#FF2D55" },
];

export const findListByToken = (token: string) => PRICE_LISTS.find(l => l.shareToken && l.shareToken === token);

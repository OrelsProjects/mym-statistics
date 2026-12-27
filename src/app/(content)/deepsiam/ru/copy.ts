import type { Block } from "../catalog";
import type { CourseFact } from "../CourseFacts";
import home from "../data/ru/home.json";
import school from "../data/ru/school.json";
import scuba from "../data/ru/scuba.json";
import promo from "../data/ru/promo.json";
import ins from "../data/ru/ins.json";

export type RuBlock = Block;
export type RuPageCopy = {
  seoTitle: string;
  metaDescription: string;
  h1: string;
  name: string;
  short?: string;
  note?: string | null;
  intro?: RuBlock[];
  content?: RuBlock[];
  facts?: CourseFact[];
  imageAlt: string;
};

const COPY = {
  ...(home as Record<string, RuPageCopy>),
  ...(school as Record<string, RuPageCopy>),
  ...(scuba as Record<string, RuPageCopy>),
  ...(promo as Record<string, RuPageCopy>),
  ...(ins as Record<string, RuPageCopy>),
};

export function ruCopy(path: string): RuPageCopy | null {
  return COPY[path] ?? null;
}

export function allRuCopyPaths(): string[] {
  return Object.keys(COPY).sort();
}

export function ruName(path: string, fallback: string): string {
  if (path === "/deepsiam/promotions/jacobeilat") return "Проживание для дайверов";
  return COPY[path]?.name || COPY[path]?.h1 || fallback;
}

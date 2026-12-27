import type { Block } from "../catalog";
import type { CourseFact } from "../CourseFacts";
import home from "../data/en/home.json";
import school from "../data/en/school.json";
import scuba from "../data/en/scuba.json";
import promo from "../data/en/promo.json";
import ins from "../data/en/ins.json";

export type EnBlock = Block;
export type EnPageCopy = {
  seoTitle: string;
  metaDescription: string;
  h1: string;
  name: string;
  short?: string;
  note?: string | null;
  intro?: EnBlock[];
  content?: EnBlock[];
  facts?: CourseFact[];
  imageAlt: string;
};

const COPY = {
  ...(home as Record<string, EnPageCopy>),
  ...(school as Record<string, EnPageCopy>),
  ...(scuba as Record<string, EnPageCopy>),
  ...(promo as Record<string, EnPageCopy>),
  ...(ins as Record<string, EnPageCopy>),
};

export function enCopy(path: string): EnPageCopy | null {
  return COPY[path] ?? null;
}

export function allEnCopyPaths(): string[] {
  return Object.keys(COPY).sort();
}

export function enName(path: string, fallback: string): string {
  if (path === "/deepsiam/promotions/jacobeilat") return "Diver lodging";
  return COPY[path]?.name || COPY[path]?.h1 || fallback;
}

/**
 * English Deep Siam page copy, reused by the chat so English answers stay on published wording.
 * Equipment, attractions and some lodging pages have no English counterpart; those stay on the Hebrew source facts.
 */
import { enCopy, type EnPageCopy } from "@/app/(content)/deepsiam/en/copy";
import { PRODUCTS } from "@/app/(content)/deepsiam/catalog";

const BY_ID = new Map(PRODUCTS.map(product => [product.id, product]));

function blocksText(copy: EnPageCopy): string {
  return [...(copy.intro ?? []), ...(copy.content ?? [])]
    .map(block => block.text?.trim())
    .filter(Boolean)
    .join("\n");
}

export function englishCopyForPath(hePath: string): { title: string; text: string; facts: string } | null {
  const copy = enCopy(hePath);
  if (!copy) return null;
  const facts = (copy.facts ?? []).map(fact => `${fact.title} (${fact.subtitle})`).join("; ");
  const text = [copy.short, copy.note, facts, blocksText(copy)].filter(Boolean).join("\n");
  return { title: copy.name || copy.h1, text, facts };
}

export function englishNameForPath(hePath: string, fallback: string): string {
  return enCopy(hePath)?.name || enCopy(hePath)?.h1 || fallback;
}

export function englishNameForProduct(id: string, fallback: string): string {
  const product = BY_ID.get(id);
  if (!product) return fallback;
  return englishNameForPath(product.path, fallback);
}

/** Published English names for the three public dive activities. */
export const EN_ACTIVITY_LABEL = {
  intro: "introductory dive",
  guided: "guided dive",
  refresher: "refresher dive",
} as const;

export const EN_COURSE_LABEL: Record<string, string> = {
  deep: "Deep Diver Specialty",
  nav: "Navigation Specialty",
  buoyancy: "Buoyancy Specialty",
  wreck: "Wreck Specialty",
  night: "Night Diving Specialty",
  rescue: "Rescue Diver and First Aid Course",
  scooter: "Scooter Specialty",
  sidemount: "Sidemount Diver",
  search: "Search and Recovery Specialty",
  drysuit: "Dry Suit Course",
  nitrox: "Nitrox Course",
  dm: "SDI Divemaster Course",
  ai: "SDI Assistant Instructor Course",
  ow12: "1+2 Course",
  ow1: "1-Star Open Water",
  ow2: "2-Star Only",
  idc: "SDI Instructor Course",
  ccr: "IANTD Closed Circuit Diver",
  tech: "TDI Intro to Technical Diving",
};

export const EN_LODGING_UNIT: Record<string, string> = {
  "יחידה זוגית סטודיו רקפת": "Rakefet Studio Unit",
  "סוויטת גארדן רקפת": "Rakefet Garden Suite",
  "יחידת אגס": "Agas Unit",
  "סוויטת משפחה רקפת": "Rakefet Family Suite",
};

export function englishUnitLabel(hebrew: string): string {
  return EN_LODGING_UNIT[hebrew] ?? hebrew;
}

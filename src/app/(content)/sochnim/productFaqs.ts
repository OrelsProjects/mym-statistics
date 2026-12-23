import raw from "./data/product-faqs.json";

export type ProductFaq = { q: string; a: string };

const FAQS = raw as Record<string, ProductFaq[]>;

/** Original Hebrew FAQs for flagship attractions. Answers stay inside the catalog facts. */
export function productFaqs(id: string): ProductFaq[] {
  return FAQS[id] ?? [];
}

export function faqProductIds(): string[] {
  return Object.keys(FAQS);
}

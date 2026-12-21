/**
 * Names permanently hidden from the Deep Desert open-debts list on Statistics.
 * Matching is Hebrew-normalized required-token subset matching, so quote,
 * punctuation, spacing, extra notes, and token-order variants still hide the
 * same debtor. Deep Siam and revenue totals are untouched.
 */

export const DEEP_DESERT_OPEN_DEBT_EXCLUDED_NAMES = [
  "ליאור שי סיונוב",
  'בשביל תמר טיולים ונופש בע"מ',
] as const;

/** Required tokens that identify each hidden debtor, regardless of extra words. */
const EXCLUDED_REQUIRED_TOKEN_SETS = [
  ["בשביל", "תמר"],
  ["ליאור", "שי", "סיונוב"],
] as const;

const QUOTE_CHARS = /["״“”„‟＂'׳‘’‚‛＇`´]/g;
const PUNCTUATION_CHARS = /[.,;:!?()[\]{}<>/\\|@#$%^&*_+=~־–—\-]+/g;
const INVISIBLE_CHARS = /[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g;

/** Trim, collapse whitespace, and fold Hebrew/ASCII quotes and punctuation. */
export function normalizeHebrewDebtorName(name: string): string {
  return (name || "")
    .normalize("NFKC")
    .replace(INVISIBLE_CHARS, "")
    .replace(/\u00A0/g, " ")
    .replace(QUOTE_CHARS, "")
    .replace(PUNCTUATION_CHARS, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function debtorNameTokens(name: string): string[] {
  return normalizeHebrewDebtorName(name).split(" ").filter(Boolean);
}

function hasRequiredTokens(tokens: string[], required: readonly string[]): boolean {
  const present = new Set(tokens);
  return required.every(token => present.has(token));
}

/** True when this customer name is one of the permanently hidden Deep Desert open-debt names. */
export function isExcludedDeepDesertOpenDebtName(name: string | null | undefined): boolean {
  const tokens = debtorNameTokens(name || "");
  if (!tokens.length) return false;
  return EXCLUDED_REQUIRED_TOKEN_SETS.some(required => hasRequiredTokens(tokens, required));
}

export function excludeHiddenDeepDesertOpenDebtors<T extends { customerName: string }>(
  debtors: T[],
): T[] {
  return debtors.filter(debtor => !isExcludedDeepDesertOpenDebtName(debtor.customerName));
}

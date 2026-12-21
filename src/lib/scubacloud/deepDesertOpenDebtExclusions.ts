/**
 * Names permanently hidden from the Deep Desert open-debts list on Statistics.
 * Matching is Hebrew-normalized so quote, punctuation, spacing, and token-order
 * variants still hide the same debtor. Deep Siam and revenue totals are untouched.
 */

export const DEEP_DESERT_OPEN_DEBT_EXCLUDED_NAMES = [
  "ליאור שי סיונוב",
  'בשביל תמר טיולים ונופש בע"מ',
] as const;

const QUOTE_CHARS = /["״“”„‟＂'׳‘’‚‛＇`´]/g;
const PUNCTUATION_CHARS = /[.,;:!?()[\]{}<>/\\|@#$%^&*_+=~־–—\-]+/g;
const INVISIBLE_CHARS = /[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g;
const COMPANY_SUFFIX = "בעמ";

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
  const tokens = normalizeHebrewDebtorName(name).split(" ").filter(Boolean);
  if (tokens[tokens.length - 1] === COMPANY_SUFFIX) tokens.pop();
  return tokens;
}

function tokenSetKey(tokens: string[]): string {
  return tokens.slice().sort((a, b) => a.localeCompare(b, "he")).join(" ");
}

const EXCLUDED_TOKEN_KEYS = new Set(
  DEEP_DESERT_OPEN_DEBT_EXCLUDED_NAMES.map(name => tokenSetKey(debtorNameTokens(name))),
);

/** True when this customer name is one of the permanently hidden Deep Desert open-debt names. */
export function isExcludedDeepDesertOpenDebtName(name: string | null | undefined): boolean {
  const tokens = debtorNameTokens(name || "");
  if (!tokens.length) return false;
  return EXCLUDED_TOKEN_KEYS.has(tokenSetKey(tokens));
}

export function excludeHiddenDeepDesertOpenDebtors<T extends { customerName: string }>(
  debtors: T[],
): T[] {
  return debtors.filter(debtor => !isExcludedDeepDesertOpenDebtName(debtor.customerName));
}

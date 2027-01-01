/** Always allowed to view the supplier pricelist, even when SUPPLIER_VIEWER_EMAILS is unset. */
export const DEFAULT_SUPPLIER_VIEWER_EMAILS = ["rodrigo@deepsiam.co.il"] as const;

const DEFAULT_OWNER_EMAIL = "i0542444505@gmail.com";

export function normalizeViewerEmail(email?: string | null): string {
  return (email || "").trim().toLowerCase();
}

type EnvLike = Record<string, string | undefined>;

function ownerEmails(env: EnvLike = process.env): string[] {
  return Array.from(new Set([DEFAULT_OWNER_EMAIL, ...(env.OWNER_EMAILS || "").split(",")]))
    .map(normalizeViewerEmail)
    .filter(Boolean);
}

function isOwnerViewerEmail(email?: string | null, env: EnvLike = process.env): boolean {
  const n = normalizeViewerEmail(email);
  return !!n && ownerEmails(env).includes(n);
}

/**
 * Emails that may open the supplier pricelist read-only.
 * Defaults stay in force so production needs no env change; SUPPLIER_VIEWER_EMAILS adds more (comma-separated).
 */
export function supplierViewerEmails(env: EnvLike = process.env): string[] {
  const extra = (env.SUPPLIER_VIEWER_EMAILS || "")
    .split(",")
    .map(normalizeViewerEmail)
    .filter(Boolean);
  return Array.from(new Set([...DEFAULT_SUPPLIER_VIEWER_EMAILS, ...extra]));
}

export function isSupplierViewerEmail(email?: string | null, env: EnvLike = process.env): boolean {
  const n = normalizeViewerEmail(email);
  return !!n && supplierViewerEmails(env).includes(n);
}

/** Owner always edits; a listed viewer never does. */
export function canEditSupplierPrices(email?: string | null, env: EnvLike = process.env): boolean {
  return isOwnerViewerEmail(email, env);
}

export type PriceListVisibility = {
  owner: boolean;
  supplier: boolean;
  agent: boolean;
};

/** Pure access matrix used by priceListAccess() and tests. */
export function resolvePriceListVisibility(opts: {
  email?: string | null;
  agent?: boolean;
  env?: EnvLike;
}): PriceListVisibility {
  const env = opts.env ?? process.env;
  const owner = isOwnerViewerEmail(opts.email, env);
  const supplier = owner || isSupplierViewerEmail(opts.email, env);
  const agent = !!opts.agent && !owner;
  return { owner, supplier, agent };
}

export function canOpenPricesPage(access: PriceListVisibility): boolean {
  return access.owner || access.supplier || access.agent;
}

export const SUPPLIER_VIEWER_HOME = "/prices?tab=suppliers";

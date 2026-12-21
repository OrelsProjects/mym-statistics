/**
 * Agent profit on Eilat attractions: percent off the live consumer price.
 * Uses the same effective prices the catalog already shows (including per-item overrides).
 */

export const EILAT_LODGING_CATEGORY = "/sochnim/accommodation-in-eilat";

/** Finite number strictly greater than 0; otherwise null. */
export function positivePrice(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) && value > 0 ? value : null;
  }
  if (typeof value === "string") {
    const n = Number(value.replace(/[₪,\s]/g, "").replace(/\.00$/, ""));
    return Number.isFinite(n) && n > 0 ? n : null;
  }
  return null;
}

/**
 * Standard agent commission off consumer price.
 * Example: consumer 200, agent 150 → 25.
 * Returns null when a price is missing, non-numeric, not positive, or agent >= consumer.
 */
export function agentProfitPercent(consumer: unknown, agent: unknown): number | null {
  const consumerPrice = positivePrice(consumer);
  const agentPrice = positivePrice(agent);
  if (consumerPrice == null || agentPrice == null) return null;
  if (!(consumerPrice > agentPrice && agentPrice > 0)) return null;
  const pct = Math.round(((consumerPrice - agentPrice) / consumerPrice) * 100);
  return pct > 0 ? pct : null;
}

export function agentProfitLabel(percent: number): string {
  return `סוכן מרוויח ${percent}%`;
}

/** Linked agents and the owner/staff session both see consumer + agent prices. */
export function isAgentProfitViewer(status: string | null | undefined): boolean {
  return status === "agent" || status === "staff";
}

/** Lodging units belong to לינה באילת, not the attraction cards this banner is for. */
export function isEilatLodgingItem(categories?: string[] | null): boolean {
  return (categories ?? []).some(
    path => path === EILAT_LODGING_CATEGORY || path.startsWith(`${EILAT_LODGING_CATEGORY}/`),
  );
}

export function shouldShowAgentProfitBanner(opts: {
  signedInAsAgent: boolean;
  consumer: unknown;
  agent: unknown;
  lodging?: boolean;
}): boolean {
  if (!opts.signedInAsAgent || opts.lodging) return false;
  return agentProfitPercent(opts.consumer, opts.agent) != null;
}

/** Live consumer: override from /api/agent/prices, else the catalog card price. */
export function effectiveConsumerPrice(
  override: unknown,
  catalogPrice?: string | null,
): number | null {
  return positivePrice(override) ?? positivePrice(catalogPrice);
}

/** Live agent price for this signed-in agent (API already applies that agent's effective list). */
export function effectiveAgentPrice(override: unknown): number | null {
  return positivePrice(override);
}

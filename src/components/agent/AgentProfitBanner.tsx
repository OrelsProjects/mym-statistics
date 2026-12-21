"use client";

import React from "react";
import {
  agentProfitLabel,
  agentProfitPercent,
  effectiveAgentPrice,
  effectiveConsumerPrice,
  isAgentProfitViewer,
  isEilatLodgingItem,
} from "@/lib/agentProfit";
import { useAgentPrices } from "./AgentProductPrice";

/**
 * Agent-only profit badge for Eilat attraction cards and detail pages.
 * Reads the same live /api/agent/prices payload as מחיר צרכן / מחיר סוכן, so a later
 * price edit (including a per-agent effective price) updates the percent automatically.
 * Regular visitors never receive those prices, and this component renders nothing for them.
 */
export function AgentProfitBanner({
  itemId,
  catalogPrice,
  categories,
  variant,
}: {
  itemId: string;
  catalogPrice?: string | null;
  categories?: string[] | null;
  variant: "card" | "detail";
}) {
  const ap = useAgentPrices();
  if (!isAgentProfitViewer(ap.status) || isEilatLodgingItem(categories)) return null;
  const consumer = effectiveConsumerPrice(ap.prices[itemId]?.consumer, catalogPrice);
  const agent = effectiveAgentPrice(ap.prices[itemId]?.agent);
  const pct = agentProfitPercent(consumer, agent);
  if (pct == null) return null;
  const detail = variant === "detail";
  return (
    <span
      data-testid="agent-profit-banner"
      aria-label={agentProfitLabel(pct)}
      className={
        detail
          ? "inline-flex min-w-[5.75rem] shrink-0 flex-col items-center justify-center rounded-2xl bg-[#5b21b6] px-3.5 py-2 text-center shadow-[0_6px_16px_rgba(91,33,182,0.28)] ring-1 ring-[#6d28d9]"
          : "inline-flex min-w-[4.75rem] shrink-0 flex-col items-center justify-center rounded-2xl bg-[#5b21b6] px-2.5 py-1.5 text-center shadow-[0_4px_12px_rgba(91,33,182,0.24)] ring-1 ring-[#6d28d9]"
      }
    >
      <span className={`font-extrabold leading-tight text-[#ede9fe] ${detail ? "text-xs" : "text-[10px]"}`}>סוכן מרוויח</span>
      <span className={`font-black tabular-nums leading-none text-white ${detail ? "mt-0.5 text-2xl" : "mt-0.5 text-xl"}`} dir="ltr">
        {pct}%
      </span>
    </span>
  );
}

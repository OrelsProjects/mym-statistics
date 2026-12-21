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
      className={
        detail
          ? "inline-flex w-fit max-w-full items-center rounded-full bg-[#fff6ee] px-3.5 py-1.5 text-sm font-black text-[#9a3412] ring-1 ring-[rgba(194,90,20,0.28)]"
          : "mx-3.5 mb-1 mt-0.5 inline-flex w-fit max-w-[calc(100%-1.75rem)] items-center rounded-full bg-[#fff6ee] px-3 py-1 text-[0.8rem] font-black leading-tight text-[#9a3412] ring-1 ring-[rgba(194,90,20,0.28)]"
      }
    >
      {agentProfitLabel(pct)}
    </span>
  );
}

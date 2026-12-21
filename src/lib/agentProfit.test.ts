import assert from "node:assert/strict";
import test from "node:test";
import {
  agentProfitLabel,
  agentProfitPercent,
  effectiveAgentPrice,
  effectiveConsumerPrice,
  isAgentProfitViewer,
  isEilatLodgingItem,
  shouldShowAgentProfitBanner,
} from "./agentProfit";

test("agentProfitPercent is the rounded discount off consumer price", () => {
  assert.equal(agentProfitPercent(200, 150), 25);
  assert.equal(agentProfitPercent(180, 135), 25);
  assert.equal(agentProfitPercent(210, 150), 29);
  assert.equal(agentProfitLabel(25), "סוכן מרוויח 25%");
});

test("agentProfitPercent omits missing, zero, inverted, and non-numeric prices", () => {
  assert.equal(agentProfitPercent(null, 150), null);
  assert.equal(agentProfitPercent(200, null), null);
  assert.equal(agentProfitPercent(undefined, 150), null);
  assert.equal(agentProfitPercent(200, undefined), null);
  assert.equal(agentProfitPercent(0, 150), null);
  assert.equal(agentProfitPercent(200, 0), null);
  assert.equal(agentProfitPercent(-200, 150), null);
  assert.equal(agentProfitPercent(200, -10), null);
  assert.equal(agentProfitPercent(150, 150), null);
  assert.equal(agentProfitPercent(150, 180), null);
  assert.equal(agentProfitPercent("x", 150), null);
  assert.equal(agentProfitPercent(200, "y"), null);
  assert.equal(agentProfitPercent(NaN, 150), null);
  assert.equal(agentProfitPercent(200, Infinity), null);
  assert.equal(agentProfitPercent("₪200.00", "₪150"), 25);
});

test("tiny discounts that round to 0% omit the banner", () => {
  assert.equal(agentProfitPercent(200, 199.6), null);
});

test("banner is agent-only and requires a valid profit pair", () => {
  assert.equal(isAgentProfitViewer("agent"), true);
  assert.equal(isAgentProfitViewer("staff"), true);
  assert.equal(isAgentProfitViewer("anon"), false);
  assert.equal(isAgentProfitViewer("loading"), false);
  assert.equal(isAgentProfitViewer(null), false);

  assert.equal(shouldShowAgentProfitBanner({ signedInAsAgent: true, consumer: 200, agent: 150 }), true);
  assert.equal(shouldShowAgentProfitBanner({ signedInAsAgent: false, consumer: 200, agent: 150 }), false);
  assert.equal(shouldShowAgentProfitBanner({ signedInAsAgent: true, consumer: 200, agent: 150, lodging: true }), false);
  assert.equal(shouldShowAgentProfitBanner({ signedInAsAgent: true, consumer: 200, agent: null }), false);
  assert.equal(shouldShowAgentProfitBanner({ signedInAsAgent: true, consumer: 150, agent: 150 }), false);
});

test("effective prices prefer the live override, including a later agent edit", () => {
  assert.equal(effectiveConsumerPrice(220, "₪200.00"), 220);
  assert.equal(effectiveConsumerPrice(null, "₪200.00"), 200);
  assert.equal(effectiveConsumerPrice(undefined, "רמת מחירים"), null);
  assert.equal(effectiveAgentPrice(150), 150);
  assert.equal(effectiveAgentPrice(null), null);
  assert.equal(agentProfitPercent(effectiveConsumerPrice(200, "₪180.00"), effectiveAgentPrice(150)), 25);
  assert.equal(agentProfitPercent(effectiveConsumerPrice(200, "₪180.00"), effectiveAgentPrice(100)), 50);
});

test("lodging catalog items are excluded from the attraction banner", () => {
  assert.equal(isEilatLodgingItem(["/sochnim/accommodation-in-eilat"]), true);
  assert.equal(isEilatLodgingItem(["/sochnim/accommodation-in-eilat/studio"]), true);
  assert.equal(isEilatLodgingItem(["/sochnim/marine-activity"]), false);
  assert.equal(isEilatLodgingItem([]), false);
  assert.equal(isEilatLodgingItem(null), false);
});

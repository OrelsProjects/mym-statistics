import assert from "node:assert/strict";
import test from "node:test";
import { agentOnlyTotal, agentTotalOf, catalogPriceText, fmtAgentShekel, parseAgentPrices } from "./AgentProductPrice";

test("parseAgentPrices keeps only consumer and agent, drops client", () => {
  const parsed = parseAgentPrices({
    prices: {
      "3240": { consumer: 210, agent: 150, client: 180 },
      "1": { consumer: 10, agent: null, client: 9 },
      "2": { consumer: null, agent: 7 },
      "bad": { consumer: "x", agent: "y", client: 1 },
    },
  });
  assert.ok(parsed);
  assert.deepEqual(parsed["3240"], { consumer: 210, agent: 150 });
  assert.deepEqual(parsed["1"], { consumer: 10, agent: null });
  assert.deepEqual(parsed["2"], { consumer: null, agent: 7 });
  assert.equal(parsed["bad"], undefined);
  assert.ok(!JSON.stringify(parsed).includes("client"));
  assert.ok(!JSON.stringify(parsed).includes("180"));
});

test("parseAgentPrices rejects empty or invalid payloads", () => {
  assert.equal(parseAgentPrices(null), null);
  assert.equal(parseAgentPrices({}), null);
  assert.equal(parseAgentPrices({ prices: [] }), null);
});

test("fmt and catalog text", () => {
  assert.equal(fmtAgentShekel(1500), "₪1,500");
  assert.equal(catalogPriceText("₪210.00"), "₪210");
  assert.equal(catalogPriceText(null, "רמת מחירים"), "רמת מחירים");
});

test("agentOnlyTotal ignores consumer prices", () => {
  const t = agentOnlyTotal(
    [{ id: "a" }, { id: "b" }, { id: "c" }],
    { a: { consumer: 1400, agent: 700 }, b: { consumer: 500, agent: null } },
  );
  assert.equal(t.sum, 700);
  assert.equal(t.known, 1);
  assert.equal(t.unpriced, 2);
});

test("agentTotalOf falls back to consumer when agent price is missing", () => {
  const items = [
    { id: "a", amount: 100 },
    { id: "b", amount: 50 },
    { id: "c", amount: null },
  ];
  const t = agentTotalOf(items, { a: { consumer: 100, agent: 70 }, b: { consumer: 50, agent: null } });
  assert.equal(t.consumerSum, 150);
  assert.equal(t.agentSum, 120); // 70 + fallback 50
  assert.equal(t.unpriced, 1);
  const scaled = agentTotalOf(
    [{ id: "a", amount: 100, qty: 6 }, { id: "b", amount: 400, qty: 1 }],
    { a: { consumer: 100, agent: 70 }, b: { consumer: 400, agent: 300 } },
  );
  assert.equal(scaled.consumerSum, 100 * 6 + 400);
  assert.equal(scaled.agentSum, 70 * 6 + 300);
});

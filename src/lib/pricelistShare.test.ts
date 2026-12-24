import assert from "node:assert/strict";
import test from "node:test";
import suppliers from "../app/(content)/prices/data/suppliers-2026.json";
import { PRICE_LISTS } from "../app/(content)/prices/priceLists";
import { AGENTS_SHARE_TOKEN, SUPPLIERS_SHARE_TOKEN } from "./pricelistShareTokens";
import {
  ALL_PRICELIST_SHARE_TARGETS,
  CONSUMER_PRICELIST_PATH,
  PRICELIST_SHARE_ORIGIN,
  canonicalShareUrl,
  pricelistSharePayload,
  shareAriaLabel,
  shareOrCopyUrl,
  supplierPricelistHash,
  visiblePricelistShareTargets,
} from "./pricelistShare";

test("every share target uses the canonical 054 origin and a safe path", () => {
  for (const t of ALL_PRICELIST_SHARE_TARGETS) {
    const payload = pricelistSharePayload(t);
    assert.equal(payload.url.startsWith(`${PRICELIST_SHARE_ORIGIN}/`), true);
    assert.equal(payload.url.includes("catalog-prices"), false);
    assert.equal(payload.title, t.name);
    assert.equal(shareAriaLabel(t.name), `שיתוף ${t.name}`);
  }
});

test("consumer list shares the public consumer-prices page", () => {
  const consumer = ALL_PRICELIST_SHARE_TARGETS.find(t => t.id === "consumer")!;
  assert.equal(pricelistSharePayload(consumer).url, `${PRICELIST_SHARE_ORIGIN}${CONSUMER_PRICELIST_PATH}`);
  assert.equal(consumer.access, "public");
});

test("agents and suppliers lists share their existing gated /p tokens", () => {
  const agents = ALL_PRICELIST_SHARE_TARGETS.find(t => t.id === "agents")!;
  const suppliersList = ALL_PRICELIST_SHARE_TARGETS.find(t => t.id === "suppliers")!;
  assert.equal(agents.path, `/p/${AGENTS_SHARE_TOKEN}`);
  assert.equal(suppliersList.path, `/p/${SUPPLIERS_SHARE_TOKEN}`);
  assert.equal(PRICE_LISTS.find(l => l.id === "sochnim-2026-11-23")?.shareToken, AGENTS_SHARE_TOKEN);
  assert.equal(PRICE_LISTS.find(l => l.id === "suppliers-2026")?.shareToken, SUPPLIERS_SHARE_TOKEN);
  assert.equal(agents.openHref, "/prices");
  assert.equal(suppliersList.openHref, "/prices?tab=suppliers");
});

test("named supplier pricelists match the suppliers file and share a hash on the owner-only page", () => {
  const names = new Set<string>();
  const subtitle = (suppliers as { subtitle?: string }).subtitle ?? "";
  const fallback = subtitle.replace(/^שם ספק:\s*/, "");
  if (fallback) names.add(fallback);
  for (const g of (suppliers as { groups: { supplier?: string }[] }).groups) {
    if (g.supplier) names.add(g.supplier);
  }
  const named = ALL_PRICELIST_SHARE_TARGETS.filter(t => t.access === "owner" && t.id !== "suppliers");
  assert.deepEqual(named.map(t => t.name).sort(), Array.from(names).sort());
  for (const t of named) {
    const hash = supplierPricelistHash(t.name);
    assert.ok(hash);
    assert.equal(t.path, `/p/${SUPPLIERS_SHARE_TOKEN}#${hash}`);
    assert.equal(t.openHref, `/prices?tab=suppliers#${hash}`);
  }
});

test("visibility never exposes supplier lists to agents or guests, or the agent list to guests", () => {
  const guest = visiblePricelistShareTargets("none").map(t => t.id);
  const agent = visiblePricelistShareTargets("agent").map(t => t.id);
  const owner = visiblePricelistShareTargets("owner").map(t => t.id);
  assert.deepEqual(guest, ["consumer"]);
  assert.equal(agent.includes("agents"), true);
  assert.equal(agent.includes("suppliers"), false);
  assert.equal(agent.includes("kisuski"), false);
  assert.equal(owner.includes("suppliers"), true);
  assert.equal(owner.includes("atlantis"), true);
  assert.equal(guest.some(id => ALL_PRICELIST_SHARE_TARGETS.find(t => t.id === id)?.path.includes(SUPPLIERS_SHARE_TOKEN)), false);
  assert.equal(agent.some(id => ALL_PRICELIST_SHARE_TARGETS.find(t => t.id === id)?.path.includes(AGENTS_SHARE_TOKEN) && id !== "agents"), false);
});

test("canonicalShareUrl keeps an already absolute URL", () => {
  assert.equal(canonicalShareUrl("https://example.com/list"), "https://example.com/list");
  assert.equal(canonicalShareUrl("/prices"), `${PRICELIST_SHARE_ORIGIN}/prices`);
});

test("shareOrCopyUrl copies when native share is missing", async () => {
  let copied = "";
  const result = await shareOrCopyUrl(
    { title: "מחירון סוכנים", text: "מחירון סוכנים", url: `${PRICELIST_SHARE_ORIGIN}/p/demo` },
    { clipboard: { writeText: async v => { copied = v; } } },
  );
  assert.equal(result, "copied");
  assert.equal(copied, `${PRICELIST_SHARE_ORIGIN}/p/demo`);
});

test("shareOrCopyUrl uses native share and treats AbortError as cancel", async () => {
  const shared: unknown[] = [];
  const ok = await shareOrCopyUrl(
    { title: "מחירון לצרכן", text: "מחירון לצרכן", url: `${PRICELIST_SHARE_ORIGIN}${CONSUMER_PRICELIST_PATH}` },
    { share: async data => { shared.push(data); } },
  );
  assert.equal(ok, "shared");
  assert.equal((shared[0] as { url: string }).url, `${PRICELIST_SHARE_ORIGIN}${CONSUMER_PRICELIST_PATH}`);

  const cancelled = await shareOrCopyUrl(
    { title: "מחירון לצרכן", text: "מחירון לצרכן", url: `${PRICELIST_SHARE_ORIGIN}${CONSUMER_PRICELIST_PATH}` },
    {
      share: async () => {
        const err = new Error("cancel");
        err.name = "AbortError";
        throw err;
      },
      clipboard: { writeText: async () => { throw new Error("should not copy after cancel"); } },
    },
  );
  assert.equal(cancelled, "cancelled");
});

test("existing /prices open links stay on the staff pages", () => {
  assert.equal(ALL_PRICELIST_SHARE_TARGETS.find(t => t.id === "agents")?.openHref, "/prices");
  assert.equal(ALL_PRICELIST_SHARE_TARGETS.find(t => t.id === "suppliers")?.openHref.includes("/prices?tab=suppliers"), true);
});

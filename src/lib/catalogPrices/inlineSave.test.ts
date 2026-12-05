import assert from "node:assert/strict";
import test from "node:test";
import { handleInlinePriceSave, parseInlinePrice, type InlineSaveDeps, type PriceRow } from "./inlineSave";

function deps(auth: Awaited<ReturnType<InlineSaveDeps["authorize"]>>, rows: Record<string, PriceRow> = {}) {
  const calls: string[] = [];
  const d: InlineSaveDeps = {
    authorize: async () => auth,
    isCatalogItem: id => ["a", "b", "gone"].includes(id),
    isRemoved: async id => id === "gone",
    findRow: async id => rows[id] ?? null,
    saveRow: async (id, row) => {
      calls.push("save");
      rows[id] = row;
    },
    deleteRow: async id => {
      calls.push("delete");
      delete rows[id];
    },
    afterSave: () => {
      calls.push("revalidate");
    },
  };
  return { d, calls, rows };
}

const OWNER = { ok: true as const, userId: "itzik" };

test("anonymous caller gets 401 and nothing is written", async () => {
  const { d, calls } = deps({ ok: false, status: 401 });
  const r = await handleInlinePriceSave({ itemId: "a", field: "consumer", value: 100 }, d);
  assert.equal(r.status, 401);
  assert.deepEqual(calls, []);
});

test("signed-in non-owner (agent / other Google user) gets 403 and nothing is written", async () => {
  const { d, calls } = deps({ ok: false, status: 403 });
  const r = await handleInlinePriceSave({ itemId: "a", field: "agent", value: 100 }, d);
  assert.equal(r.status, 403);
  assert.deepEqual(calls, []);
});

test("owner saves one field and the client list is kept", async () => {
  const { d, calls, rows } = deps(OWNER, { a: { consumer: 200, client: 180, agent: 150 } });
  const r = await handleInlinePriceSave({ itemId: "a", field: "agent", value: "140" }, d);
  assert.equal(r.status, 200);
  assert.deepEqual(rows.a, { consumer: 200, client: 180, agent: 140 });
  assert.deepEqual(calls, ["save", "revalidate"]);
  assert.ok(!("client" in r.body));
});

test("owner creates a row for an item without prices", async () => {
  const { d, rows } = deps(OWNER);
  const r = await handleInlinePriceSave({ itemId: "b", field: "consumer", value: 99 }, d);
  assert.equal(r.status, 200);
  assert.deepEqual(rows.b, { consumer: 99, client: null, agent: null });
});

test("clearing the last price deletes the row (back to catalog price)", async () => {
  const { d, calls, rows } = deps(OWNER, { a: { consumer: 200, client: null, agent: null } });
  const r = await handleInlinePriceSave({ itemId: "a", field: "consumer", value: "" }, d);
  assert.equal(r.status, 200);
  assert.equal(rows.a, undefined);
  assert.deepEqual(calls, ["delete", "revalidate"]);
});

test("bad input is rejected", async () => {
  const { d, calls } = deps(OWNER);
  assert.equal((await handleInlinePriceSave({ itemId: "zzz", field: "consumer", value: 1 }, d)).status, 400);
  assert.equal((await handleInlinePriceSave({ itemId: "gone", field: "consumer", value: 1 }, d)).status, 400);
  assert.equal((await handleInlinePriceSave({ itemId: "a", field: "client", value: 1 }, d)).status, 400);
  assert.equal((await handleInlinePriceSave({ itemId: "a", field: "consumer", value: -5 }, d)).status, 400);
  assert.equal((await handleInlinePriceSave({ itemId: "a", field: "consumer", value: 1.5 }, d)).status, 400);
  assert.equal((await handleInlinePriceSave({ itemId: "a", field: "consumer" }, d)).status, 400);
  assert.equal((await handleInlinePriceSave(null, d)).status, 400);
  assert.deepEqual(calls, []);
});

test("parseInlinePrice", () => {
  assert.equal(parseInlinePrice("₪1,250"), 1250);
  assert.equal(parseInlinePrice(""), null);
  assert.equal(parseInlinePrice(null), null);
  assert.equal(parseInlinePrice(undefined), undefined);
  assert.equal(parseInlinePrice("abc"), undefined);
  assert.equal(parseInlinePrice(2_000_000), undefined);
});

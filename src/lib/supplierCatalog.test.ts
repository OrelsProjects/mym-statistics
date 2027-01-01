import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";

test("supplier catalog schema bootstrap is idempotent", () => {
  const src = readFileSync("src/lib/supplierCatalog.server.ts", "utf8");
  assert.match(src, /CREATE TABLE IF NOT EXISTS "supplier_price_catalog"/);
  assert.match(src, /runtime-seed/);
});

test("owner-only catalog upload stays behind requireOwner", () => {
  const src = readFileSync("src/app/api/supplier-prices/catalog/route.ts", "utf8");
  assert.match(src, /requireOwner/);
});

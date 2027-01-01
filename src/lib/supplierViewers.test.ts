import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import {
  DEFAULT_SUPPLIER_VIEWER_EMAILS,
  canEditSupplierPrices,
  canOpenPricesPage,
  isSupplierViewerEmail,
  resolvePriceListVisibility,
  supplierViewerEmails,
} from "./supplierViewers";

const RODRIGO = "rodrigo@deepsiam.co.il";
const OWNER = "i0542444505@gmail.com";

test("Rodrigo is a supplier viewer by default, case-insensitive, with no env setup", () => {
  assert.equal(DEFAULT_SUPPLIER_VIEWER_EMAILS.includes(RODRIGO), true);
  assert.equal(isSupplierViewerEmail(RODRIGO, {}), true);
  assert.equal(isSupplierViewerEmail(" Rodrigo@DeepSiam.co.il ", {}), true);
  assert.equal(isSupplierViewerEmail("staff@example.com", {}), false);
  assert.equal(isSupplierViewerEmail("", {}), false);
});

test("SUPPLIER_VIEWER_EMAILS adds viewers without dropping the default", () => {
  const env = { SUPPLIER_VIEWER_EMAILS: " Extra@Example.com, other@example.com " };
  assert.equal(isSupplierViewerEmail("extra@example.com", env), true);
  assert.equal(isSupplierViewerEmail(RODRIGO, env), true);
  assert.deepEqual(supplierViewerEmails(env).includes(RODRIGO), true);
});

test("Rodrigo sees the supplier list and cannot edit; owner can edit", () => {
  const rodrigo = resolvePriceListVisibility({ email: RODRIGO, agent: false, env: {} });
  assert.deepEqual(rodrigo, { owner: false, supplier: true, agent: false });
  assert.equal(canOpenPricesPage(rodrigo), true);
  assert.equal(canEditSupplierPrices(RODRIGO), false);
  assert.equal(canEditSupplierPrices(OWNER), true);
});

test("a normal staff email and an agent still do not see the supplier list", () => {
  const staff = resolvePriceListVisibility({ email: "staff@example.com", agent: false, env: {} });
  const agent = resolvePriceListVisibility({ email: "agent@example.com", agent: true, env: {} });
  assert.deepEqual(staff, { owner: false, supplier: false, agent: false });
  assert.equal(canOpenPricesPage(staff), false);
  assert.deepEqual(agent, { owner: false, supplier: false, agent: true });
  assert.equal(canOpenPricesPage(agent), true);
});

test("a supplier viewer who also has an agent code keeps the agent list too", () => {
  const both = resolvePriceListVisibility({ email: RODRIGO, agent: true, env: {} });
  assert.deepEqual(both, { owner: false, supplier: true, agent: true });
});

test("PUT /api/supplier-prices stays owner-only", () => {
  const src = readFileSync("src/app/api/supplier-prices/route.ts", "utf8");
  assert.match(src, /requireOwner/);
  assert.doesNotMatch(src, /isSupplierViewerEmail|supplierViewer/);
});

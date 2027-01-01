import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import {
  firstPermittedPath,
  isPermission,
  navHrefAllowed,
  resolvePermissionMap,
} from "./permissions";

test("each single grant opens only its own area", () => {
  const supplier = resolvePermissionMap({ grants: ["supplier_prices:view"] });
  assert.equal(supplier["supplier_prices:view"], true);
  assert.equal(supplier.messages, false);
  assert.equal(supplier.activity, false);
  assert.equal(firstPermittedPath(supplier), "/prices?tab=suppliers");

  const messages = resolvePermissionMap({ grants: ["messages"] });
  assert.equal(messages.messages, true);
  assert.equal(messages.activity, false);
  assert.equal(messages["supplier_prices:view"], false);

  const intro = resolvePermissionMap({ grants: ["activity", "activity:intro"] });
  assert.equal(intro.activity, true);
  assert.equal(intro["activity:intro"], true);
  assert.equal(intro["activity:guided"], false);
  assert.equal(intro.messages, false);
});

test("allowlist staff keep messages and activity, and do not get supplier prices by default", () => {
  const staff = resolvePermissionMap({ staff: true });
  assert.equal(staff.messages, true);
  assert.equal(staff.activity, true);
  assert.equal(staff["activity:guided"], true);
  assert.equal(staff["supplier_prices:view"], false);
});

test("a deny turns a staff default off, and a later grant turns it back on", () => {
  const revoked = resolvePermissionMap({ staff: true, denies: ["messages"] });
  assert.equal(revoked.messages, false);
  assert.equal(revoked.activity, true);
  const restored = resolvePermissionMap({ staff: true, grants: ["messages"], denies: [] });
  assert.equal(restored.messages, true);
});

test("owner is always allowed, and unknown permission keys are rejected", () => {
  const owner = resolvePermissionMap({ owner: true });
  assert.equal(owner.messages, true);
  assert.equal(owner["supplier_prices:view"], true);
  assert.equal(isPermission("supplier_prices:view"), true);
  assert.equal(isPermission("admin"), false);
});

test("nav filtering hides staff areas from a limited supplier viewer", () => {
  const map = resolvePermissionMap({ grants: ["supplier_prices:view"] });
  assert.equal(navHrefAllowed("/prices?tab=suppliers", map, false, false), true);
  assert.equal(navHrefAllowed("/messages", map, false, false), false);
  assert.equal(navHrefAllowed("/statistics", map, false, false), false);
  assert.equal(navHrefAllowed("/activity", map, false, false), false);
  assert.equal(navHrefAllowed("/statistics", map, true, false), true);
});

test("schema bootstrap SQL is idempotent and matches the migration", () => {
  const bootstrap = readFileSync("src/lib/permissions.server.ts", "utf8");
  const migration = readFileSync("prisma/migrations/20270101090000_user_permissions/migration.sql", "utf8");
  for (const sql of [
    'CREATE TABLE IF NOT EXISTS "user_permissions"',
    'CREATE TABLE IF NOT EXISTS "user_permission_audit"',
    'CREATE TABLE IF NOT EXISTS "user_permission_denies"',
  ]) {
    assert.match(bootstrap, new RegExp(sql.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    assert.match(migration, new RegExp(sql.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  }
});

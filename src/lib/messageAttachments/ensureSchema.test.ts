import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";

test("schema bootstrap SQL is idempotent and matches the migration", () => {
  const bootstrap = readFileSync("src/lib/messageAttachments/ensureSchema.ts", "utf8");
  const initial = readFileSync("prisma/migrations/20261230160000_message_attachments/migration.sql", "utf8");
  const dataMigration = readFileSync("prisma/migrations/20261230170000_message_attachment_data/migration.sql", "utf8");
  assert.match(initial, /CREATE TABLE IF NOT EXISTS "message_attachments"/);
  for (const sql of [
    'CREATE TABLE IF NOT EXISTS "message_attachments"',
    'ADD COLUMN IF NOT EXISTS "data" BYTEA',
    'CREATE TABLE IF NOT EXISTS "message_attachment_chunks"',
  ]) {
    assert.match(bootstrap, new RegExp(sql.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  }
  assert.match(dataMigration, /ADD COLUMN IF NOT EXISTS "data" BYTEA/);
  assert.match(dataMigration, /CREATE TABLE IF NOT EXISTS "message_attachment_chunks"/);
});

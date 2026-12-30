import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";

test("schema bootstrap SQL is idempotent and matches the migration", () => {
  const bootstrap = readFileSync("src/lib/messageAttachments/ensureSchema.ts", "utf8");
  const migration = readFileSync("prisma/migrations/20261230160000_message_attachments/migration.sql", "utf8");
  for (const sql of [
    'CREATE TABLE IF NOT EXISTS "message_attachments"',
    'ADD COLUMN IF NOT EXISTS "data" BYTEA',
    'CREATE TABLE IF NOT EXISTS "message_attachment_chunks"',
  ]) {
    assert.match(bootstrap, new RegExp(sql.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    assert.match(migration, new RegExp(sql.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  }
});

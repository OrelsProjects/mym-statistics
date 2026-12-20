import { createHash, randomBytes, timingSafeEqual } from "crypto";
import prisma from "@/app/api/_db/db";

export const INGEST_TOKEN_BYTES = 32;
const TOKEN_HASH_HEX_LENGTH = 64;
const DUMMY_TOKEN_HASH = "0".repeat(TOKEN_HASH_HEX_LENGTH);

export type StoredIngestToken = {
  userId: string;
  tokenHash: string;
};

export type IngestTokenStore = {
  replaceTokenHash(userId: string, tokenHash: string): Promise<void>;
  findByTokenHash(tokenHash: string): Promise<StoredIngestToken | null>;
  userExists(userId: string): Promise<boolean>;
};

let tableReady: Promise<void> | null = null;

/**
 * Create `statistics_ingest_tokens` if this deploy has not run the migration yet.
 * Same pattern as `agent_saved_quotes`: Vercel production can serve the feature
 * without a manual `prisma migrate deploy`.
 */
export function ensureStatisticsIngestTokensTable() {
  tableReady ??= (async () => {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "statistics_ingest_tokens" (
        "user_id" TEXT NOT NULL,
        "token_hash" TEXT NOT NULL,
        "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "statistics_ingest_tokens_pkey" PRIMARY KEY ("user_id")
      )`);
    await prisma.$executeRawUnsafe(
      `CREATE UNIQUE INDEX IF NOT EXISTS "statistics_ingest_tokens_token_hash_key" ON "statistics_ingest_tokens"("token_hash")`,
    );
    await prisma.$executeRawUnsafe(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'statistics_ingest_tokens_user_id_fkey'
        ) THEN
          ALTER TABLE "statistics_ingest_tokens"
            ADD CONSTRAINT "statistics_ingest_tokens_user_id_fkey"
            FOREIGN KEY ("user_id") REFERENCES "app_users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
        END IF;
      END $$`);
  })();
  return tableReady;
}

export function generateIngestToken(): string {
  return randomBytes(INGEST_TOKEN_BYTES).toString("hex");
}

export function hashIngestToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export function ingestTokenHashesEqual(left: string, right: string): boolean {
  const a = Buffer.from(left, "utf8");
  const b = Buffer.from(right, "utf8");
  if (a.length !== b.length) {
    timingSafeEqual(a, a);
    return false;
  }
  return timingSafeEqual(a, b);
}

export function createPrismaIngestTokenStore(): IngestTokenStore {
  return {
    async replaceTokenHash(userId, tokenHash) {
      await ensureStatisticsIngestTokensTable();
      await prisma.$executeRaw`
        INSERT INTO "statistics_ingest_tokens" ("user_id", "token_hash", "created_at")
        VALUES (${userId}, ${tokenHash}, CURRENT_TIMESTAMP)
        ON CONFLICT ("user_id") DO UPDATE
        SET "token_hash" = EXCLUDED."token_hash",
            "created_at" = CURRENT_TIMESTAMP`;
    },
    async findByTokenHash(tokenHash) {
      await ensureStatisticsIngestTokensTable();
      const rows = await prisma.$queryRaw<StoredIngestToken[]>`
        SELECT "user_id" AS "userId", "token_hash" AS "tokenHash"
        FROM "statistics_ingest_tokens"
        WHERE "token_hash" = ${tokenHash}
        LIMIT 1`;
      return rows[0] ?? null;
    },
    async userExists(userId) {
      const user = await prisma.appUser.findUnique({
        where: { id: userId },
        select: { id: true },
      });
      return Boolean(user);
    },
  };
}

export async function issueIngestToken(
  userId: string,
  store: IngestTokenStore = createPrismaIngestTokenStore(),
): Promise<string> {
  const token = generateIngestToken();
  await store.replaceTokenHash(userId, hashIngestToken(token));
  return token;
}

/**
 * Hash the presented bearer token and look up the owning app_users.id.
 * Comparison of the stored hash is timing-safe. Unknown tokens return null.
 */
export async function resolveUserIdFromIngestToken(
  token: string,
  store: IngestTokenStore = createPrismaIngestTokenStore(),
): Promise<string | null> {
  if (!token) return null;
  const incomingHash = hashIngestToken(token);
  const row = await store.findByTokenHash(incomingHash);
  const storedHash = row?.tokenHash ?? DUMMY_TOKEN_HASH;
  const hashesMatch = ingestTokenHashesEqual(storedHash, incomingHash);
  if (!row || !hashesMatch) return null;
  if (!(await store.userExists(row.userId))) return null;
  return row.userId;
}

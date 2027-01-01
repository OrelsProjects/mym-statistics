import prisma from "@/app/api/_db/db";
import { SUPPLIERS_LIST_ID } from "@/lib/supplierPriceOverrides";
import type { SimplePriceList } from "@/app/(content)/prices/priceLists";

let ready: Promise<void> | null = null;

/** Create the supplier catalog table on first use. Same production pattern as message attachments. */
export function ensureSupplierCatalogSchema(): Promise<void> {
  if (!ready) {
    ready = bootstrap().catch(error => {
      ready = null;
      throw error;
    });
  }
  return ready;
}

async function bootstrap(): Promise<void> {
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "supplier_price_catalog" (
      "id" TEXT NOT NULL,
      "payload" JSONB NOT NULL,
      "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updated_by" TEXT,
      CONSTRAINT "supplier_price_catalog_pkey" PRIMARY KEY ("id")
    )
  `);
}

function asList(payload: unknown): SimplePriceList | null {
  if (!payload || typeof payload !== "object") return null;
  const row = payload as SimplePriceList;
  if (!Array.isArray(row.groups)) return null;
  return {
    ...row,
    id: SUPPLIERS_LIST_ID,
    kind: "simple",
  };
}

export async function readSupplierCatalog(): Promise<SimplePriceList | null> {
  await ensureSupplierCatalogSchema();
  const rows = await prisma.$queryRaw<{ payload: unknown }[]>`
    SELECT payload FROM supplier_price_catalog WHERE id = ${SUPPLIERS_LIST_ID} LIMIT 1
  `;
  return asList(rows[0]?.payload);
}

export async function writeSupplierCatalog(list: SimplePriceList, updatedBy: string | null): Promise<void> {
  await ensureSupplierCatalogSchema();
  const payload = JSON.stringify({ ...list, id: SUPPLIERS_LIST_ID, kind: "simple" });
  await prisma.$executeRaw`
    INSERT INTO supplier_price_catalog (id, payload, updated_at, updated_by)
    VALUES (${SUPPLIERS_LIST_ID}, ${payload}::jsonb, CURRENT_TIMESTAMP, ${updatedBy})
    ON CONFLICT (id) DO UPDATE SET payload = ${payload}::jsonb, updated_at = CURRENT_TIMESTAMP, updated_by = ${updatedBy}
  `;
}

/**
 * Load the supplier list from Postgres. If the table is empty and the committed JSON is still
 * in this deploy, copy it in once so the preview can prove the DB path before the file is deleted.
 */
export async function loadSupplierCatalog(): Promise<SimplePriceList | null> {
  const existing = await readSupplierCatalog();
  if (existing?.groups?.length) return existing;
  try {
    const seeded = (await import("@/app/(content)/prices/data/suppliers-2026.json")).default as SimplePriceList;
    if (seeded?.groups?.length) {
      await writeSupplierCatalog(seeded, "runtime-seed");
      return asList(seeded);
    }
  } catch {
    /* JSON already removed from the repo */
  }
  return existing;
}

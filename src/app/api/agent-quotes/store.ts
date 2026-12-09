import type { Prisma } from "@prisma/client";
import prisma from "@/app/api/_db/db";
import { requireLinkedAgent } from "@/lib/agentAccount.server";
import { quoteTotal, sanitizeDraft, searchBlob, type SavedDraft, type SavedStatus } from "@/lib/savedQuotes";

const NO_STORE = { "Cache-Control": "no-store" };

let ready: Promise<void> | null = null;

/** Create the table if this deploy has not run the migration yet. */
export function ensureSavedQuotesTable() {
  ready ??= (async () => {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "agent_saved_quotes" (
        "id" TEXT NOT NULL,
        "agent_code" TEXT NOT NULL,
        "status" TEXT NOT NULL DEFAULT 'draft',
        "title" TEXT NOT NULL DEFAULT '',
        "number" TEXT NOT NULL DEFAULT '',
        "client_name" TEXT NOT NULL DEFAULT '',
        "client_phone" TEXT NOT NULL DEFAULT '',
        "client_email" TEXT NOT NULL DEFAULT '',
        "dates" TEXT NOT NULL DEFAULT '',
        "notes" TEXT NOT NULL DEFAULT '',
        "lines" JSONB NOT NULL,
        "agent_name" TEXT NOT NULL DEFAULT '',
        "agent_phone" TEXT NOT NULL DEFAULT '',
        "agent_email" TEXT NOT NULL DEFAULT '',
        "search_text" TEXT NOT NULL DEFAULT '',
        "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "agent_saved_quotes_pkey" PRIMARY KEY ("id")
      )`);
    await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "agent_saved_quotes_agent_code_updated_at_idx" ON "agent_saved_quotes"("agent_code", "updated_at")`);
  })();
  return ready;
}

export async function agentOr401() {
  const agent = await requireLinkedAgent();
  if (!agent) return null;
  await ensureSavedQuotesTable();
  return agent;
}

export function statusOf(v: unknown, fallback: SavedStatus = "draft"): SavedStatus {
  if (v === "saved" || v === "draft") return v;
  return fallback;
}

export function rowData(d: SavedDraft, status: SavedStatus, updatedAt = new Date()) {
  return {
    status,
    title: d.title,
    number: d.number,
    clientName: d.client.name,
    clientPhone: d.client.phone,
    clientEmail: d.client.email,
    dates: d.dates,
    notes: d.notes,
    lines: d.lines as unknown as Prisma.InputJsonValue,
    agentName: d.agent.name,
    agentPhone: d.agent.phone,
    agentEmail: d.agent.email,
    searchText: searchBlob(d, updatedAt.toISOString()),
  };
}

export function toClient(row: {
  id: string;
  status: string;
  title: string;
  number: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  dates: string;
  notes: string;
  lines: unknown;
  agentName: string;
  agentPhone: string;
  agentEmail: string;
  createdAt: Date;
  updatedAt: Date;
}) {
  const draft = sanitizeDraft({
    v: 1,
    number: row.number,
    createdAt: row.createdAt.toISOString(),
    title: row.title,
    client: { name: row.clientName, phone: row.clientPhone, email: row.clientEmail },
    agent: { name: row.agentName, phone: row.agentPhone, email: row.agentEmail },
    dates: row.dates,
    notes: row.notes,
    lines: row.lines,
  });
  const lines = draft?.lines ?? [];
  return {
    id: row.id,
    status: row.status === "saved" ? "saved" : "draft",
    title: row.title,
    number: row.number,
    clientName: row.clientName,
    clientPhone: row.clientPhone,
    dates: row.dates,
    notes: row.notes,
    itemCount: lines.length,
    total: quoteTotal(lines),
    preview: lines.slice(0, 3).map(l => l.name).join(" · "),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    draft,
  };
}

export { NO_STORE };

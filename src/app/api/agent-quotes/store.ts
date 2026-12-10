import type { Prisma } from "@prisma/client";
import prisma from "@/app/api/_db/db";
import { getAgentIdentity, resolveAgentCode } from "@/lib/agentAccount.server";
import { getAgentCodeSession } from "@/lib/agentCodeSession.server";
import { ensureRobinSeed } from "./itemNoteStore";
import { quoteTotal, sanitizeDraft, searchBlob, type SavedDraft, type SavedStatus } from "@/lib/savedQuotes";

export interface QuoteActor {
  /** agent code, or `staff:<email>` for a Google staff session */
  key: string;
  kind: "agent" | "staff";
  name: string;
  phone: string;
  email: string;
}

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
    // כמות משתתפים (10.12.2026): nullable, so older rows and older deploys keep working.
    await prisma.$executeRawUnsafe(`ALTER TABLE "agent_saved_quotes" ADD COLUMN IF NOT EXISTS "participants" INTEGER`);
    await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "agent_saved_quotes_agent_code_updated_at_idx" ON "agent_saved_quotes"("agent_code", "updated_at")`);
  })();
  return ready;
}

/**
 * Who this quote belongs to.
 * Agent-code cookie → that code.
 * Google staff (Itzik and the rest of the team) → staff:<email>, even when no agent code is linked.
 * A Google account linked to an agent code, and not staff → that code.
 */
export async function quoteActor(): Promise<QuoteActor | null> {
  const fromCode = await getAgentCodeSession().catch(() => null);
  if (fromCode) {
    return {
      key: fromCode.code,
      kind: "agent",
      name: fromCode.agentName || fromCode.code,
      phone: fromCode.agentPhone || "",
      email: fromCode.agentEmail || "",
    };
  }
  const id = await getAgentIdentity().catch(() => null);
  if (!id) return null;
  if (id.isStaff && id.email) {
    return { key: `staff:${id.email}`, kind: "staff", name: id.name || "צוות", phone: "", email: id.email };
  }
  const code = await resolveAgentCode(id).catch(() => null);
  if (!code) return null;
  return {
    key: code.code,
    kind: "agent",
    name: code.agentName || code.googleName || code.code,
    phone: code.agentPhone || "",
    email: code.agentEmail || code.googleEmail || id.email,
  };
}

export async function actorOr401() {
  const actor = await quoteActor();
  if (!actor) return null;
  await ensureSavedQuotesTable();
  await ensureRobinSeed();
  return actor;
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
    participants: d.participants,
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
  participants?: number | null;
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
    participants: row.participants ?? null,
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
    participants: row.participants ?? null,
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

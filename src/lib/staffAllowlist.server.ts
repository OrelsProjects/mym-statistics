import prisma from "@/app/api/_db/db";

export function normalizeEmail(email?: string | null): string {
  return (email || "").trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  // Practical check: a single @, local and domain, no spaces. Not a full RFC parser.
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 120;
}

export function ownerEmails(): string[] {
  return (process.env.OWNER_EMAILS || "i0542444505@gmail.com")
    .split(",")
    .map(normalizeEmail)
    .filter(Boolean);
}

export function envStaffEmails(): string[] {
  return (process.env.STAFF_EMAILS || "")
    .split(",")
    .map(normalizeEmail)
    .filter(Boolean);
}

let cache: { at: number; emails: Set<string> } | null = null;
const TTL_MS = 15_000;

export function invalidateStaffAllowlistCache() {
  cache = null;
}

/** OWNER_EMAILS ∪ STAFF_EMAILS (env backup) ∪ staff_allowlist (what Itzik edits). */
export async function staffEmails(): Promise<Set<string>> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.emails;
  const emails = new Set<string>([...ownerEmails(), ...envStaffEmails()]);
  try {
    const rows = await prisma.staffAllowlist.findMany({ select: { email: true } });
    for (const r of rows) {
      const n = normalizeEmail(r.email);
      if (n) emails.add(n);
    }
    cache = { at: Date.now(), emails };
    return emails;
  } catch {
    // If the table is unreachable, keep the owner/env fallback so Itzik is not locked out.
    return emails;
  }
}

export async function isStaffEmail(email?: string | null): Promise<boolean> {
  const n = normalizeEmail(email);
  if (!n) return false;
  return (await staffEmails()).has(n);
}

export function isProtectedEmail(email: string): boolean {
  return ownerEmails().includes(normalizeEmail(email));
}

/** Find an app_users row by email, ignoring case and leftover surrounding spaces. */
export async function findAppUserByEmail(email?: string | null) {
  const n = normalizeEmail(email);
  if (!n) return null;
  const rows = await prisma.$queryRaw<{ id: string }[]>`
    SELECT id FROM app_users WHERE lower(trim(email)) = ${n} LIMIT 1`;
  if (!rows[0]) return null;
  return prisma.appUser.findUnique({ where: { id: rows[0].id } });
}

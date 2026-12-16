import prisma from "@/app/api/_db/db";

export function normalizeEmail(email?: string | null): string {
  return (email || "").trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 120;
}

export function ownerEmails(): string[] {
  return (process.env.OWNER_EMAILS || "i0542444505@gmail.com")
    .split(",")
    .map(normalizeEmail)
    .filter(Boolean);
}

export function isProtectedEmail(email: string): boolean {
  return ownerEmails().includes(normalizeEmail(email));
}

let cache: { at: number; emails: Set<string> } | null = null;
const TTL_MS = 15_000;

export function invalidateMessagesAllowlistCache() {
  cache = null;
}

/** OWNER_EMAILS ∪ messages_allowlist. Pass fresh on sign-in so a grant applies on the next Google login. */
export async function messagesEmails(opts?: { fresh?: boolean }): Promise<Set<string>> {
  if (!opts?.fresh && cache && Date.now() - cache.at < TTL_MS) return cache.emails;
  const emails = new Set<string>(ownerEmails());
  try {
    const rows = await prisma.messagesAllowlist.findMany({ select: { email: true } });
    for (const r of rows) {
      const n = normalizeEmail(r.email);
      if (n) emails.add(n);
    }
    cache = { at: Date.now(), emails };
    return emails;
  } catch {
    return emails;
  }
}

export async function isMessagesEmail(email?: string | null, opts?: { fresh?: boolean }): Promise<boolean> {
  const n = normalizeEmail(email);
  if (!n) return false;
  return (await messagesEmails(opts)).has(n);
}

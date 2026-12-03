/**
 * Contact rules for travel-agent codes: full name, Israeli mobile, and email are required
 * when creating or editing a code. Shared by the admin UI and the API.
 */
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** 05X-XXXXXXX, 05XXXXXXXX, +9725XXXXXXXX, 9725XXXXXXXX (spaces and hyphens allowed). */
export function isIsraeliMobile(raw: string | null | undefined): boolean {
  const s = (raw ?? "").trim().replace(/[\s-]/g, "");
  return /^05\d{8}$/.test(s) || /^\+?9725\d{8}$/.test(s);
}

export function isAgentName(raw: string | null | undefined): boolean {
  const s = (raw ?? "").trim();
  return s.length >= 2 && s.length <= 80;
}

export function isEmail(raw: string | null | undefined): boolean {
  const s = (raw ?? "").trim();
  return s.length > 0 && s.length <= 120 && EMAIL_RE.test(s);
}

export type ContactError = "name" | "phone" | "email";

export function parseRequiredContact(b: {
  agentName?: unknown;
  agentPhone?: unknown;
  agentEmail?: unknown;
}): { ok: true; agentName: string; agentPhone: string; agentEmail: string } | { ok: false; error: ContactError } {
  const agentName = typeof b.agentName === "string" ? b.agentName.trim().slice(0, 80) : "";
  const agentPhone = typeof b.agentPhone === "string" ? b.agentPhone.trim().slice(0, 30) : "";
  const agentEmail = typeof b.agentEmail === "string" ? b.agentEmail.trim().slice(0, 120) : "";
  if (!isAgentName(agentName)) return { ok: false, error: "name" };
  if (!isIsraeliMobile(agentPhone)) return { ok: false, error: "phone" };
  if (!isEmail(agentEmail)) return { ok: false, error: "email" };
  return { ok: true, agentName, agentPhone, agentEmail };
}

export const CONTACT_ERR: Record<ContactError, string> = {
  name: "נא לרשום את השם המלא",
  phone: "נא לרשום טלפון נייד ישראלי תקין, למשל 050-1234567",
  email: "נא לרשום כתובת אימייל תקינה",
};

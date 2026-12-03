import { createHmac, timingSafeEqual } from "crypto";

export const AGENT_SESSION_COOKIE = "agent_session";
export const AGENT_SESSION_TTL_SEC = 180 * 24 * 60 * 60; // 180 days

type Payload = { v: 1; code: string; iat: number; exp: number };

const b64url = (s: string) => Buffer.from(s, "utf8").toString("base64url");
const fromB64url = (s: string) => Buffer.from(s, "base64url").toString("utf8");

function hmac(secret: string, data: string) {
  return createHmac("sha256", secret).update(data).digest("base64url");
}

function safeEqual(a: string, b: string) {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return timingSafeEqual(ba, bb);
}

/** Signed, tamper-evident token that only carries the agent code and expiry. */
export function signAgentSession(code: string, secret: string, now = Date.now(), ttlSec = AGENT_SESSION_TTL_SEC): string {
  const payload: Payload = { v: 1, code, iat: Math.floor(now / 1000), exp: Math.floor(now / 1000) + ttlSec };
  const body = b64url(JSON.stringify(payload));
  return `${body}.${hmac(secret, body)}`;
}

export function verifyAgentSession(token: string, secret: string, now = Date.now()): { code: string } | null {
  if (!token || !secret) return null;
  const dot = token.lastIndexOf(".");
  if (dot < 1) return null;
  const body = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if (!safeEqual(hmac(secret, body), sig)) return null;
  try {
    const p = JSON.parse(fromB64url(body)) as Payload;
    if (p?.v !== 1 || typeof p.code !== "string" || !p.code || typeof p.exp !== "number") return null;
    if (p.exp * 1000 <= now) return null;
    return { code: p.code };
  } catch {
    return null;
  }
}

export function clientIp(headers: { get(name: string): string | null }): string {
  const fwd = headers.get("x-forwarded-for") || headers.get("x-real-ip") || "";
  return fwd.split(",")[0]?.trim() || "unknown";
}

/** In-memory guess limiter: too many failed attempts from one key in the window. */
export function makeAttemptLimiter(limit: number, windowMs: number) {
  const tries = new Map<string, { n: number; at: number }>();
  const count = (key: string) => {
    const now = Date.now();
    const t = tries.get(key);
    if (!t || now - t.at > windowMs) return 0;
    return t.n;
  };
  return {
    /** True if this key has already used up the window (does not increment). */
    blocked(key: string) {
      return count(key) >= limit;
    },
    /** Record a failed guess. Returns true when this key is now over the limit. */
    failed(key: string): boolean {
      const now = Date.now();
      const t = tries.get(key);
      if (!t || now - t.at > windowMs) {
        tries.set(key, { n: 1, at: now });
        return 1 >= limit;
      }
      t.n += 1;
      return t.n >= limit;
    },
    clear(key: string) {
      tries.delete(key);
    },
  };
}

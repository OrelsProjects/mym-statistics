import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  STAFF_SESSION_MAX_AGE_SEC,
  STAFF_SESSION_UPDATE_AGE_SEC,
  nextAuthSecureCookies,
  staffSessionCookie,
} from "./sessionConfig";

test("staff sessions last 30 days and refresh at most once a day", () => {
  assert.equal(STAFF_SESSION_MAX_AGE_SEC, 30 * 24 * 60 * 60);
  assert.equal(STAFF_SESSION_UPDATE_AGE_SEC, 24 * 60 * 60);
});

test("HTTPS / Vercel cookies are Secure, HTTP-only, host-wide, SameSite=Lax, with a 30-day maxAge", () => {
  const cookie = staffSessionCookie({ NEXTAUTH_URL: "https://www.0542444505.com" });
  assert.equal(cookie.name, "__Secure-next-auth.session-token");
  assert.equal(cookie.options.httpOnly, true);
  assert.equal(cookie.options.secure, true);
  assert.equal(cookie.options.sameSite, "lax");
  assert.equal(cookie.options.path, "/");
  assert.equal(cookie.options.maxAge, STAFF_SESSION_MAX_AGE_SEC);
  assert.equal("domain" in cookie.options, false);
});

test("local HTTP keeps the unprefixed NextAuth session cookie name", () => {
  assert.equal(nextAuthSecureCookies({ NEXTAUTH_URL: "http://localhost:3000" }), false);
  const cookie = staffSessionCookie({ NEXTAUTH_URL: "http://localhost:3000" });
  assert.equal(cookie.name, "next-auth.session-token");
  assert.equal(cookie.options.secure, false);
  assert.equal(cookie.options.maxAge, STAFF_SESSION_MAX_AGE_SEC);
});

test("Google sign-in does not force prompt=consent or prompt=select_account", () => {
  const src = readFileSync(new URL("./authOptions.ts", import.meta.url), "utf8");
  const code = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  assert.equal(/\bprompt\s*:/.test(code), false);
  assert.equal(code.includes("select_account"), false);
  assert.equal(code.includes("consent"), false);
  assert.match(src, /staffSessionCookie\(\)/);
  assert.match(src, /STAFF_SESSION_MAX_AGE_SEC/);
});

/** Staff Google sessions stay signed in on this browser for 30 days, sliding while the site is used. */
export const STAFF_SESSION_MAX_AGE_SEC = 30 * 24 * 60 * 60;
/** Refresh the session cookie at most once a day so normal use keeps the 30-day window. */
export const STAFF_SESSION_UPDATE_AGE_SEC = 24 * 60 * 60;

type EnvLike = {
  NEXTAUTH_URL?: string;
  VERCEL?: string;
  NODE_ENV?: string;
};

/**
 * Match NextAuth's secure-cookie decision: HTTPS / Vercel / production get the
 * `__Secure-` prefix. Host-only cookies (no Domain) stay on www.0542444505.com.
 */
export function nextAuthSecureCookies(env: EnvLike = process.env): boolean {
  if (env.NEXTAUTH_URL) return env.NEXTAUTH_URL.startsWith("https://");
  return env.VERCEL === "1" || env.NODE_ENV === "production";
}

/** Persistent NextAuth session cookie: HTTP-only, Secure on HTTPS, Path=/, SameSite=Lax, 30-day maxAge. */
export function staffSessionCookie(env: EnvLike = process.env) {
  const secure = nextAuthSecureCookies(env);
  return {
    name: `${secure ? "__Secure-" : ""}next-auth.session-token`,
    options: {
      httpOnly: true as const,
      sameSite: "lax" as const,
      path: "/",
      secure,
      maxAge: STAFF_SESSION_MAX_AGE_SEC,
    },
  };
}

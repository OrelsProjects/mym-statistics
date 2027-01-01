import { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface SessionUser {
    userId: string;
    webUserId: string;
    emailVerified?: boolean;
    /** Full staff: owner or messages allowlist. */
    staff?: boolean;
    /** Signed-in supplier-pricelist viewer who is not staff. */
    limited?: boolean;
  }

  interface Session {
    user: SessionUser & DefaultSession["user"];
  }
}

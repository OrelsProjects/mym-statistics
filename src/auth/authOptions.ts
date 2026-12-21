import { AuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import AppleProvider from "next-auth/providers/apple";
import { authorize, getSession, signIn } from "./authUtils";
import {
  STAFF_SESSION_MAX_AGE_SEC,
  STAFF_SESSION_UPDATE_AGE_SEC,
  staffSessionCookie,
} from "./sessionConfig";

export const authOptions: AuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_AUTH_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_AUTH_CLIENT_SECRET as string,
      httpOptions: {
        timeout: 10000,
      },
      // Leave Google authorization params unset so an already signed-in browser account can continue.
    }),
    AppleProvider({
      clientId: process.env.APPLE_ID as string,
      clientSecret: process.env.APPLE_SECRET as string,
    }),
    // CredentialsProvider({
    //   // The name to display on the sign in form (e.g. "Sign in with...")
    //   name: "Credentials",
    //   // `credentials` is used to generate a form on the sign in page.
    //   // You can specify which fields should be submitted, by adding keys to the `credentials` object.
    //   // e.g. domain, username, password, 2FA token, etc.
    //   // You can pass any HTML attribute to the <input> tag through the object.
    //   credentials: {
    //     email: { label: "Email", type: "email" },
    //     password: { label: "Password", type: "password" },
    //     displayName: { label: "Display Name", type: "text" },
    //     isSignIn: { label: "Sign In", type: "hidden", value: "true" },
    //     referralCode: { label: "Referred by", type: "text" },
    //   },
    //   authorize: authorize,
    // }),
  ],
  callbacks: {
    // keep Google's "email is verified" flag so agent accounts can only be linked by a verified email
    async jwt({ token, profile }) {
      const verified = (profile as { email_verified?: unknown } | undefined)?.email_verified;
      if (typeof verified === "boolean") (token as Record<string, unknown>).emailVerified = verified;
      return token;
    },
    session: getSession,
    signIn,
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  session: {
    strategy: "jwt",
    maxAge: STAFF_SESSION_MAX_AGE_SEC,
    updateAge: STAFF_SESSION_UPDATE_AGE_SEC,
  },
  jwt: {
    maxAge: STAFF_SESSION_MAX_AGE_SEC,
  },
  cookies: {
    sessionToken: staffSessionCookie(),
  },
  secret: process.env.NEXTAUTH_SECRET,
};

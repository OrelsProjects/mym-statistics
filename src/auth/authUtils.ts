import { Session } from "next-auth";
import { AdapterUser } from "next-auth/adapters";
import { JWT } from "next-auth/jwt";
import prisma from "../app/api/_db/db";
import loggerServer from "../loggerServer";
import { hash } from "bcrypt";
import { cookies } from "next/headers";
import { isOwnerEmail } from "@/app/api/_utils/requireOwner";
import { decideSignIn, staffUserIdForSession, isStaffSession, SIGN_IN_DENIED_PATH } from "./signInAccess";
import { isMessagesEmail } from "@/lib/messagesAllowlist.server";
import { isSupplierViewerEmail } from "@/lib/supplierViewers";
import { InvalidCredentialsError } from "../models/errors/InvalidCredentialsError";
import { UnknownUserError } from "../models/errors/UnknownUserError";
import UserAlreadyExistsError from "../models/errors/UserAlreadyExistsError";

export const authorize = async (
  credentials: any & {
    email: string;
    password: string;
    displayName: string;
    isSignIn: string;
    referralCode: string;
  },
  req: any,
) => {};

export const getSession = async ({
  session,
  token,
  user,
}: {
  session: Session;
  token: JWT;
  user: AdapterUser;
}) => {
  if (session?.user) {
    session.user.webUserId = token.sub!;
    (session.user as { emailVerified?: boolean }).emailVerified = (token as { emailVerified?: boolean }).emailVerified === true;
  }

  const appUser = await prisma.appUser.findFirst({
    where: {
      webUserId: token.sub!,
    },
    select: { id: true, email: true },
  });

  const messagesAdmin =
    (await isMessagesEmail(session.user?.email, { fresh: true })) ||
    (await isMessagesEmail(appUser?.email, { fresh: true }));
  const supplierViewer =
    isSupplierViewerEmail(session.user?.email) || isSupplierViewerEmail(appUser?.email);
  const staff = isStaffSession({
    email: session.user?.email,
    appUserEmail: appUser?.email,
    messagesAdmin,
  });

  return {
    ...session,
    user: {
      ...session.user,
      // owner, messages-allowlisted staff, and listed supplier viewers. Other app_users rows stay unused.
      userId: staffUserIdForSession({
        email: session.user?.email,
        appUserEmail: appUser?.email,
        appUserId: appUser?.id,
        messagesAdmin,
        supplierViewer,
      }),
      staff,
      limited: !staff && supplierViewer,
    },
  };
};

/** The public "כניסת סוכן" button sets this short-lived cookie before the Google round trip. */
const isAgentLogin = () => {
  try {
    return cookies().get("agent_login")?.value === "1";
  } catch {
    return false;
  }
};

/** An existing agent-code record for this email (bound Google email or the email Itzik registered on the code). */
async function hasAgentRecord(email: string) {
  const norm = email.trim().toLowerCase();
  if (!norm) return false;
  const row = await prisma.agentCode.findFirst({
    where: {
      OR: [
        { googleEmail: norm },
        { agentEmail: { equals: norm, mode: "insensitive" } },
      ],
    },
    select: { id: true },
  });
  return !!row;
}

/**
 * NextAuth signIn callback. Returns true to allow, or a URL to deny and show "אין הרשאה".
 * The owner and any email on the messages allowlist are linked as staff. Agents keep a non-staff session.
 * Everyone else is rejected. No app_users rows are deleted, and this never edits another user's row.
 */
export const signIn = async (session: any) => {
  const email = session?.user?.email as string | undefined;
  try {
    const agentLogin = isAgentLogin();
    const messagesAdmin = !!email && (await isMessagesEmail(email, { fresh: true }));
    const supplierViewer = isSupplierViewerEmail(email);
    const agentRecord = !isOwnerEmail(email) && !messagesAdmin && !supplierViewer && !!email && (await hasAgentRecord(email));
    const decision = decideSignIn({ email, agentLogin, agentRecord, messagesAdmin, supplierViewer });
    if (decision === "deny") return SIGN_IN_DENIED_PATH;
    if (decision === "agent") return true;

    // owner, messages-allowlisted admin, or supplier viewer: link or create this email's app_users row so the session can carry a userId
    let userInDB = await prisma.appUser.findFirst({
      where: { webUserId: session.user.id },
    });

    if (!userInDB) {
      const wanted = (email || "").trim().toLowerCase();
      const matches = wanted
        ? await prisma.$queryRaw<{ id: string }[]>`SELECT id FROM app_users WHERE lower(trim(email)) = ${wanted} LIMIT 1`
        : [];
      const existingId = matches[0]?.id;
      if (existingId) {
        try {
          await prisma.appUser.update({
            where: { id: existingId },
            data: {
              webUserId: session.user.id,
              displayName: session.user.name,
              photoURL: session.user.image,
            },
          } as any);
        } catch (e: any) {
          loggerServer.error("Error signing in", session.user.id, { error: e });
        }
      } else {
        await prisma.appUser.create({
          data: {
            id: session.user.id,
            email: session.user.email || "",
            displayName: session.user.name || "",
            webUserId: session.user.id,
            firstName: session.user.name ? session.user.name.split(" ")[0] : "",
            lastName: session.user.name ? session.user.name.split(" ")[1] : "",
            number: "",
            gender: "",
            isActive: true,
          },
        });
      }
    }

    return true;
  } catch (e: any) {
    loggerServer.error("Error signing in", session?.user?.id, { error: e });
    // never lock the owner out because of a later error; anyone else stays denied
    return isOwnerEmail(email) ? true : SIGN_IN_DENIED_PATH;
  }
};

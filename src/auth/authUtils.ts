import { Session } from "next-auth";
import { AdapterUser } from "next-auth/adapters";
import { JWT } from "next-auth/jwt";
import prisma from "../app/api/_db/db";
import loggerServer from "../loggerServer";
import { hash } from "bcrypt";
import { cookies } from "next/headers";
import { InvalidCredentialsError } from "../models/errors/InvalidCredentialsError";
import { UnknownUserError } from "../models/errors/UnknownUserError";
import UserAlreadyExistsError from "../models/errors/UserAlreadyExistsError";
import { findAppUserByEmail, isStaffEmail } from "../lib/staffAllowlist.server";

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
  });

  // Only allowlisted emails keep staff access (session.user.userId). Rows are never deleted.
  const allowed = appUser ? await isStaffEmail(appUser.email) : false;

  return {
    ...session,
    user: {
      ...session.user,
      userId: allowed ? appUser?.id : undefined,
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

export const signIn = async (session: any) => {
  try {
    const email = session?.user?.email || "";
    const allowed = await isStaffEmail(email);
    const agent = isAgentLogin();

    // Agent sign-in from the public circle never creates or links an app_users row.
    if (agent) {
      return true;
    }

    if (!allowed) {
      // Close open staff sign-up: no new app_users, and no staff session.
      return "/no-access";
    }

    const userInDB = await prisma.appUser.findFirst({
      where: {
        webUserId: session.user.id,
      },
    });

    if (!userInDB) {
      const oldUser = await findAppUserByEmail(email);
      if (oldUser && oldUser.webUserId !== session.user.id) {
        try {
          await prisma.appUser.update({
            where: {
              id: oldUser.id,
            },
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
            email: email,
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
    loggerServer.error("Error signing in", session.user.id, { error: e });
    return false;
  }
};

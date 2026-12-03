import "server-only";
import { cookies } from "next/headers";
import prisma from "@/app/api/_db/db";
import { normCode } from "@/lib/catalogPrices/server";
import { AGENT_SESSION_COOKIE, AGENT_SESSION_TTL_SEC, signAgentSession, verifyAgentSession } from "./agentCodeSession";
import type { AgentCode } from "@prisma/client";

function secret() {
  const s = process.env.NEXTAUTH_SECRET;
  if (!s) throw new Error("missing auth secret");
  return s;
}

export function readAgentSessionToken(): string | null {
  return cookies().get(AGENT_SESSION_COOKIE)?.value ?? null;
}

export async function getAgentCodeSession(): Promise<AgentCode | null> {
  const raw = readAgentSessionToken();
  if (!raw) return null;
  let parsed: { code: string } | null;
  try {
    parsed = verifyAgentSession(raw, secret());
  } catch {
    return null;
  }
  if (!parsed) return null;
  try {
    return await prisma.agentCode.findUnique({ where: { code: parsed.code } });
  } catch {
    return null;
  }
}

export function agentSessionCookie(code: string) {
  const token = signAgentSession(normCode(code), secret());
  return {
    name: AGENT_SESSION_COOKIE,
    value: token,
    options: {
      httpOnly: true,
      secure: process.env.VERCEL === "1",
      sameSite: "lax" as const,
      path: "/",
      maxAge: AGENT_SESSION_TTL_SEC,
    },
  };
}

export function clearAgentSessionCookie() {
  return {
    name: AGENT_SESSION_COOKIE,
    value: "",
    options: {
      httpOnly: true,
      secure: process.env.VERCEL === "1",
      sameSite: "lax" as const,
      path: "/",
      maxAge: 0,
    },
  };
}

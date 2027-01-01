import type React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/auth/authOptions";
import prisma from "@/app/api/_db/db";
import { can } from "@/lib/permissions.server";
import { firstPermittedPath } from "@/lib/permissions";
import { permissionsForEmail } from "@/lib/permissions.server";

export const metadata: Metadata = { title: "פעילות" };
export const dynamic = "force-dynamic";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions).catch(() => null);
  if (!session?.user) redirect("/login");
  const userId = session.user.userId;
  const appUser = userId
    ? await prisma.appUser.findUnique({ where: { id: userId }, select: { email: true } }).catch(() => null)
    : null;
  const email = appUser?.email || session.user.email;
  if (!(await can(email, "activity")) && !(await can(session.user.email, "activity"))) {
    const map = await permissionsForEmail(email || session.user.email);
    redirect(firstPermittedPath(map));
  }
  return children;
}

import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import prisma from "@/app/api/_db/db";
import { authOptions } from "@/auth/authOptions";
import { isOwnerEmail } from "@/app/api/_utils/requireOwner";
import { isMessagesEmail } from "@/lib/messagesAllowlist.server";
import { firstPermittedPath } from "@/lib/permissions";
import { permissionsForEmail } from "@/lib/permissions.server";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = session.user.userId;
  const appUser = userId
    ? await prisma.appUser.findUnique({ where: { id: userId }, select: { email: true } })
    : null;
  const email = (appUser?.email || session.user.email || "").trim().toLowerCase();
  const owner = isOwnerEmail(email) || isOwnerEmail(session.user.email);
  const staff = owner || (await isMessagesEmail(email, { fresh: true })) || (await isMessagesEmail(session.user.email, { fresh: true }));
  const permissions = await permissionsForEmail(email || session.user.email);
  return NextResponse.json(
    {
      email,
      owner,
      staff,
      permissions,
      home: owner || staff ? "/messages" : firstPermittedPath(permissions),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

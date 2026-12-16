import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/auth/authOptions";
import prisma from "@/app/api/_db/db";
import { isMessagesEmail } from "@/lib/messagesAllowlist.server";
import { MessagesNoAccess } from "@/components/messages/MessagesNoAccess";
import MessagePage from "./MessagesApp";

export const dynamic = "force-dynamic";

export default async function MessagesGate() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");
  const fromSession = session.user.email;
  const appUser = session.user.userId
    ? await prisma.appUser.findUnique({ where: { id: session.user.userId }, select: { email: true } })
    : null;
  const allowed =
    (await isMessagesEmail(fromSession, { fresh: true })) ||
    (await isMessagesEmail(appUser?.email, { fresh: true }));
  if (!allowed) return <MessagesNoAccess />;
  return <MessagePage />;
}

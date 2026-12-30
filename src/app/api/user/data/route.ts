import { getServerSession } from "next-auth";
import { NextRequest, NextResponse } from "next/server";
import { authOptions } from "@/auth/authOptions";
import Logger from "@/loggerServer";
import prisma from "@/app/api/_db/db";
import { MessageWithNestedFolders } from "@/models/message";
import { isMessagesEmail } from "@/lib/messagesAllowlist.server";
import { ensureCancellationMessage } from "@/lib/ensureCancellationMessage";
import { attachmentsInclude, serializeAttachments } from "@/lib/messageAttachments/db";
import { ensureMessageAttachmentsSchema } from "@/lib/messageAttachments/ensureSchema";

export async function GET(req: NextRequest): Promise<any> {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const fromSession = session.user?.email;
  const appUser = session.user?.userId
    ? await prisma.appUser.findUnique({ where: { id: session.user.userId }, select: { email: true } })
    : null;
  if (
    !(await isMessagesEmail(fromSession, { fresh: true })) &&
    !(await isMessagesEmail(appUser?.email, { fresh: true }))
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    await ensureCancellationMessage(session.user?.userId);
    await ensureMessageAttachmentsSchema();
    const userMessagesRaw = await prisma.message.findMany({
        where: {
          appUser: {
            // id: "aec62020-877f-4f18-b9c2-3d767791d46b",
            webUserId: session.user?.webUserId,
          },
          isActive: true,
        },
        include: {
          messagesInFolder: {
            include: {
              folder: true,
            },
          },
          ...attachmentsInclude,
        },
      });

    // remove folders that are not active
    const userMessages: MessageWithNestedFolders[] = userMessagesRaw.map(message => ({
      ...message,
      messagesInFolder: message.messagesInFolder.filter(
        messageInFolder => messageInFolder.folder?.isActive,
      ),
      attachments: serializeAttachments(message.attachments),
    }));

    const userFolders = await prisma.folder.findMany({
      where: {
        appUser: {
          // id: "aec62020-877f-4f18-b9c2-3d767791d46b",
          webUserId: session.user?.webUserId,
        },
        isActive: true,
      },
    });
    return NextResponse.json(
      { data: userMessages, folders: userFolders },
      { status: 200 },
    );
  } catch (error: any) {
    Logger.error(
      "Error getting user messages",
      session.user?.userId || "unknown",
      {
        error,
      },
    );
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

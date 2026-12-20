import prisma from "@/app/api/_db/db";
import type {
  CallInsert,
  IngestStore,
  SentInsert,
  StoredCall,
  StoredMessage,
  StoredSent,
} from "./ingestEvents";

const CALL_SELECT = {
  id: true,
  userId: true,
  number: true,
  startDate: true,
  endDate: true,
  actualEndDate: true,
  type: true,
  isAnswered: true,
  contactName: true,
  isActive: true,
  oldPhoneCallId: true,
} as const;

const CALL_LOOKUP_WINDOW_MS = 24 * 60 * 60 * 1000;

function toStoredCall(row: StoredCall): StoredCall {
  return row;
}

export function createPrismaIngestStore(): IngestStore {
  return {
    async findUserById(id) {
      return prisma.appUser.findUnique({
        where: { id },
        select: { id: true, email: true },
      });
    },
    async findUserByEmail(email) {
      return prisma.appUser.findFirst({
        where: { email: { equals: email, mode: "insensitive" } },
        select: { id: true, email: true },
      });
    },
    async findCallById(id) {
      const row = await prisma.phoneCall.findUnique({
        where: { id },
        select: CALL_SELECT,
      });
      return row ? toStoredCall(row) : null;
    },
    async findCallByUnique(userId, number, startDate) {
      const row = await prisma.phoneCall.findUnique({
        where: {
          userId_number_startDate: { userId, number, startDate },
        },
        select: CALL_SELECT,
      });
      return row ? toStoredCall(row) : null;
    },
    async findCallByOldId(userId, oldPhoneCallId) {
      const row = await prisma.phoneCall.findFirst({
        where: { userId, oldPhoneCallId },
        select: CALL_SELECT,
        orderBy: { startDate: "desc" },
      });
      return row ? toStoredCall(row) : null;
    },
    async findCallsForUserAround(userId, around) {
      const from = new Date(around.getTime() - CALL_LOOKUP_WINDOW_MS);
      const to = new Date(around.getTime() + CALL_LOOKUP_WINDOW_MS);
      const rows = await prisma.phoneCall.findMany({
        where: {
          userId,
          startDate: { gte: from, lte: to },
        },
        select: CALL_SELECT,
        orderBy: { startDate: "desc" },
        take: 500,
      });
      return rows.map(toStoredCall);
    },
    async createCall(data: CallInsert) {
      const row = await prisma.phoneCall.create({
        data,
        select: CALL_SELECT,
      });
      return toStoredCall(row);
    },
    async updateCallEnd(id, data) {
      const row = await prisma.phoneCall.update({
        where: { id },
        data: {
          endDate: data.endDate,
          actualEndDate: data.actualEndDate,
        },
        select: CALL_SELECT,
      });
      return toStoredCall(row);
    },
    async findMessageById(id) {
      return prisma.message.findUnique({
        where: { id },
        select: { id: true, userId: true, title: true },
      });
    },
    async findActiveMessagesByTitle(userId, title) {
      const rows = await prisma.message.findMany({
        where: {
          userId,
          isActive: true,
          title: { equals: title, mode: "insensitive" },
        },
        select: { id: true, userId: true, title: true },
      });
      return rows as StoredMessage[];
    },
    async findSentById(id) {
      return prisma.messageSent.findUnique({
        where: { id },
        select: {
          id: true,
          messageId: true,
          phoneCallId: true,
          sentAt: true,
          isActive: true,
        },
      });
    },
    async findSentDuplicate(messageId, phoneCallId, sentAt) {
      return prisma.messageSent.findFirst({
        where: { messageId, phoneCallId, sentAt },
        select: {
          id: true,
          messageId: true,
          phoneCallId: true,
          sentAt: true,
          isActive: true,
        },
      });
    },
    async createSent(data: SentInsert) {
      const row = await prisma.messageSent.create({
        data,
        select: {
          id: true,
          messageId: true,
          phoneCallId: true,
          sentAt: true,
          isActive: true,
        },
      });
      return row as StoredSent;
    },
    async incrementMessageTimesUsed(messageId) {
      await prisma.message.update({
        where: { id: messageId },
        data: { timesUsed: { increment: 1 } },
      });
    },
  };
}

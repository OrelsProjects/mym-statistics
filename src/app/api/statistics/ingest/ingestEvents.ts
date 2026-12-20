import { randomUUID } from "crypto";
import { Prisma } from "@prisma/client";
import { normalizePhoneNumber } from "@/lib/utils/unhandledCalls";
import type {
  ParsedCallEvent,
  ParsedIngestBody,
  ParsedMessageEvent,
} from "./parseIngest";

export type IngestUser = {
  id: string;
  email: string;
};

export type StoredCall = {
  id: string;
  userId: string;
  number: string;
  startDate: Date;
  endDate: Date | null;
  actualEndDate: Date | null;
  type: string;
  isAnswered: boolean;
  contactName: string;
  isActive: boolean;
  oldPhoneCallId: string | null;
};

export type StoredMessage = {
  id: string;
  userId: string;
  title: string;
};

export type StoredSent = {
  id: string;
  messageId: string;
  phoneCallId: string;
  sentAt: Date | null;
  isActive: boolean;
};

export type CallInsert = {
  id: string;
  oldPhoneCallId: string | null;
  number: string;
  startDate: Date;
  endDate: Date | null;
  actualEndDate: Date | null;
  type: string;
  isAnswered: boolean;
  userId: string;
  isActive: boolean;
  contactName: string;
};

export type SentInsert = {
  id: string;
  sentAt: Date;
  messageId: string;
  phoneCallId: string;
  isActive: boolean;
};

export type IngestStore = {
  findUserById(id: string): Promise<IngestUser | null>;
  findUserByEmail(email: string): Promise<IngestUser | null>;
  findCallById(id: string): Promise<StoredCall | null>;
  findCallByUnique(
    userId: string,
    number: string,
    startDate: Date,
  ): Promise<StoredCall | null>;
  findCallByOldId(
    userId: string,
    oldPhoneCallId: string,
  ): Promise<StoredCall | null>;
  findCallsForUserAround(
    userId: string,
    around: Date,
  ): Promise<StoredCall[]>;
  createCall(data: CallInsert): Promise<StoredCall>;
  updateCallEnd(
    id: string,
    data: { endDate: Date | null; actualEndDate: Date | null },
  ): Promise<StoredCall>;
  findMessageById(id: string): Promise<StoredMessage | null>;
  findActiveMessagesByTitle(
    userId: string,
    title: string,
  ): Promise<StoredMessage[]>;
  findSentById(id: string): Promise<StoredSent | null>;
  findSentDuplicate(
    messageId: string,
    phoneCallId: string,
    sentAt: Date,
  ): Promise<StoredSent | null>;
  createSent(data: SentInsert): Promise<StoredSent>;
  incrementMessageTimesUsed(messageId: string): Promise<void>;
};

export type IngestItemResult = {
  id: string;
  status: "inserted" | "duplicate";
};

export type IngestResult = {
  userId: string;
  calls: {
    inserted: number;
    duplicates: number;
    items: IngestItemResult[];
  };
  messagesSent: {
    inserted: number;
    duplicates: number;
    items: IngestItemResult[];
  };
};

export class IngestError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "IngestError";
    this.status = status;
  }
}

function isUniqueConflict(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

function sameInstant(a: Date, b: Date): boolean {
  return a.getTime() === b.getTime();
}

function numbersMatch(a: string, b: string): boolean {
  if (a === b) return true;
  const left = normalizePhoneNumber(a);
  const right = normalizePhoneNumber(b);
  return Boolean(left) && left === right;
}

export async function resolveIngestUser(
  store: IngestStore,
  authUserId: string,
  body: ParsedIngestBody,
): Promise<IngestUser> {
  const authUser = await store.findUserById(authUserId);
  if (!authUser) {
    throw new IngestError("Unauthorized", 401);
  }

  if (body.userId && body.userId !== authUser.id) {
    const requested = await store.findUserById(body.userId);
    if (!requested || requested.id !== authUser.id) {
      throw new IngestError("Forbidden", 403);
    }
  }

  if (body.email && body.email !== authUser.email.trim().toLowerCase()) {
    const requested = await store.findUserByEmail(body.email);
    if (!requested || requested.id !== authUser.id) {
      throw new IngestError("Forbidden", 403);
    }
  }

  return authUser;
}

async function findExistingCall(
  store: IngestStore,
  userId: string,
  event: ParsedCallEvent,
): Promise<StoredCall | null> {
  if (event.id) {
    const byId = await store.findCallById(event.id);
    if (byId) {
      if (byId.userId !== userId) {
        throw new IngestError("Call id belongs to another user", 409);
      }
      return byId;
    }
  }

  if (event.idempotencyKey) {
    const byKey = await store.findCallByOldId(userId, event.idempotencyKey);
    if (byKey) return byKey;
  }

  const exact = await store.findCallByUnique(userId, event.number, event.startDate);
  if (exact) return exact;

  const nearby = await store.findCallsForUserAround(userId, event.startDate);
  return (
    nearby.find(
      call =>
        call.userId === userId &&
        sameInstant(call.startDate, event.startDate) &&
        numbersMatch(call.number, event.number),
    ) ?? null
  );
}

async function ingestCall(
  store: IngestStore,
  userId: string,
  event: ParsedCallEvent,
): Promise<IngestItemResult> {
  const existing = await findExistingCall(store, userId, event);
  if (existing) {
    if (!existing.endDate && event.endDate) {
      await store.updateCallEnd(existing.id, {
        endDate: event.endDate,
        actualEndDate: event.actualEndDate,
      });
    }
    return { id: existing.id, status: "duplicate" };
  }

  const data: CallInsert = {
    id: event.id ?? randomUUID(),
    oldPhoneCallId: event.idempotencyKey ?? null,
    number: event.number,
    startDate: event.startDate,
    endDate: event.endDate,
    actualEndDate: event.actualEndDate,
    type: event.type,
    isAnswered: event.isAnswered,
    userId,
    isActive: event.isActive,
    contactName: event.contactName,
  };

  try {
    const created = await store.createCall(data);
    return { id: created.id, status: "inserted" };
  } catch (error) {
    if (!isUniqueConflict(error)) throw error;
    const raced =
      (await store.findCallByUnique(userId, event.number, event.startDate)) ??
      (event.id ? await store.findCallById(event.id) : null);
    if (raced && raced.userId === userId) {
      return { id: raced.id, status: "duplicate" };
    }
    throw error;
  }
}

async function resolveMessageTemplate(
  store: IngestStore,
  userId: string,
  event: ParsedMessageEvent,
  index: number,
): Promise<StoredMessage> {
  if (event.messageId) {
    const byId = await store.findMessageById(event.messageId);
    if (byId && byId.userId === userId) return byId;
  }

  if (event.title) {
    const matches = await store.findActiveMessagesByTitle(userId, event.title);
    if (matches.length === 1) return matches[0];
    if (matches.length > 1) {
      throw new IngestError(
        `messagesSent[${index}] title matches more than one template`,
        400,
      );
    }
  }

  throw new IngestError(
    `messagesSent[${index}] template was not found`,
    400,
  );
}

async function resolvePhoneCallForMessage(
  store: IngestStore,
  userId: string,
  event: ParsedMessageEvent,
  index: number,
): Promise<StoredCall> {
  if (event.phoneCallId) {
    const byId = await store.findCallById(event.phoneCallId);
    if (!byId || byId.userId !== userId) {
      throw new IngestError(
        `messagesSent[${index}] phone call was not found`,
        400,
      );
    }
    return byId;
  }

  if (event.number && event.callStartDate) {
    const exact = await store.findCallByUnique(
      userId,
      event.number,
      event.callStartDate,
    );
    if (exact) return exact;
    const nearby = await store.findCallsForUserAround(userId, event.callStartDate);
    const match = nearby.find(
      call =>
        sameInstant(call.startDate, event.callStartDate!) &&
        numbersMatch(call.number, event.number!),
    );
    if (match) return match;
  }

  if (event.number) {
    const nearby = await store.findCallsForUserAround(userId, event.sentAt);
    const candidates = nearby
      .filter(
        call =>
          call.userId === userId &&
          numbersMatch(call.number, event.number!) &&
          call.startDate.getTime() <= event.sentAt.getTime() + 60_000,
      )
      .sort((a, b) => b.startDate.getTime() - a.startDate.getTime());
    if (candidates[0]) return candidates[0];
  }

  throw new IngestError(
    `messagesSent[${index}] phone call was not found`,
    400,
  );
}

async function ingestMessage(
  store: IngestStore,
  userId: string,
  event: ParsedMessageEvent,
  index: number,
): Promise<IngestItemResult> {
  if (event.id) {
    const existingById = await store.findSentById(event.id);
    if (existingById) {
      return { id: existingById.id, status: "duplicate" };
    }
  }

  const template = await resolveMessageTemplate(store, userId, event, index);
  const call = await resolvePhoneCallForMessage(store, userId, event, index);

  const duplicate = await store.findSentDuplicate(
    template.id,
    call.id,
    event.sentAt,
  );
  if (duplicate) {
    return { id: duplicate.id, status: "duplicate" };
  }

  const data: SentInsert = {
    id: event.id ?? randomUUID(),
    sentAt: event.sentAt,
    messageId: template.id,
    phoneCallId: call.id,
    isActive: event.isActive,
  };

  try {
    const created = await store.createSent(data);
    await store.incrementMessageTimesUsed(template.id);
    return { id: created.id, status: "inserted" };
  } catch (error) {
    if (!isUniqueConflict(error)) throw error;
    const raced =
      (event.id ? await store.findSentById(event.id) : null) ??
      (await store.findSentDuplicate(template.id, call.id, event.sentAt));
    if (raced) return { id: raced.id, status: "duplicate" };
    throw error;
  }
}

function summarize(items: IngestItemResult[]) {
  return {
    inserted: items.filter(item => item.status === "inserted").length,
    duplicates: items.filter(item => item.status === "duplicate").length,
    items,
  };
}

export async function ingestStatisticsEvents(
  store: IngestStore,
  authUserId: string,
  body: ParsedIngestBody,
): Promise<IngestResult> {
  const user = await resolveIngestUser(store, authUserId, body);

  const callItems: IngestItemResult[] = [];
  for (const event of body.calls) {
    callItems.push(await ingestCall(store, user.id, event));
  }

  const messageItems: IngestItemResult[] = [];
  for (let i = 0; i < body.messagesSent.length; i++) {
    messageItems.push(
      await ingestMessage(store, user.id, body.messagesSent[i], i),
    );
  }

  return {
    userId: user.id,
    calls: summarize(callItems),
    messagesSent: summarize(messageItems),
  };
}

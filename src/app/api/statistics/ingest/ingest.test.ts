import assert from "node:assert/strict";
import test from "node:test";
import { NextRequest, NextResponse } from "next/server";
import { Session } from "next-auth";
import { parseIngestBody, parseIngestDate } from "./parseIngest";
import {
  ingestStatisticsEvents,
  type CallInsert,
  type IngestStore,
  type IngestUser,
  type SentInsert,
  type StoredCall,
  type StoredMessage,
  type StoredSent,
} from "./ingestEvents";
import { handleStatisticsIngest } from "./handleIngest";

const USER: IngestUser = { id: "user-1", email: "owner@example.com" };
const OTHER: IngestUser = { id: "user-2", email: "other@example.com" };
const START = new Date("2026-12-20T08:00:00.000Z");
const END = new Date("2026-12-20T08:01:30.000Z");
const SENT = new Date("2026-12-20T08:02:00.000Z");

function cookieSession(userId: string): Session {
  return {
    expires: new Date(Date.now() + 60_000).toISOString(),
    user: { userId, name: "Owner" },
  } as Session;
}

function jsonRequest(body: unknown): NextRequest {
  return new NextRequest("http://localhost/api/statistics/ingest", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

class MemoryStore implements IngestStore {
  users = new Map<string, IngestUser>([
    [USER.id, USER],
    [OTHER.id, OTHER],
  ]);
  calls: StoredCall[] = [];
  messages: StoredMessage[] = [
    { id: "tmpl-1", userId: USER.id, title: "On my way" },
    { id: "tmpl-2", userId: USER.id, title: "Duplicate title" },
    { id: "tmpl-3", userId: USER.id, title: "Duplicate title" },
    { id: "tmpl-other", userId: OTHER.id, title: "On my way" },
  ];
  sent: StoredSent[] = [];
  timesUsed = new Map<string, number>([
    ["tmpl-1", 0],
    ["tmpl-2", 0],
    ["tmpl-3", 0],
  ]);
  createdCalls: CallInsert[] = [];
  createdSent: SentInsert[] = [];

  async findUserById(id: string) {
    return this.users.get(id) ?? null;
  }
  async findUserByEmail(email: string) {
    const needle = email.trim().toLowerCase();
    for (const user of Array.from(this.users.values())) {
      if (user.email.toLowerCase() === needle) return user;
    }
    return null;
  }
  async findCallById(id: string) {
    return this.calls.find(call => call.id === id) ?? null;
  }
  async findCallByUnique(userId: string, number: string, startDate: Date) {
    return (
      this.calls.find(
        call =>
          call.userId === userId &&
          call.number === number &&
          call.startDate.getTime() === startDate.getTime(),
      ) ?? null
    );
  }
  async findCallByOldId(userId: string, oldPhoneCallId: string) {
    return (
      this.calls.find(
        call => call.userId === userId && call.oldPhoneCallId === oldPhoneCallId,
      ) ?? null
    );
  }
  async findCallsForUserAround(userId: string) {
    return this.calls.filter(call => call.userId === userId);
  }
  async createCall(data: CallInsert) {
    if (this.calls.some(call => call.id === data.id)) {
      const error = new Error("unique") as Error & { code: string };
      throw error;
    }
    const stored: StoredCall = { ...data };
    this.calls.push(stored);
    this.createdCalls.push(data);
    return stored;
  }
  async updateCallEnd(
    id: string,
    data: { endDate: Date | null; actualEndDate: Date | null },
  ) {
    const call = this.calls.find(row => row.id === id);
    if (!call) throw new Error("missing call");
    call.endDate = data.endDate;
    call.actualEndDate = data.actualEndDate;
    return call;
  }
  async findMessageById(id: string) {
    return this.messages.find(message => message.id === id) ?? null;
  }
  async findActiveMessagesByTitle(userId: string, title: string) {
    const needle = title.trim().toLowerCase();
    return this.messages.filter(
      message =>
        message.userId === userId && message.title.toLowerCase() === needle,
    );
  }
  async findSentById(id: string) {
    return this.sent.find(row => row.id === id) ?? null;
  }
  async findSentDuplicate(messageId: string, phoneCallId: string, sentAt: Date) {
    return (
      this.sent.find(
        row =>
          row.messageId === messageId &&
          row.phoneCallId === phoneCallId &&
          row.sentAt?.getTime() === sentAt.getTime(),
      ) ?? null
    );
  }
  async createSent(data: SentInsert) {
    const stored: StoredSent = { ...data };
    this.sent.push(stored);
    this.createdSent.push(data);
    return stored;
  }
  async incrementMessageTimesUsed(messageId: string) {
    this.timesUsed.set(messageId, (this.timesUsed.get(messageId) ?? 0) + 1);
  }
}

test("parseIngestDate accepts ISO, epoch ms and epoch seconds", () => {
  assert.equal(
    parseIngestDate("2026-12-20T08:00:00.000Z")?.toISOString(),
    START.toISOString(),
  );
  assert.equal(parseIngestDate(START.getTime())?.getTime(), START.getTime());
  assert.equal(
    parseIngestDate(Math.floor(START.getTime() / 1000))?.getTime(),
    START.getTime(),
  );
  assert.equal(parseIngestDate("not-a-date"), null);
});

test("parseIngestBody accepts a wrapped batch with snake_case call fields", () => {
  const parsed = parseIngestBody({
    email: "Owner@Example.com",
    calls: [
      {
        phone_number: "054-244 4505",
        contact_name: " Dana ",
        call_type: "missed",
        start_date: START.toISOString(),
        duration_seconds: 90,
        idempotency_key: "android-call-1",
      },
    ],
    messages_sent: {
      template_title: "On my way",
      phone_number: "0542444505",
      sent_at: SENT.toISOString(),
    },
  });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(parsed.value.email, "owner@example.com");
  assert.equal(parsed.value.calls[0].number, "0542444505");
  assert.equal(parsed.value.calls[0].type, "MISSED");
  assert.equal(parsed.value.calls[0].isAnswered, false);
  assert.equal(parsed.value.calls[0].contactName, "Dana");
  assert.equal(parsed.value.calls[0].endDate?.toISOString(), END.toISOString());
  assert.equal(parsed.value.calls[0].idempotencyKey, "android-call-1");
  assert.equal(parsed.value.messagesSent[0].title, "On my way");
  assert.equal(parsed.value.messagesSent[0].number, "0542444505");
});

test("parseIngestBody accepts a single call object and a raw array", () => {
  const single = parseIngestBody({
    number: "+972542444505",
    type: "OUTGOING",
    startDate: START.toISOString(),
    isAnswered: true,
  });
  assert.equal(single.ok, true);
  if (single.ok) {
    assert.equal(single.value.calls.length, 1);
    assert.equal(single.value.calls[0].number, "+972542444505");
  }

  const batch = parseIngestBody([
    {
      number: "0500000000",
      type: "INCOMING",
      startDate: START.toISOString(),
    },
    {
      messageId: "tmpl-1",
      number: "0500000000",
      sentAt: SENT.toISOString(),
    },
  ]);
  assert.equal(batch.ok, true);
  if (batch.ok) {
    assert.equal(batch.value.calls.length, 1);
    assert.equal(batch.value.messagesSent.length, 1);
  }
});

test("parseIngestBody rejects missing required fields", () => {
  assert.equal(parseIngestBody({}).ok, false);
  assert.equal(parseIngestBody({ calls: [{ type: "INCOMING" }] }).ok, false);
  assert.equal(
    parseIngestBody({
      calls: [{ number: "050", startDate: START.toISOString() }],
    }).ok,
    false,
  );
  assert.equal(
    parseIngestBody({
      messagesSent: [{ title: "On my way", number: "050" }],
    }).ok,
    false,
  );
  assert.equal(
    parseIngestBody({
      messagesSent: [{ sentAt: SENT.toISOString(), number: "050" }],
    }).ok,
    false,
  );
});

test("ingest maps a completed call onto phone_calls columns", async () => {
  const store = new MemoryStore();
  const parsed = parseIngestBody({
    calls: {
      id: "call-1",
      number: "0542444505",
      contactName: "Dana",
      type: "INCOMING",
      isAnswered: true,
      startDate: START.toISOString(),
      endDate: END.toISOString(),
    },
  });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;

  const result = await ingestStatisticsEvents(store, USER.id, parsed.value);
  assert.equal(result.calls.inserted, 1);
  assert.equal(store.createdCalls.length, 1);
  assert.deepEqual(store.createdCalls[0], {
    id: "call-1",
    oldPhoneCallId: null,
    number: "0542444505",
    startDate: START,
    endDate: END,
    actualEndDate: END,
    type: "INCOMING",
    isAnswered: true,
    userId: USER.id,
    isActive: true,
    contactName: "Dana",
  });
});

test("retrying the same call is idempotent by user + number + startDate", async () => {
  const store = new MemoryStore();
  const parsed = parseIngestBody({
    number: "0542444505",
    type: "MISSED",
    startDate: START.toISOString(),
  });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;

  const first = await ingestStatisticsEvents(store, USER.id, parsed.value);
  const second = await ingestStatisticsEvents(store, USER.id, parsed.value);
  assert.equal(first.calls.inserted, 1);
  assert.equal(second.calls.duplicates, 1);
  assert.equal(second.calls.items[0].id, first.calls.items[0].id);
  assert.equal(store.calls.length, 1);
});

test("retrying a call with the same idempotency key does not insert again", async () => {
  const store = new MemoryStore();
  const firstBody = parseIngestBody({
    number: "0542444505",
    type: "OUTGOING",
    startDate: START.toISOString(),
    idempotencyKey: "retry-1",
  });
  const retryBody = parseIngestBody({
    number: "054-244-4505",
    type: "OUTGOING",
    startDate: START.toISOString(),
    idempotencyKey: "retry-1",
  });
  assert.equal(firstBody.ok && retryBody.ok, true);
  if (!firstBody.ok || !retryBody.ok) return;

  await ingestStatisticsEvents(store, USER.id, firstBody.value);
  const retry = await ingestStatisticsEvents(store, USER.id, retryBody.value);
  assert.equal(retry.calls.duplicates, 1);
  assert.equal(store.calls.length, 1);
});

test("a later retry can fill in a missing endDate", async () => {
  const store = new MemoryStore();
  const first = parseIngestBody({
    number: "0542444505",
    type: "INCOMING",
    startDate: START.toISOString(),
  });
  const second = parseIngestBody({
    number: "0542444505",
    type: "INCOMING",
    startDate: START.toISOString(),
    endDate: END.toISOString(),
  });
  assert.equal(first.ok && second.ok, true);
  if (!first.ok || !second.ok) return;
  await ingestStatisticsEvents(store, USER.id, first.value);
  await ingestStatisticsEvents(store, USER.id, second.value);
  assert.equal(store.calls[0].endDate?.toISOString(), END.toISOString());
});

test("ingest maps a sent message onto messsages_sent and links the template", async () => {
  const store = new MemoryStore();
  const callBody = parseIngestBody({
    id: "call-1",
    number: "0542444505",
    type: "MISSED",
    startDate: START.toISOString(),
  });
  const messageBody = parseIngestBody({
    messagesSent: {
      id: "sent-1",
      title: "On my way",
      number: "0542444505",
      callStartDate: START.toISOString(),
      sentAt: SENT.toISOString(),
    },
  });
  assert.equal(callBody.ok && messageBody.ok, true);
  if (!callBody.ok || !messageBody.ok) return;

  await ingestStatisticsEvents(store, USER.id, callBody.value);
  const result = await ingestStatisticsEvents(store, USER.id, messageBody.value);
  assert.equal(result.messagesSent.inserted, 1);
  assert.deepEqual(store.createdSent[0], {
    id: "sent-1",
    sentAt: SENT,
    messageId: "tmpl-1",
    phoneCallId: "call-1",
    isActive: true,
  });
  assert.equal(store.timesUsed.get("tmpl-1"), 1);
});

test("a sent message in the same batch can attach to the call just ingested", async () => {
  const store = new MemoryStore();
  const parsed = parseIngestBody({
    calls: {
      number: "0542444505",
      type: "MISSED",
      startDate: START.toISOString(),
    },
    messagesSent: {
      messageId: "tmpl-1",
      number: "054-244-4505",
      sentAt: SENT.toISOString(),
    },
  });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  const result = await ingestStatisticsEvents(store, USER.id, parsed.value);
  assert.equal(result.calls.inserted, 1);
  assert.equal(result.messagesSent.inserted, 1);
  assert.equal(store.sent[0].phoneCallId, store.calls[0].id);
});

test("retrying the same sent message does not duplicate or bump timesUsed", async () => {
  const store = new MemoryStore();
  const parsed = parseIngestBody({
    calls: {
      id: "call-1",
      number: "0542444505",
      type: "INCOMING",
      startDate: START.toISOString(),
    },
    messagesSent: {
      messageId: "tmpl-1",
      phoneCallId: "call-1",
      sentAt: SENT.toISOString(),
    },
  });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  await ingestStatisticsEvents(store, USER.id, parsed.value);
  const retry = await ingestStatisticsEvents(store, USER.id, parsed.value);
  assert.equal(retry.messagesSent.duplicates, 1);
  assert.equal(store.sent.length, 1);
  assert.equal(store.timesUsed.get("tmpl-1"), 1);
});

test("ingest rejects a template that belongs to another user", async () => {
  const store = new MemoryStore();
  const parsed = parseIngestBody({
    calls: {
      id: "call-1",
      number: "0542444505",
      type: "MISSED",
      startDate: START.toISOString(),
    },
    messagesSent: {
      messageId: "tmpl-other",
      phoneCallId: "call-1",
      sentAt: SENT.toISOString(),
    },
  });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  await assert.rejects(
    () => ingestStatisticsEvents(store, USER.id, parsed.value),
    /template was not found/,
  );
});

test("ingest refuses to write as a different user id or email", async () => {
  const store = new MemoryStore();
  const byId = parseIngestBody({
    userId: OTHER.id,
    calls: {
      number: "0542444505",
      type: "MISSED",
      startDate: START.toISOString(),
    },
  });
  const byEmail = parseIngestBody({
    email: OTHER.email,
    calls: {
      number: "0542444505",
      type: "MISSED",
      startDate: START.toISOString(),
    },
  });
  assert.equal(byId.ok && byEmail.ok, true);
  if (!byId.ok || !byEmail.ok) return;
  await assert.rejects(
    () => ingestStatisticsEvents(store, USER.id, byId.value),
    /Forbidden/,
  );
  await assert.rejects(
    () => ingestStatisticsEvents(store, USER.id, byEmail.value),
    /Forbidden/,
  );
  assert.equal(store.calls.length, 0);
});

test("POST /api/statistics/ingest returns 401 when requireUser rejects", async () => {
  const response = await handleStatisticsIngest(jsonRequest({ calls: [] }), {
    requireUser: async () => ({
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    }),
    store: new MemoryStore(),
  });
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { error: "Unauthorized" });
});

test("POST /api/statistics/ingest writes through the authenticated user", async () => {
  const store = new MemoryStore();
  const response = await handleStatisticsIngest(
    jsonRequest({
      email: USER.email,
      calls: {
        number: "0542444505",
        type: "OUTGOING",
        startDate: START.toISOString(),
        durationSeconds: 90,
      },
    }),
    {
      requireUser: async () => ({
        ok: true,
        session: cookieSession(USER.id),
        userId: USER.id,
      }),
      store,
    },
  );
  assert.equal(response.status, 201);
  const body = await response.json();
  assert.equal(body.userId, USER.id);
  assert.equal(body.calls.inserted, 1);
  assert.equal(store.calls[0].userId, USER.id);
  assert.equal(store.calls[0].type, "OUTGOING");
});

test("POST /api/statistics/ingest returns 400 for invalid JSON bodies", async () => {
  const req = new NextRequest("http://localhost/api/statistics/ingest", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{",
  });
  const response = await handleStatisticsIngest(req, {
    requireUser: async () => ({
      ok: true,
      session: cookieSession(USER.id),
      userId: USER.id,
    }),
    store: new MemoryStore(),
  });
  assert.equal(response.status, 400);
});

test("POST /api/statistics/ingest returns 200 on a fully duplicate retry", async () => {
  const store = new MemoryStore();
  const payload = {
    calls: {
      number: "0542444505",
      type: "MISSED",
      startDate: START.toISOString(),
    },
  };
  const auth = {
    requireUser: async () => ({
      ok: true as const,
      session: cookieSession(USER.id),
      userId: USER.id,
    }),
    store,
  };
  const first = await handleStatisticsIngest(jsonRequest(payload), auth);
  const second = await handleStatisticsIngest(jsonRequest(payload), auth);
  assert.equal(first.status, 201);
  assert.equal(second.status, 200);
  const body = await second.json();
  assert.equal(body.calls.duplicates, 1);
  assert.equal(store.calls.length, 1);
});

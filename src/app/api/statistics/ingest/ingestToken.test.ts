import assert from "node:assert/strict";
import test from "node:test";
import { NextRequest, NextResponse } from "next/server";
import { Session } from "next-auth";
import { handleStatisticsIngest } from "./handleIngest";
import { handleStatisticsIngestToken } from "../ingest-token/handleIngestToken";
import {
  generateIngestToken,
  hashIngestToken,
  ingestTokenHashesEqual,
  issueIngestToken,
  resolveUserIdFromIngestToken,
  type IngestTokenStore,
  type StoredIngestToken,
} from "./ingestToken";
import type {
  CallInsert,
  IngestStore,
  IngestUser,
  SentInsert,
  StoredCall,
  StoredMessage,
  StoredSent,
} from "./ingestEvents";

const USER: IngestUser = { id: "user-1", email: "owner@example.com" };
const START = new Date("2026-12-20T08:00:00.000Z");

function cookieSession(userId: string): Session {
  return {
    expires: new Date(Date.now() + 60_000).toISOString(),
    user: { userId, name: "Owner" },
  } as Session;
}

function unauthorized() {
  return {
    ok: false as const,
    response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
  };
}

class MemoryTokenStore implements IngestTokenStore {
  rows = new Map<string, StoredIngestToken>();
  users = new Set<string>([USER.id]);

  async replaceTokenHash(userId: string, tokenHash: string) {
    for (const [existingUserId, row] of Array.from(this.rows.entries())) {
      if (row.tokenHash === tokenHash && existingUserId !== userId) {
        this.rows.delete(existingUserId);
      }
    }
    this.rows.set(userId, { userId, tokenHash });
  }
  async findByTokenHash(tokenHash: string) {
    for (const row of Array.from(this.rows.values())) {
      if (row.tokenHash === tokenHash) return row;
    }
    return null;
  }
  async userExists(userId: string) {
    return this.users.has(userId);
  }
}

class MemoryIngestStore implements IngestStore {
  users = new Map<string, IngestUser>([[USER.id, USER]]);
  calls: StoredCall[] = [];
  messages: StoredMessage[] = [];
  sent: StoredSent[] = [];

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
    const stored: StoredCall = { ...data };
    this.calls.push(stored);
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
  async findActiveMessagesByTitle() {
    return [];
  }
  async findSentById(id: string) {
    return this.sent.find(row => row.id === id) ?? null;
  }
  async findSentDuplicate() {
    return null;
  }
  async createSent(data: SentInsert) {
    const stored: StoredSent = { ...data };
    this.sent.push(stored);
    return stored;
  }
  async incrementMessageTimesUsed() {}
}

function ingestRequest(body: unknown, authorization?: string): NextRequest {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (authorization) headers.authorization = authorization;
  return new NextRequest("http://localhost/api/statistics/ingest", {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
}

test("generateIngestToken returns 32 random bytes as hex", () => {
  const token = generateIngestToken();
  assert.equal(token.length, 64);
  assert.match(token, /^[0-9a-f]+$/);
  assert.notEqual(generateIngestToken(), token);
});

test("hashIngestToken is SHA-256 hex and hashesEqual is timing-safe", () => {
  const token = "a".repeat(64);
  const hash = hashIngestToken(token);
  assert.equal(hash.length, 64);
  assert.equal(hash, hashIngestToken(token));
  assert.equal(ingestTokenHashesEqual(hash, hash), true);
  assert.equal(ingestTokenHashesEqual(hash, hashIngestToken("other")), false);
});

test("issueIngestToken stores only the hash and replaces the previous token", async () => {
  const store = new MemoryTokenStore();
  const first = await issueIngestToken(USER.id, store);
  const firstHash = store.rows.get(USER.id)?.tokenHash;
  assert.equal(firstHash, hashIngestToken(first));
  assert.notEqual(firstHash, first);

  const second = await issueIngestToken(USER.id, store);
  assert.notEqual(second, first);
  assert.equal(store.rows.size, 1);
  assert.equal(store.rows.get(USER.id)?.tokenHash, hashIngestToken(second));
  assert.equal(await resolveUserIdFromIngestToken(first, store), null);
  assert.equal(await resolveUserIdFromIngestToken(second, store), USER.id);
});

test("resolveUserIdFromIngestToken rejects unknown tokens and missing users", async () => {
  const store = new MemoryTokenStore();
  const token = await issueIngestToken(USER.id, store);
  assert.equal(await resolveUserIdFromIngestToken("nope", store), null);

  store.users.delete(USER.id);
  assert.equal(await resolveUserIdFromIngestToken(token, store), null);
});

test("POST /api/statistics/ingest-token requires requireUser and returns the token once", async () => {
  const denied = await handleStatisticsIngestToken({
    requireUser: async () => unauthorized(),
    store: new MemoryTokenStore(),
  });
  assert.equal(denied.status, 401);
  assert.equal(denied.headers.get("Cache-Control"), "no-store, max-age=0");

  const store = new MemoryTokenStore();
  const response = await handleStatisticsIngestToken({
    requireUser: async () => ({
      ok: true,
      session: cookieSession(USER.id),
      userId: USER.id,
    }),
    store,
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Cache-Control"), "no-store, max-age=0");
  const body = await response.json();
  assert.equal(body.ok, true);
  assert.equal(typeof body.token, "string");
  assert.equal(body.token.length, 64);
  assert.equal(store.rows.get(USER.id)?.tokenHash, hashIngestToken(body.token));
  assert.equal(JSON.stringify(body).includes(store.rows.get(USER.id)!.tokenHash), false);
});

test("POST /api/statistics/ingest accepts Authorization Bearer ingest token", async () => {
  const tokenStore = new MemoryTokenStore();
  const token = await issueIngestToken(USER.id, tokenStore);
  const ingestStore = new MemoryIngestStore();

  const response = await handleStatisticsIngest(
    ingestRequest(
      {
        calls: {
          number: "0542444505",
          type: "MISSED",
          startDate: START.toISOString(),
        },
      },
      `Bearer ${token}`,
    ),
    {
      requireUser: async () => unauthorized(),
      resolveIngestUserId: incoming =>
        resolveUserIdFromIngestToken(incoming, tokenStore),
      store: ingestStore,
    },
  );

  assert.equal(response.status, 201);
  const body = await response.json();
  assert.equal(body.userId, USER.id);
  assert.equal(ingestStore.calls[0].userId, USER.id);
});

test("POST /api/statistics/ingest rejects a wrong ingest token", async () => {
  const tokenStore = new MemoryTokenStore();
  await issueIngestToken(USER.id, tokenStore);
  const ingestStore = new MemoryIngestStore();

  const response = await handleStatisticsIngest(
    ingestRequest(
      {
        calls: {
          number: "0542444505",
          type: "MISSED",
          startDate: START.toISOString(),
        },
      },
      "Bearer deadbeef",
    ),
    {
      requireUser: async () => unauthorized(),
      resolveIngestUserId: incoming =>
        resolveUserIdFromIngestToken(incoming, tokenStore),
      store: ingestStore,
    },
  );

  assert.equal(response.status, 401);
  assert.equal(ingestStore.calls.length, 0);
});

test("POST /api/statistics/ingest still prefers requireUser over an ingest token", async () => {
  const ingestStore = new MemoryIngestStore();
  let resolved = false;
  const response = await handleStatisticsIngest(
    ingestRequest(
      {
        calls: {
          number: "0542444505",
          type: "OUTGOING",
          startDate: START.toISOString(),
        },
      },
      "Bearer ignored",
    ),
    {
      requireUser: async () => ({
        ok: true,
        session: cookieSession(USER.id),
        userId: USER.id,
      }),
      resolveIngestUserId: async () => {
        resolved = true;
        return "other-user";
      },
      store: ingestStore,
    },
  );
  assert.equal(response.status, 201);
  assert.equal(resolved, false);
  assert.equal(ingestStore.calls[0].userId, USER.id);
});

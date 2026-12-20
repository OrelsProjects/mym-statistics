/**
 * Parse completed-call and sent-message events for POST /api/statistics/ingest.
 * Accepts camelCase or snake_case, a single object or an array, and ISO / epoch dates.
 */

export const MAX_INGEST_BATCH = 500;
const MAX_ID_LENGTH = 100;
const MAX_NUMBER_LENGTH = 40;
const MAX_CONTACT_NAME_LENGTH = 120;
const MAX_TITLE_LENGTH = 200;
const MAX_EMAIL_LENGTH = 320;

export const CALL_TYPES = ["OUTGOING", "INCOMING", "MISSED"] as const;
export type CallType = (typeof CALL_TYPES)[number];

export type ParsedCallEvent = {
  id?: string;
  idempotencyKey?: string;
  number: string;
  contactName: string;
  type: CallType;
  isAnswered: boolean;
  startDate: Date;
  endDate: Date | null;
  actualEndDate: Date | null;
  isActive: boolean;
};

export type ParsedMessageEvent = {
  id?: string;
  messageId?: string;
  title?: string;
  number?: string;
  phoneCallId?: string;
  callStartDate?: Date;
  sentAt: Date;
  isActive: boolean;
};

export type ParsedIngestBody = {
  userId?: string;
  email?: string;
  calls: ParsedCallEvent[];
  messagesSent: ParsedMessageEvent[];
};

export type ParseIngestResult =
  | { ok: true; value: ParsedIngestBody }
  | { ok: false; error: string };

function firstDefined(...values: unknown[]): unknown {
  return values.find(value => value !== undefined && value !== null);
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function asTrimmedString(value: unknown, max: number): string | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value).slice(0, max);
  }
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, max);
}

function asOptionalId(value: unknown): string | undefined {
  const id = asTrimmedString(value, MAX_ID_LENGTH);
  return id ?? undefined;
}

function asBoolean(value: unknown): boolean | undefined {
  if (typeof value === "boolean") return value;
  if (value === 1 || value === "1" || value === "true") return true;
  if (value === 0 || value === "0" || value === "false") return false;
  return undefined;
}

export function parseIngestDate(raw: unknown): Date | null {
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) return raw;
  if (typeof raw === "number" && Number.isFinite(raw)) {
    const date = new Date(raw < 1e12 ? raw * 1000 : raw);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  if (typeof raw === "string" && raw.trim()) {
    const trimmed = raw.trim();
    const asNumber = Number(trimmed);
    if (Number.isFinite(asNumber) && /^-?\d+(\.\d+)?$/.test(trimmed)) {
      const date = new Date(asNumber < 1e12 ? asNumber * 1000 : asNumber);
      return Number.isNaN(date.getTime()) ? null : date;
    }
    const date = new Date(trimmed);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  return null;
}

export function normalizeStoredNumber(raw: unknown): string | null {
  if (typeof raw !== "string" && typeof raw !== "number") return null;
  const number = String(raw)
    .replace(/[^\d+*#]/g, "")
    .slice(0, MAX_NUMBER_LENGTH);
  return number || null;
}

export function normalizeCallType(raw: unknown): CallType | null {
  if (typeof raw !== "string" && typeof raw !== "number") return null;
  const value = String(raw).trim().toUpperCase();
  if (value === "OUTGOING" || value === "OUTBOUND" || value === "OUT") {
    return "OUTGOING";
  }
  if (value === "INCOMING" || value === "INBOUND" || value === "IN") {
    return "INCOMING";
  }
  if (value === "MISSED" || value === "MISS") return "MISSED";
  return null;
}

function durationSeconds(record: Record<string, unknown>): number | null {
  const seconds = firstDefined(
    record.durationSeconds,
    record.duration_seconds,
    record.duration,
  );
  if (typeof seconds === "number" && Number.isFinite(seconds) && seconds >= 0) {
    return seconds;
  }
  if (typeof seconds === "string" && seconds.trim()) {
    const parsed = Number(seconds);
    if (Number.isFinite(parsed) && parsed >= 0) return parsed;
  }
  const ms = firstDefined(record.durationMs, record.duration_ms);
  if (typeof ms === "number" && Number.isFinite(ms) && ms >= 0) {
    return ms / 1000;
  }
  return null;
}

function asEventList(
  raw: unknown,
  field: string,
): { ok: true; items: unknown[] } | { ok: false; error: string } {
  if (raw === undefined || raw === null) return { ok: true, items: [] };
  const items = Array.isArray(raw) ? raw : [raw];
  if (items.length > MAX_INGEST_BATCH) {
    return { ok: false, error: `${field} exceeds ${MAX_INGEST_BATCH} items` };
  }
  return { ok: true, items };
}

function parseCallEvent(
  raw: unknown,
  index: number,
): { ok: true; value: ParsedCallEvent } | { ok: false; error: string } {
  const record = asRecord(raw);
  if (!record) {
    return { ok: false, error: `calls[${index}] must be an object` };
  }

  const number = normalizeStoredNumber(
    firstDefined(record.number, record.phoneNumber, record.phone_number),
  );
  if (!number) {
    return { ok: false, error: `calls[${index}].number is required` };
  }

  const type = normalizeCallType(
    firstDefined(record.type, record.callType, record.call_type, record.direction),
  );
  if (!type) {
    return {
      ok: false,
      error: `calls[${index}].type must be OUTGOING, INCOMING, or MISSED`,
    };
  }

  const startDate = parseIngestDate(
    firstDefined(
      record.startDate,
      record.start_date,
      record.startedAt,
      record.started_at,
      record.timestamp,
    ),
  );
  if (!startDate) {
    return { ok: false, error: `calls[${index}].startDate is required` };
  }

  let endDate = parseIngestDate(
    firstDefined(record.endDate, record.end_date, record.endedAt, record.ended_at),
  );
  const duration = durationSeconds(record);
  if (!endDate && duration !== null) {
    endDate = new Date(startDate.getTime() + duration * 1000);
  }

  const actualEndDate =
    parseIngestDate(
      firstDefined(record.actualEndDate, record.actual_end_date),
    ) ?? endDate;

  const answered = asBoolean(
    firstDefined(record.isAnswered, record.is_answered, record.answered),
  );
  const isAnswered = answered ?? type !== "MISSED";

  const rawName = firstDefined(record.contactName, record.contact_name);
  const contactName =
    typeof rawName === "string"
      ? rawName.trim().slice(0, MAX_CONTACT_NAME_LENGTH)
      : "";

  const isActive =
    asBoolean(firstDefined(record.isActive, record.is_active)) ?? true;

  return {
    ok: true,
    value: {
      id: asOptionalId(record.id),
      idempotencyKey: asOptionalId(
        firstDefined(
          record.idempotencyKey,
          record.idempotency_key,
          record.oldPhoneCallId,
          record.old_phone_call_id,
        ),
      ),
      number,
      contactName,
      type,
      isAnswered,
      startDate,
      endDate,
      actualEndDate,
      isActive,
    },
  };
}

function parseMessageEvent(
  raw: unknown,
  index: number,
): { ok: true; value: ParsedMessageEvent } | { ok: false; error: string } {
  const record = asRecord(raw);
  if (!record) {
    return { ok: false, error: `messagesSent[${index}] must be an object` };
  }

  const messageId = asOptionalId(
    firstDefined(
      record.messageId,
      record.message_id,
      record.templateId,
      record.template_id,
    ),
  );
  const title = asTrimmedString(
    firstDefined(
      record.title,
      record.templateTitle,
      record.template_title,
      record.messageTitle,
      record.message_title,
    ),
    MAX_TITLE_LENGTH,
  );
  if (!messageId && !title) {
    return {
      ok: false,
      error: `messagesSent[${index}] needs messageId or title`,
    };
  }

  const sentAt = parseIngestDate(
    firstDefined(
      record.sentAt,
      record.sent_at,
      record.timestamp,
      record.startDate,
      record.start_date,
    ),
  );
  if (!sentAt) {
    return { ok: false, error: `messagesSent[${index}].sentAt is required` };
  }

  const number = normalizeStoredNumber(
    firstDefined(record.number, record.phoneNumber, record.phone_number),
  );
  const phoneCallId = asOptionalId(
    firstDefined(record.phoneCallId, record.phone_call_id, record.callId, record.call_id),
  );
  const callStartDate = parseIngestDate(
    firstDefined(
      record.callStartDate,
      record.call_start_date,
      record.callStartedAt,
      record.call_started_at,
    ),
  );

  if (!phoneCallId && !number) {
    return {
      ok: false,
      error: `messagesSent[${index}] needs phoneCallId or number`,
    };
  }

  const isActive =
    asBoolean(firstDefined(record.isActive, record.is_active)) ?? true;

  return {
    ok: true,
    value: {
      id: asOptionalId(record.id),
      messageId,
      title: title ?? undefined,
      number: number ?? undefined,
      phoneCallId,
      callStartDate: callStartDate ?? undefined,
      sentAt,
      isActive,
    },
  };
}

function looksLikeCall(record: Record<string, unknown>): boolean {
  return (
    firstDefined(record.type, record.callType, record.call_type, record.direction) !==
      undefined &&
    firstDefined(
      record.startDate,
      record.start_date,
      record.startedAt,
      record.started_at,
    ) !== undefined
  );
}

function looksLikeMessage(record: Record<string, unknown>): boolean {
  return (
    firstDefined(
      record.messageId,
      record.message_id,
      record.templateId,
      record.template_id,
      record.title,
      record.templateTitle,
      record.template_title,
    ) !== undefined &&
    firstDefined(record.sentAt, record.sent_at, record.timestamp) !== undefined
  );
}

export function parseIngestBody(body: unknown): ParseIngestResult {
  if (Array.isArray(body)) {
    if (body.length === 0) {
      return { ok: false, error: "Body must include calls or messagesSent" };
    }
    if (body.length > MAX_INGEST_BATCH) {
      return { ok: false, error: `batch exceeds ${MAX_INGEST_BATCH} items` };
    }
    const calls: unknown[] = [];
    const messagesSent: unknown[] = [];
    for (let i = 0; i < body.length; i++) {
      const record = asRecord(body[i]);
      if (!record) {
        return { ok: false, error: `items[${i}] must be an object` };
      }
      if (looksLikeMessage(record) && !looksLikeCall(record)) {
        messagesSent.push(record);
      } else {
        calls.push(record);
      }
    }
    return parseIngestBody({ calls, messagesSent });
  }

  const record = asRecord(body);
  if (!record) {
    return { ok: false, error: "Body must be a JSON object or array" };
  }

  const callsRaw = firstDefined(record.calls, record.phoneCalls, record.phone_calls);
  const messagesRaw = firstDefined(
    record.messagesSent,
    record.messages_sent,
    record.sentMessages,
    record.sent_messages,
  );

  let callItems: unknown[];
  let messageItems: unknown[];

  if (callsRaw === undefined && messagesRaw === undefined) {
    if (looksLikeMessage(record) && !looksLikeCall(record)) {
      callItems = [];
      messageItems = [record];
    } else if (looksLikeCall(record)) {
      callItems = [record];
      messageItems = [];
    } else {
      return { ok: false, error: "Body must include calls or messagesSent" };
    }
  } else {
    const callsList = asEventList(callsRaw, "calls");
    if (!callsList.ok) return callsList;
    const messagesList = asEventList(messagesRaw, "messagesSent");
    if (!messagesList.ok) return messagesList;
    callItems = callsList.items;
    messageItems = messagesList.items;
  }

  if (callItems.length === 0 && messageItems.length === 0) {
    return { ok: false, error: "Body must include calls or messagesSent" };
  }

  const calls: ParsedCallEvent[] = [];
  for (let i = 0; i < callItems.length; i++) {
    const parsed = parseCallEvent(callItems[i], i);
    if (!parsed.ok) return parsed;
    calls.push(parsed.value);
  }

  const messagesSent: ParsedMessageEvent[] = [];
  for (let i = 0; i < messageItems.length; i++) {
    const parsed = parseMessageEvent(messageItems[i], i);
    if (!parsed.ok) return parsed;
    messagesSent.push(parsed.value);
  }

  const userId = asOptionalId(
    firstDefined(record.userId, record.user_id, record.userIdentifier, record.user_identifier),
  );
  const emailRaw = asTrimmedString(record.email, MAX_EMAIL_LENGTH);
  const email = emailRaw ? emailRaw.toLowerCase() : undefined;

  return {
    ok: true,
    value: {
      userId,
      email,
      calls,
      messagesSent,
    },
  };
}

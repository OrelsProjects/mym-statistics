/**
 * Pure helpers for the live "ongoing call" banner.
 * The Android app POSTs when a call starts ringing / goes off-hook and
 * DELETEs when the phone returns to idle. The website polls GET /latest.
 */

/** A call older than this is treated as stale (e.g. the app missed IDLE). */
export const ONGOING_CALL_MAX_AGE_MS = 3 * 60 * 60 * 1000;
/**
 * A live call the app never reported as ended (e.g. the IDLE broadcast was
 * lost) stops showing as active this long after it was reported, and is
 * shown as the last call instead. The app only reports the start, so there
 * is no later "update" to extend it.
 */
export const ONGOING_CALL_NO_END_TIMEOUT_MS = 3 * 60 * 1000;
/** A start date this far in the future is clamped to "now". */
const MAX_CLOCK_SKEW_MS = 5 * 60 * 1000;
/** A completed phone_calls row starting within this window ends the call. */
export const COMPLETED_CALL_MATCH_WINDOW_MS = 60 * 1000;

const MAX_NUMBER_LENGTH = 40;
const MAX_CONTACT_NAME_LENGTH = 120;

/**
 * When the app reports the call ended, the row is kept (as evidence and for
 * the "last call" banner) with this suffix and the end time appended to
 * `number`. Real numbers only contain [0-9+*#], so the suffix is unambiguous.
 */
export const ENDED_MARKER = ";ended:";
/** How long a finished call is returned as `lastCall`. */
export const LAST_CALL_TTL_MS = 30 * 60 * 1000;

export function endedSuffix(now: Date = new Date()): string {
  return `${ENDED_MARKER}${now.getTime()}`;
}

export function parseStoredNumber(stored: string): {
  number: string;
  endedAt: Date | null;
} {
  const index = stored.indexOf(ENDED_MARKER);
  if (index < 0) return { number: stored, endedAt: null };
  const ms = Number(stored.slice(index + ENDED_MARKER.length));
  return {
    number: stored.slice(0, index),
    endedAt: Number.isFinite(ms) && ms > 0 ? new Date(ms) : new Date(0),
  };
}

export type OngoingCallInput = {
  number: string;
  contactName: string;
  startedAt: Date;
};

export type ParseResult =
  | { ok: true; value: OngoingCallInput }
  | { ok: false; error: string };

function firstDefined(...values: unknown[]): unknown {
  return values.find(value => value !== undefined && value !== null);
}

function parseDate(raw: unknown, now: Date): Date {
  let date: Date | null = null;
  if (typeof raw === "number" && Number.isFinite(raw)) {
    // Accept epoch seconds or milliseconds.
    date = new Date(raw < 1e12 ? raw * 1000 : raw);
  } else if (typeof raw === "string" && raw.trim()) {
    const asNumber = Number(raw);
    date = Number.isFinite(asNumber)
      ? new Date(asNumber < 1e12 ? asNumber * 1000 : asNumber)
      : new Date(raw);
  }
  if (!date || Number.isNaN(date.getTime())) return now;
  const diff = date.getTime() - now.getTime();
  if (diff > MAX_CLOCK_SKEW_MS || -diff > ONGOING_CALL_MAX_AGE_MS) return now;
  return date;
}

export function parseOngoingCallBody(
  body: unknown,
  now: Date = new Date(),
): ParseResult {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Body must be a JSON object" };
  }
  const record = body as Record<string, unknown>;
  const rawNumber = firstDefined(
    record.number,
    record.phoneNumber,
    record.phone_number,
  );
  if (typeof rawNumber !== "string" && typeof rawNumber !== "number") {
    return { ok: false, error: "number is required" };
  }
  const number = String(rawNumber)
    .replace(/[^\d+*#]/g, "")
    .slice(0, MAX_NUMBER_LENGTH);
  if (!number) {
    return { ok: false, error: "number is required" };
  }
  const rawName = firstDefined(record.contactName, record.contact_name);
  const contactName =
    typeof rawName === "string"
      ? rawName.trim().slice(0, MAX_CONTACT_NAME_LENGTH)
      : "";
  const startedAt = parseDate(
    firstDefined(
      record.startedAt,
      record.started_at,
      record.startDate,
      record.start_date,
    ),
    now,
  );
  return { ok: true, value: { number, contactName, startedAt } };
}

export type StoredOngoingCall = {
  number: string;
  contactName: string;
  createdAt: Date;
};

export type PublicOngoingCall = {
  number: string;
  contactName: string | null;
  startedAt: string;
};

/**
 * Decide whether a stored ongoing call should still be shown.
 * `latestCompletedStart` is the start of the newest completed phone_calls row
 * for the same number, if any.
 */
export function isOngoingCallActive(
  call: StoredOngoingCall | null | undefined,
  latestCompletedStart: Date | null | undefined,
  now: Date = new Date(),
): boolean {
  if (!call) return false;
  if (parseStoredNumber(call.number).endedAt) return false;
  const startedAt = new Date(call.createdAt).getTime();
  if (now.getTime() - startedAt > ONGOING_CALL_MAX_AGE_MS) return false;
  if (now.getTime() - startedAt > ONGOING_CALL_NO_END_TIMEOUT_MS) return false;
  if (latestCompletedStart) {
    const completed = new Date(latestCompletedStart).getTime();
    if (completed >= startedAt - COMPLETED_CALL_MATCH_WINDOW_MS) return false;
  }
  return true;
}

export function toPublicOngoingCall(
  call: StoredOngoingCall,
): PublicOngoingCall {
  return {
    number: parseStoredNumber(call.number).number,
    contactName: call.contactName ? call.contactName : null,
    startedAt: new Date(call.createdAt).toISOString(),
  };
}

export type PublicLastCall = PublicOngoingCall & {
  endedAt: string;
  /** true when the app never reported the end and it was timed out. */
  endInferred?: boolean;
};

/**
 * The last call within LAST_CALL_TTL_MS of its end, else null. A call the app
 * never reported as ended counts as ended ONGOING_CALL_NO_END_TIMEOUT_MS after
 * it started. Only call this when the call is not active.
 */
export function toPublicLastCall(
  call: StoredOngoingCall | null | undefined,
  now: Date = new Date(),
  /** The caller already knows the call is over (e.g. a completed row matched). */
  knownInactive = false,
): PublicLastCall | null {
  if (!call) return null;
  const parsed = parseStoredNumber(call.number);
  let endedAt = parsed.endedAt;
  let endInferred = false;
  if (!endedAt) {
    endedAt = new Date(
      new Date(call.createdAt).getTime() + ONGOING_CALL_NO_END_TIMEOUT_MS,
    );
    if (endedAt.getTime() > now.getTime()) {
      if (!knownInactive) return null;
      endedAt = now;
    }
    endInferred = true;
  }
  if (now.getTime() - endedAt.getTime() > LAST_CALL_TTL_MS) return null;
  return {
    ...toPublicOngoingCall(call),
    endedAt: endedAt.toISOString(),
    ...(endInferred ? { endInferred: true } : {}),
  };
}

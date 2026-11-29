/** Client-side model of the live call banner. */

export type LiveCall = {
  number: string;
  contactName: string | null;
  /** ISO start time. */
  startedAt: string;
  /** True once the phone hung up; kept briefly so follow-up messages still work. */
  ended?: boolean;
  /** Epoch ms when the site noticed the call ended. */
  endedAt?: number;
};

/** How long a finished call stays in the banner (for WhatsApp follow-ups). */
export const ENDED_CALL_TTL_MS = 30 * 60 * 1000;
/** Banner poll interval while the tab is visible. */
export const LIVE_CALL_POLL_MS = 2000;

export type ServerLiveCall = {
  number: string;
  contactName: string | null;
  startedAt: string;
};

/**
 * Merge the server's current call into the banner state.
 * - server has a call -> show it as active
 * - server has none, banner had an active call -> mark it ended
 * - an ended call disappears after ENDED_CALL_TTL_MS
 */
export type ServerLastCall = ServerLiveCall & { endedAt: string };

export function mergeLiveCall(
  previous: LiveCall | undefined,
  server: ServerLiveCall | null | undefined,
  now: number = Date.now(),
  lastCall?: ServerLastCall | null,
): LiveCall | undefined {
  if (server && server.number) {
    return {
      number: server.number,
      contactName: server.contactName || null,
      startedAt: server.startedAt,
    };
  }
  if (!previous) {
    // e.g. after a page reload: show the call the app just reported as ended.
    if (lastCall && lastCall.number) {
      const endedAt = Date.parse(lastCall.endedAt);
      if (Number.isFinite(endedAt) && now - endedAt <= ENDED_CALL_TTL_MS) {
        return {
          number: lastCall.number,
          contactName: lastCall.contactName || null,
          startedAt: lastCall.startedAt,
          ended: true,
          endedAt,
        };
      }
    }
    return undefined;
  }
  if (!previous.ended) {
    return { ...previous, ended: true, endedAt: now };
  }
  if (now - (previous.endedAt ?? now) > ENDED_CALL_TTL_MS) return undefined;
  return previous;
}

export function sameLiveCall(
  a: LiveCall | undefined,
  b: LiveCall | undefined,
): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.number === b.number &&
    a.contactName === b.contactName &&
    a.startedAt === b.startedAt &&
    !!a.ended === !!b.ended
  );
}

export function liveCallLabel(call: LiveCall): string {
  return call.contactName
    ? `${call.contactName} · ${call.number}`
    : call.number;
}

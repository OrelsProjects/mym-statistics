/**
 * Lightweight remote debug log from the Android app, stored (without a schema
 * change) as ongoing_calls rows whose `number` starts with LOG_PREFIX and whose
 * `contact_name` holds a small JSON payload. Every ongoing-call query filters
 * these rows out.
 */
export const LOG_PREFIX = "~log";
export const MAX_LOG_ROWS_PER_USER = 100;
const MAX_PAYLOAD_CHARS = 1500;

export type AppLogEntry = {
  event: string;
  ok?: boolean;
  [key: string]: unknown;
};

export function sanitizeAppLog(body: unknown): AppLogEntry | null {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  const record = body as Record<string, unknown>;
  const event =
    typeof record.event === "string" ? record.event.trim().slice(0, 60) : "";
  if (!event) return null;
  const out: AppLogEntry = { event };
  for (const [key, value] of Object.entries(record)) {
    if (key === "event" || key.length > 40) continue;
    if (/token|password|secret|authorization/i.test(key)) continue;
    if (
      value === null ||
      ["string", "number", "boolean"].includes(typeof value)
    ) {
      out[key] = typeof value === "string" ? value.slice(0, 300) : value;
    }
  }
  return out;
}

export function serializeAppLog(entry: AppLogEntry): string {
  let json = JSON.stringify(entry);
  if (json.length > MAX_PAYLOAD_CHARS) {
    json = JSON.stringify({
      event: entry.event,
      truncated: true,
      ok: entry.ok,
    });
  }
  return json;
}

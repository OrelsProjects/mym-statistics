/**
 * Minimum time the welcome chat keeps a thinking state on screen before a reply.
 * Fast rule-based answers wait out the remainder; slower AI calls are not delayed further.
 */
export const THINKING_MIN_MS = 1200;

export function remainingThinkingMs(startedAt: number, now: number, minMs = THINKING_MIN_MS): number {
  if (!Number.isFinite(startedAt) || !Number.isFinite(now) || !Number.isFinite(minMs)) return 0;
  return Math.max(0, minMs - (now - startedAt));
}

function abortError(): DOMException {
  return new DOMException("Aborted", "AbortError");
}

/** Resolves after `ms`, or rejects with AbortError if `signal` is aborted. */
export function delay(ms: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) return Promise.reject(abortError());
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(abortError());
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

/** Wait only the leftover time until the minimum thinking pause has elapsed. */
export async function waitUntilThinkingDone(
  startedAt: number,
  signal?: AbortSignal,
  minMs = THINKING_MIN_MS,
  now: () => number = Date.now,
): Promise<void> {
  await delay(remainingThinkingMs(startedAt, now(), minMs), signal);
}

/**
 * The SCUBACLOUD Receivables list keeps its tree node and payment-status
 * filter in the login session. Invoice and debtor readers share this queue
 * so two requests never interleave SelectNode / ToggleCheck / LoadMore.
 * View selection only, read-only; nothing is saved.
 */
let queue: Promise<unknown> = Promise.resolve();

export function withReceivablesSession<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn);
  queue = run.catch(() => undefined);
  return run;
}

/**
 * The SCUBACLOUD Reservations list keeps its tree node and date filter in the
 * login session. Everything that drives that list in this server instance
 * runs through this one queue so two readers never interleave their view
 * selections. (View selection only, read-only; nothing is saved.)
 */
let queue: Promise<unknown> = Promise.resolve();

export function withReservationsSession<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn);
  queue = run.catch(() => undefined);
  return run;
}

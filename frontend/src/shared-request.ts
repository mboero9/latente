/** Coalesce simultaneous reads without retaining a stale scoreboard cache.
 * Callers receive separate Response bodies and may cancel independently. */
const pending = new Map<string, Promise<Response>>();

export async function sharedRequest(url: string, signal: AbortSignal): Promise<Response> {
  signal.throwIfAborted();
  let request = pending.get(url);
  if (!request) {
    request = fetch(url, {
      signal: AbortSignal.timeout(30_000),
      headers: { Accept: "application/json" },
    });
    pending.set(url, request);
    const clear = () => { if (pending.get(url) === request) pending.delete(url); };
    void request.then(clear, clear);
  }
  const response = await request;
  signal.throwIfAborted();
  return response.clone();
}

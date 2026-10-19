/** Hash-router scroll bookmarks: return from fixture detail to the exact
 * fixture row the reader opened, rather than jumping to the page header.
 * Handles async fetch/polling, browser Back, and in-page "Volver" links.
 */
type Bookmark = { y: number; rowId: string | null; rowOffset: number };
const positions = new Map<string, Bookmark>();
const originByRoute = new Map<string, string>();

export function routeOrigin(route: string): string {
  return originByRoute.get(route) || "/";
}

export function rememberRouteScroll(route: string) {
  const viewportLine = Math.min(190, Math.max(90, window.innerHeight * 0.3));
  const rows = document.querySelectorAll<HTMLElement>("[data-scroll-anchor]");
  let row: HTMLElement | undefined;
  // Prefer a fixture that is actually on screen. Other views restore by Y.
  for (const candidate of rows) {
    const rect = candidate.getBoundingClientRect();
    if (rect.top <= viewportLine && rect.bottom > viewportLine) {
      row = candidate;
      break;
    }
  }
  positions.set(route, {
    y: window.scrollY,
    rowId: row?.dataset.scrollAnchor || null,
    rowOffset: row?.getBoundingClientRect().top || 0,
  });
}

/** Call once when mounting the SPA. Does not hijack ordinary link behavior.
 * The capturing click runs BEFORE the browser changes its hash.
 */
export function trackHashNavigation(onRoute: (route: string) => void): () => void {
  let previous = location.hash.slice(1) || "/";
  let capturedFromLink: string | null = null;
  const captureClick = (event: MouseEvent) => {
    if (event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    const anchor = target.closest<HTMLAnchorElement>("a[href]");
    if (!anchor || anchor.target === "_blank") return;
    const hash = anchor.getAttribute("href");
    if (!hash?.startsWith("#/")) return;
    const destination = hash.slice(1);
    if (destination === previous) return;
    rememberRouteScroll(previous);
    originByRoute.set(destination, previous);
    capturedFromLink = previous;
  };
  const changed = () => {
    const next = location.hash.slice(1) || "/";
    if (next === previous) return;
    // Native mobile Back has no click event, but still needs to save the detail.
    if (capturedFromLink !== previous) rememberRouteScroll(previous);
    capturedFromLink = null;
    previous = next;
    onRoute(next);
  };
  document.addEventListener("click", captureClick, true);
  window.addEventListener("hashchange", changed);
  return () => {
    document.removeEventListener("click", captureClick, true);
    window.removeEventListener("hashchange", changed);
  };
}

/** Wait for async match lists to mount before restoring the saved row.
 * Do not fight real user scrolling/touches or poll refreshes after success.
 */
export function restoreRouteScroll(route: string): () => void {
  const bookmark = positions.get(route);
  let stopped = false;
  let frame = 0;
  let timer = 0;
  let observer: MutationObserver | null = null;
  const stop = () => {
    stopped = true;
    if (frame) cancelAnimationFrame(frame);
    if (timer) clearTimeout(timer);
    observer?.disconnect();
    window.removeEventListener("wheel", stop);
    window.removeEventListener("touchstart", stop);
    window.removeEventListener("keydown", stop);
    window.removeEventListener("pointerdown", stop);
  };
  const check = () => {
    if (stopped) return;
    if (!bookmark) {
      window.scrollTo(0, 0);
      stop();
      return;
    }
    if (bookmark.rowId) {
      const rows = document.querySelectorAll<HTMLElement>("[data-scroll-anchor]");
      const row = Array.from(rows).find(node => node.dataset.scrollAnchor === bookmark.rowId);
      if (row) {
        const y = window.scrollY + row.getBoundingClientRect().top - bookmark.rowOffset;
        window.scrollTo({top: Math.max(0, y), behavior: "instant"});
        stop();
        return;
      }
    } else if (document.documentElement.scrollHeight >= bookmark.y + window.innerHeight - 8) {
      window.scrollTo({top: bookmark.y, behavior: "instant"});
      stop();
    }
  };
  frame = requestAnimationFrame(check);
  // An API fetch can populate rows seconds after the route renders.
  const main = document.getElementById("main");
  if (bookmark && main) {
    observer = new MutationObserver(() => {
      if (frame) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(check);
    });
    observer.observe(main, {childList:true, subtree:true});
    timer = window.setTimeout(() => {
      if (!stopped) window.scrollTo(0, bookmark.y);
      stop();
    }, 8000);
    window.addEventListener("wheel", stop, {passive:true});
    window.addEventListener("touchstart", stop, {passive:true});
    window.addEventListener("keydown", stop);
    window.addEventListener("pointerdown", stop, {passive:true});
  }
  return stop;
}

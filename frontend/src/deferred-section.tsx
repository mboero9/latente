import type { ComponentChildren } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { Suspense } from "preact/compat";

/** Mount once, shortly before scrolling into view. CSS-hidden sections do not
 * start downloads or polling. Keep a manual fallback for assistive technology. */
export function DeferredSection({ children, minHeight, label }: {
  children: ComponentChildren; minHeight: number; label: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (ready) return;
    if (!("IntersectionObserver" in window)) { setReady(true); return; }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setReady(true);
        observer.disconnect();
      }
    }, { rootMargin: "250px 0px" });
    if (host.current) observer.observe(host.current);
    return () => observer.disconnect();
  }, [ready]);
  const placeholder = <div class="deferred-placeholder" style={{"--section-height": `${minHeight}px`}}>
    <button type="button" onClick={() => setReady(true)}>Cargar {label}</button>
  </div>;
  return <div ref={host} class="deferred-section">
    {ready ? <Suspense fallback={placeholder}>{children}</Suspense> : placeholder}
  </div>;
}

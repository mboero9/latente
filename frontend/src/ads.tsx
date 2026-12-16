import { useEffect, useRef, useState } from "preact/hooks";

/**
 * Optional ad spaces (including two desktop-only vertical rails).
 *
 * These placements require individual IDs and an explicitly enabled privacy
 * setup. The verification/measurement scripts in index.html load separately;
 * disabling placements does not disable those third-party requests.
 * See docs/MONETIZACION-PUBLICIDAD.md before enabling production requests.
 */
export type AdPlacementName = "top" | "side" | "bottom" | "rail-left" | "rail-right";

const publisherId = (import.meta.env.VITE_ADSENSE_CLIENT || "").trim();
const placementIds: Record<AdPlacementName, string> = {
  top: (import.meta.env.VITE_ADSENSE_SLOT_TOP || "").trim(),
  side: (import.meta.env.VITE_ADSENSE_SLOT_SIDE || "").trim(),
  bottom: (import.meta.env.VITE_ADSENSE_SLOT_BOTTOM || "").trim(),
  "rail-left": (import.meta.env.VITE_ADSENSE_SLOT_RAIL_LEFT || "").trim(),
  "rail-right": (import.meta.env.VITE_ADSENSE_SLOT_RAIL_RIGHT || "").trim(),
};
const preview = import.meta.env.DEV || import.meta.env.VITE_AD_SLOTS_PREVIEW === "true";
const enabled =
  import.meta.env.VITE_ADSENSE_ENABLED === "true" &&
  import.meta.env.VITE_ADS_PRIVACY_READY === "true" &&
  /^ca-pub-\d+$/.test(publisherId);

let adsScript: Promise<void> | null = null;

function loadAdsense() {
  // The official verification snippet is already in <head>. Reuse it rather
  // than injecting a second AdSense loader when placements are enabled later.
  const verifiedLoader = Array.from(
    document.querySelectorAll<HTMLScriptElement>('script[src*="/pagead/js/adsbygoogle.js?client="]'),
  ).some((script) => {
    try {
      const url = new URL(script.src);
      return url.hostname === "pagead2.googlesyndication.com" &&
        url.searchParams.get("client") === publisherId;
    } catch {
      return false;
    }
  });
  if (verifiedLoader) return Promise.resolve();
  if (!adsScript) {
    adsScript = new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.async = true;
      script.crossOrigin = "anonymous";
      script.src =
        "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" +
        encodeURIComponent(publisherId);
      script.addEventListener("load", () => resolve(), { once: true });
      script.addEventListener("error", () => reject(new Error("AdSense script unavailable")), {
        once: true,
      });
      document.head.appendChild(script);
    }).catch((error) => {
      adsScript = null;
      throw error;
    });
  }
  return adsScript;
}

declare global {
  interface Window {
    adsbygoogle?: Record<string, unknown>[];
  }
}

export function AdPlacement({ placement }: { placement: AdPlacementName }) {
  const unit = useRef<HTMLModElement>(null);
  const alreadyRequested = useRef(false);
  const slotId = placementIds[placement];
  const serveAds = enabled && /^\d+$/.test(slotId);
  const isRail=placement==="rail-left" || placement==="rail-right";
  const showPreview = preview && !serveAds;

  useEffect(() => {
    if (!serveAds || !unit.current) return;

    let cancelled = false;
    const node = unit.current;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting) || alreadyRequested.current) {
          return;
        }
        observer.disconnect();
        // Skip hidden (responsive) or zero-width inventory.
        if (!node.getBoundingClientRect().width) return;
        alreadyRequested.current = true;
        void loadAdsense()
          .then(() => {
            if (!cancelled && node.isConnected) {
              (window.adsbygoogle = window.adsbygoogle || []).push({});
            }
          })
          .catch(() => {
            // Do not hide the editorial content when an ad network is unavailable.
          });
      },
      { rootMargin: "200px" },
    );
    observer.observe(node);
    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [serveAds, slotId]);

  if (!serveAds && !showPreview) return null;
  return (
    <aside class={`latente-ad latente-ad--${placement}`} aria-label="Anuncios">
      <span class="latente-ad__label">Anuncios</span>
      {serveAds ? (
        <ins
          ref={unit}
          class="adsbygoogle latente-ad__unit"
          style={{ display: "block" }}
          data-ad-client={publisherId}
          data-ad-slot={slotId}
          data-ad-format={isRail ? "vertical" : placement === "side" ? "rectangle" : "horizontal"}
          data-full-width-responsive={isRail?"false":"true"}
        />
      ) : (
        <div class="latente-ad__preview" aria-label="Previsualización, no es un anuncio real">
          Espacio publicitario · vista previa
        </div>
      )}
    </aside>
  );
}

/**
 * The original owner-provided Adsterra code is loaded in an actual HTML page
 * (public/ads/adsterra-300x250.html) on Railway\x27s separate service origin.
 * That lets the iframe retain normal origin semantics while the main site stays isolated.
 *
 * A blocked provider or no-fill must not leave a permanent empty 300x250 card.
 * The message only confirms markup was mounted, never billable impressions.
 */
export function AdsterraDisplayBanner({viewport}: {viewport:"mobile"|"desktop"}) {
  const frame=useRef<HTMLIFrameElement>(null);
  const [visible,setVisible]=useState(false);
  const [status,setStatus]=useState<"loading"|"markup"|"unavailable">("loading");

  useEffect(()=>{
    const query=window.matchMedia("(max-width: 800px)");
    const sync=()=>setVisible(viewport==="mobile" ? query.matches : !query.matches);
    sync();
    query.addEventListener("change",sync);
    return ()=>query.removeEventListener("change",sync);
  },[viewport]);

  useEffect(()=>{
    if(!visible) {
      setStatus("loading");
      return;
    }
    let confirmed=false;
    setStatus("loading");
    const onMessage=(event:MessageEvent)=>{
      if(event.source!==frame.current?.contentWindow || event.origin!=="https://nginx-production-c1c2.up.railway.app") return;
      if(event.data?.source!=="latente-adsterra-banner"||event.data?.status!=="markup-present") return;
      confirmed=true;
      setStatus("markup");
    };
    window.addEventListener("message",onMessage);
    const timeout=window.setTimeout(()=>{
      if(!confirmed) setStatus("unavailable");
    },8000);
    return ()=>{
      window.removeEventListener("message",onMessage);
      window.clearTimeout(timeout);
    };
  },[visible]);

  if(!visible || status==="unavailable") return null;
  return (
    <aside class={`latente-display-ad latente-display-ad--${viewport}`} aria-label="Publicidad de Adsterra">
      <iframe
        ref={frame}
        title="Banner publicitario externo"
        class="latente-display-ad__frame"
        width="300" height="250"
        loading="eager"
        sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
        referrerPolicy="strict-origin-when-cross-origin"
        src="https://nginx-production-c1c2.up.railway.app/ads/adsterra-300x250.html"
      />
    </aside>
  );
}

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

/**
 * Official affiliate creatives supplied by the owner.
 * Only one Bannerflow campaign is injected according to viewport width.
 * Reused at the top of Home, sport hubs, leagues, cups and championships.
 * Keep the lower responsible-gaming notice without repeating a top caption.
 */
const betssonCreatives = {
  mobile: "https://c.bannerflow.net/a/6687b6185c0c75372b08a43f?did=657fff592225a91f2b2e2296&deeplink=on&adgroupid=6687b6185c0c75372b08a446&redirecturl=https://record.caba.betsson.bet.ar/_wWgR2CkEwCnFzZ2jGQhZiWiIpv4mgE0q/1&media=208343&campaign=1",
  desktop: "https://c.bannerflow.net/a/6a35541c1a5b863d11126646?did=657fff592225a91f2b2e2296&deeplink=on&adgroupid=6687b6185c0c75372b08a446&redirecturl=https://record.caba.betsson.bet.ar/_wWgR2CkEwCk7nqAkBHEfy9Z9mTUf6nDH/1&media=210836&campaign=1",
} as const;


type BannerStatus = "loading" | "creative" | "fallback";

// A rendered element is a best-effort signal, not a billable impression.
// Only Bannerflow / the affiliate platform can confirm real impressions.
function hasBannerArtwork(host: HTMLElement): boolean {
  const media = host.querySelectorAll<HTMLElement>("iframe, img, video, canvas, svg, object, embed");
  for (const node of media) {
    const rect = node.getBoundingClientRect();
    const width = rect.width || Number(node.getAttribute("width")) || 0;
    const height = rect.height || Number(node.getAttribute("height")) || 0;
    if (width >= 90 && height >= 35) return true;
  }
  for (const node of host.querySelectorAll<HTMLElement>("a, div, span")) {
    if (!node.offsetWidth || !node.offsetHeight) continue;
    if (getComputedStyle(node).backgroundImage !== "none" && node.offsetWidth >= 90 && node.offsetHeight >= 35) {
      return true;
    }
  }
  return false;
}

function recordBannerState(status: "creative" | "fallback", variant: string, reason: string) {
  // Analytics only when previously accepted. Events do not measure real
  // provider impressions and may themselves be blocked by privacy tools.
  try {
    const consent = JSON.parse(localStorage.getItem("latente-cookie-preferences-v1") || "null");
    if (consent !== "all" && consent !== "analytics") return;
    const win = window as Window & { dataLayer?: Record<string, string>[] };
    win.dataLayer?.push({
      event: "latente_betsson_slot_status",
      ad_provider: "betsson_bannerflow",
      ad_variant: variant,
      ad_result: status === "creative" ? "visual_candidate" : "fallback_editorial",
      ad_reason: reason,
    });
  } catch {
    // Analytics must never affect the banner or editorial fallback.
  }
}

export function BetssonResponsiveBanner() {
  const mountRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<BannerStatus>("loading");

  useEffect(() => {
    const currentHost = mountRef.current;
    if (!currentHost) return;
    const host: HTMLDivElement = currentHost;
    const mobileViewport = window.matchMedia("(max-width: 800px)");
    let disposeCurrent = () => {};

    function syncBanner() {
      // Tear down the old campaign on breakpoint changes. Do not retry on
      // blocked clients: respect their browser choices.
      disposeCurrent();
      host.replaceChildren();
      setStatus("loading");
      const variant = mobileViewport.matches ? "mobile" : "desktop";
      let settled = false;
      const script = document.createElement("script");
      script.src = betssonCreatives[variant];
      script.async = true;

      const complete = (outcome: "creative" | "fallback", reason: string) => {
        if (settled) return;
        settled = true;
        setStatus(outcome);
        recordBannerState(outcome, variant, reason);
        observer.disconnect();
        window.clearTimeout(deadline);
        if (outcome === "fallback") host.replaceChildren();
      };
      const check = () => {
        if (hasBannerArtwork(host)) complete("creative", "artwork_detected");
      };
      const observer = new MutationObserver(check);
      observer.observe(host, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["src", "style", "class", "width", "height"],
      });
      // Some networks return 200 yet render no artwork. Never leave an
      // indefinite blank area in the Home.
      const deadline = window.setTimeout(() => {
        check();
        if (!settled) complete("fallback", "no_visible_artwork");
      }, 10000);
      script.addEventListener("load", check, { once: true });
      script.addEventListener("error", () => complete("fallback", "script_error"), { once: true });
      host.appendChild(script);
      disposeCurrent = () => {
        settled = true;
        observer.disconnect();
        window.clearTimeout(deadline);
        script.remove();
      };
    }

    syncBanner();
    mobileViewport.addEventListener("change", syncBanner);
    return () => {
      mobileViewport.removeEventListener("change", syncBanner);
      disposeCurrent();
      host.replaceChildren();
    };
  }, []);

  return (
    <aside
      class={"latente-ad latente-ad--betsson latente-ad--betsson-" + status}
      aria-label={status === "fallback" ? "APPES, asesoramiento legal y contable asistido por inteligencia artificial" : "Publicidad oficial de Betsson para mayores de 18 años"}
    >
      <div
        ref={mountRef}
        class="latente-ad__betsson-unit"
        style={{ display: status === "fallback" ? "none" : undefined }}
        aria-hidden={status === "fallback" ? "true" : undefined}
      />
      {status === "fallback" ? (
        <a
          class="latente-betsson-fallback appes-fallback-banner"
          href="https://appes.lat/"
          target="_blank"
          rel="noopener noreferrer sponsored"
          aria-label="APPES: asesoramiento profesional, legal y contable potenciado por IA. Abrir APPES."
        >
          <img
            src="/images/appes-animated-fallback-872x121.svg?v=20261119-smooth"
            alt="APPES. Asesoramiento profesional, legal y contable potenciado por inteligencia artificial."
            width="872"
            height="121"
            loading="eager"
            decoding="async"
          />
        </a>
      ) : (
        <small class="latente-ad__betsson-note">Jugá responsablemente. Solo mayores de 18 años.</small>
      )}
    </aside>
  );
}

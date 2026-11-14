import { useEffect, useRef } from "preact/hooks";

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
 * Official affiliate creatives supplied by the owner.
 * Only one Bannerflow campaign is injected according to viewport width.
 * Reused at the top of Home, sport hubs, leagues, cups and championships.
 * Keep the lower responsible-gaming notice without repeating a top caption.
 */
const betssonCreatives = {
  mobile: "https://c.bannerflow.net/a/6687b6185c0c75372b08a43f?did=657fff592225a91f2b2e2296&deeplink=on&adgroupid=6687b6185c0c75372b08a446&redirecturl=https://record.caba.betsson.bet.ar/_wWgR2CkEwCnFzZ2jGQhZiWiIpv4mgE0q/1&media=208343&campaign=1",
  desktop: "https://c.bannerflow.net/a/6a35541c1a5b863d11126646?did=657fff592225a91f2b2e2296&deeplink=on&adgroupid=6687b6185c0c75372b08a446&redirecturl=https://record.caba.betsson.bet.ar/_wWgR2CkEwCk7nqAkBHEfy9Z9mTUf6nDH/1&media=210836&campaign=1",
} as const;

export function BetssonResponsiveBanner() {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = mountRef.current;
    if (!host) return;
    const mobileViewport = window.matchMedia("(max-width: 800px)");
    let currentFrame: HTMLIFrameElement | null = null;

    const syncBanner = () => {
      const variant = mobileViewport.matches ? "mobile" : "desktop";
      if (host.dataset.betssonVariant === variant) return;
      host.dataset.betssonVariant = variant;
      host.replaceChildren();

      // Bannerflow supplies an actual script tag, not an image or referral link.
      // Render it inside a separate HTML document, where document.write-based
      // third-party tags work without overwriting the main Preact application.
      const iframe = document.createElement("iframe");
      iframe.title = variant === "desktop" ? "Banner oficial Betsson para PC" : "Banner oficial Betsson para celular";
      iframe.setAttribute("sandbox", "allow-scripts allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation");
      iframe.setAttribute("scrolling", "no");
      iframe.style.cssText = "display:block;width:100%;height:100%;border:0;background:transparent;";
      iframe.referrerPolicy = "strict-origin-when-cross-origin";
      iframe.loading = "eager";
      const url = betssonCreatives[variant].replaceAll("&", "&amp;").replaceAll('"', "&quot;");
      iframe.srcdoc = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>
        html,body{margin:0;padding:0;width:100%;background:transparent;overflow:hidden}
        body{display:flex;align-items:flex-start;justify-content:center;min-height:0}
        body>iframe,body>img,body>div,body>ins{max-width:100%}
      </style></head><body><script async src="${url}"></` + `script></body></html>`;
      currentFrame = iframe;
      host.appendChild(iframe);
    };

    syncBanner();
    mobileViewport.addEventListener("change", syncBanner);
    return () => {
      mobileViewport.removeEventListener("change", syncBanner);
      currentFrame = null;
      host.replaceChildren();
    };
  }, []);

  return (
    <aside class="latente-ad latente-ad--betsson" aria-label="Publicidad oficial de Betsson para mayores de 18 años">
      <div ref={mountRef} class="latente-ad__betsson-unit" />
      <small class="latente-ad__betsson-note">Jugá responsablemente. Solo mayores de 18 años.</small>
    </aside>
  );
}

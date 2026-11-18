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
    latenteManageCookies?: () => void;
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


/**
 * Home-only Adsterra display inventory supplied by the publisher.
 * Never run third-party ad Javascript in the main document: sandbox it in a
 * separate, opaque-origin srcdoc frame with no top-navigation permission.
 * The placement is loaded only after explicit advertising consent.
 */
const adsterraDisplayUnits = {
  desktop: {
    key: "029c531eb87ee44e4740cd8714177a0d",
    url: "https://czernik.org/22/029c531eb87ee44e4740cd8714177a0d",
    width: 300,
    height: 250,
  },
  mobile: {
    key: "33ca3d18a03c73018b5986d4667f35ed",
    url: "https://czernik.org/22/33ca3d18a03c73018b5986d4667f35ed",
    width: 320,
    height: 50,
  },
} as const;

function hasAdvertisingConsent(): boolean {
  try {
    return JSON.parse(localStorage.getItem("latente-cookie-preferences-v1") || "null") === "all";
  } catch {
    return false;
  }
}

export function LatenteDisplayBanner() {
  const frame = useRef<HTMLIFrameElement>(null);
  const [allowed, setAllowed] = useState(hasAdvertisingConsent);
  const [mobile, setMobile] = useState(() => window.matchMedia("(max-width: 800px)").matches);
  const [ready, setReady] = useState(false);
  const unit = mobile ? adsterraDisplayUnits.mobile : adsterraDisplayUnits.desktop;

  useEffect(() => {
    const query = window.matchMedia("(max-width: 800px)");
    const onResize = () => setMobile(query.matches);
    query.addEventListener("change", onResize);
    return () => query.removeEventListener("change", onResize);
  }, []);

  useEffect(() => {
    const update = () => setAllowed(hasAdvertisingConsent());
    window.addEventListener("latente:consent-updated", update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener("latente:consent-updated", update);
      window.removeEventListener("storage", update);
    };
  }, []);

  useEffect(() => {
    // A request accepted by the ad provider is not the same as a creative
    // rendered: reveal this slot only after its isolated document sees ad markup.
    const onMessage = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow) return;
      if (event.data?.kind === "latente-adsterra-creative" && event.data?.key === unit.key) {
        setReady(true);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [unit.key]);

  useEffect(() => {
    setReady(false);
    if (!allowed || !frame.current) return;
    // Keep the provider outside the main page. srcdoc inherits the site's CSP.
    // Its sandbox has an opaque origin, without allow-same-origin or navigation.
    const activeFrame = frame.current;
    const nonce = document.querySelector<HTMLScriptElement>("script[nonce]")?.nonce || "";
    const nonceAttribute = nonce ? ' nonce="' + nonce + '"' : "";
    const options = JSON.stringify({
      key: unit.key, format: "iframe", height: unit.height, width: unit.width, params: {},
    });
    const observerScript =
      '(function(){var notify=function(){'
      + 'if(document.querySelector("iframe[src],img[src]"))'
      + 'parent.postMessage({kind:"latente-adsterra-creative",key:' + JSON.stringify(unit.key) + '},"*");'
      + '};new MutationObserver(notify).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["src"]});'
      + 'addEventListener("load",notify);notify();})();';
    activeFrame.srcdoc = '<!doctype html><html><head><meta charset="utf-8">'
      + '<meta name="viewport" content="width=device-width,initial-scale=1"></head>'
      + '<body style="margin:0;overflow:hidden;background:transparent">'
      + '<script' + nonceAttribute + '>window.atOptions=' + options + ';'
      + observerScript + '</scr' + 'ipt>'
      + '<script' + nonceAttribute + ' src="' + unit.url + '"></scr' + 'ipt>'
      + '</body></html>';
    return () => { if (activeFrame.isConnected) activeFrame.srcdoc = ""; };
  }, [allowed, unit.key]);

  return (
    <aside class="latente-display-ad" aria-label="Anuncio"
      data-loaded={allowed && ready ? "true" : "false"}>
      {allowed && (
        <iframe
          key={unit.key}
          ref={frame}
          class="latente-display-ad__frame"
          title="Anuncio deportivo"
          width={unit.width}
          height={unit.height}
          scrolling="no"
          loading="eager"
          referrerPolicy="strict-origin-when-cross-origin"
          sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
        />
      )}
    </aside>
  );
}

export function BetssonResponsiveBanner() {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = mountRef.current;
    if (!host) return;
    const mobileViewport = window.matchMedia("(max-width: 800px)");

    const syncBanner = () => {
      const variant = mobileViewport.matches ? "mobile" : "desktop";
      if (host.dataset.betssonVariant === variant) return;
      // Insert the owner's original Bannerflow script into the page.
      // The previous sandboxed srcdoc iframe could block the provider's
      // normal creative rendering, click tracking and redirects.
      host.replaceChildren();
      host.dataset.betssonVariant = variant;
      const script = document.createElement("script");
      script.src = betssonCreatives[variant];
      script.async = true;
      script.addEventListener("error", () => {
        host.dataset.betssonError = "network";
      }, { once: true });
      host.appendChild(script);
    };

    syncBanner();
    mobileViewport.addEventListener("change", syncBanner);
    return () => {
      mobileViewport.removeEventListener("change", syncBanner);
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

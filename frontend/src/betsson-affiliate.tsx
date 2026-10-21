import "./betsson-affiliate.css";

/**
 * The account acceptance email alone does not authorize a campaign creative.
 * Closed by default: no traffic, images, tracking or offer is sent to Betsson
 * until Betsson provides a jurisdiction-specific affiliate link and approved
 * banner AND written compliance clearance has been recorded in Railway.
 * The user must confirm 18+ and the jurisdiction; GeoIP must also be AR.
 * Province is voluntarily selected (not independently verified).
 */
type Audience = {
  country: string;
  province: string;
  geoCountry: string | null | undefined;
  adult: boolean;
};
export type BetssonPlacement = {
  region: "CABA" | "PBA";
  href: string;
  banner: string;
};

const CONFIG = {
  CABA: {
    enabled: import.meta.env.VITE_BETSSON_APPROVED_CABA === "true",
    href: import.meta.env.VITE_BETSSON_LINK_CABA || "",
    banner: import.meta.env.VITE_BETSSON_BANNER_CABA || "",
  },
  PBA: {
    enabled: import.meta.env.VITE_BETSSON_APPROVED_PBA === "true",
    href: import.meta.env.VITE_BETSSON_LINK_PBA || "",
    banner: import.meta.env.VITE_BETSSON_BANNER_PBA || "",
  },
} as const;

function validHttps(value: string): string | null {
  const raw = value.trim();
  if (!raw || !/^https:\/\//i.test(raw)) return null;
  try {
    const url = new URL(raw);
    return url.protocol === "https:" && url.hostname && !url.username &&
      !url.password ? raw : null;
  } catch {
    return null;
  }
}

export function getBetssonPlacement(audience: Audience): BetssonPlacement | null {
  if (!audience.adult || audience.country !== "AR" || audience.geoCountry !== "AR")
    return null;
  if (audience.province !== "CABA" && audience.province !== "PBA") return null;
  const region = audience.province;
  const details = CONFIG[region];
  if (!details.enabled) return null;
  const href = validHttps(details.href);
  const banner = validHttps(details.banner);
  if (!href || !banner) return null;
  return { region, href, banner };
}

export function BetssonAffiliatePlacement({placement}: {placement: BetssonPlacement | null}) {
  if (!placement) return null;
  const region = placement.region === "CABA" ?
    "Ciudad Autónoma de Buenos Aires" : "Provincia de Buenos Aires";
  return <aside class="betsson-affiliate-ad" aria-label="Publicidad de apuestas para mayores de edad">
    <div class="betsson-affiliate-label">
      Publicidad · enlace de afiliado · {region}
    </div>
    <a class="betsson-affiliate-media" href={placement.href} target="_blank"
      rel="sponsored nofollow noopener noreferrer"
      aria-label={`Publicidad oficial de Betsson para ${region}, solo mayores de 18 años`}>
      <img src={placement.banner} alt="Banner publicitario oficial proporcionado por Betsson"
        loading="lazy" decoding="async"/>
    </a>
    <div class="betsson-affiliate-warning">
      <strong>+18 · EL JUGAR COMPULSIVAMENTE ES PERJUDICIAL PARA LA SALUD</strong>
    </div>
    <p class="betsson-affiliate-disclosure">
      Contenido publicitario identificado. Latente puede recibir comisiones por
      actividad válida. Sujeto a las condiciones y restricciones de la jurisdicción.
      No existen ganancias garantizadas. Apostá responsablemente.
    </p>
  </aside>;
}

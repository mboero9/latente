import { IdentityImage } from "./identity-image";
import { FLAGS_IMAGES } from "./media-catalog";

/**
 * Real flag images rather than OS-dependent emoji glyphs (which can become
 * AR/PT/EG text on some desktop systems). All codes are allowlisted here.
 * England, Scotland, Wales and Northern Ireland have specific flag images.
 */
export const HISTORIC_COUNTRIES: Record<string,string> = {
  "Argentina": "ar", "Uruguay": "uy", "Brasil": "br",
  "Portugal": "pt", "España": "es", "Italia": "it",
  "Egipto": "eg", "Alemania": "de", "Francia": "fr",
  "México": "mx", "Estados Unidos": "us", "Japón": "jp",
  "Camerún": "cm", "Ghana": "gh", "Nigeria": "ng",
  "Arabia Saudita": "sa", "Costa de Marfil": "ci",
  "Paraguay": "py", "Chile": "cl", "Perú": "pe",
  "Países Bajos": "nl", "Inglaterra": "gb-eng",
  "Escocia": "gb-sct", "Gales": "gb-wls",
  "Irlanda del Norte": "gb-nir", "Hungría": "hu",
  "Austria": "at", "Checoslovaquia": "cz",
  "Estados Unidos de América": "us", "Sudáfrica": "za",
  "Australia": "au", "Canadá": "ca", "Rusia": "ru", "Serbia": "rs",
  "Noruega": "no", "Corea del Sur": "kr", "Reino Unido": "gb",
  "China": "cn", "Mónaco": "mc", "Suiza": "ch", "Bermudas": "bm",
  "Bélgica":"be", "Catar":"qa", "Irán":"ir", "India":"in",
  "Malasia":"my", "Polonia":"pl", "Emiratos Árabes Unidos":"ae",
  "Ecuador":"ec", "Colombia":"co", "República Checa":"cz",
};
export function HistoricFlag({ country, compact = false }: {
  country: string; compact?: boolean;
}) {
  const countries = country.split("/").map(x => x.trim());
  return <span class="historic-flags" title={country} aria-label={country}>
    {countries.map((name, i) => <FlagPart key={i} name={name} compact={compact}/>)}
  </span>;
}

function FlagPart({name,compact}: {name:string;compact:boolean}) {
  const code = HISTORIC_COUNTRIES[name];
  return <IdentityImage class={compact?"historic-flag-img compact":"historic-flag-img"}
    width={compact?22:28} height={compact?17:21}
    sources={[FLAGS_IMAGES[code],code?`https://flagcdn.com/40x30/${code}.png`:undefined]}
    fallback={<span class="historic-flag-fallback" aria-hidden="true">
      {code?.split("-")[0].toUpperCase() || name.slice(0,2).toUpperCase()}
    </span>}/>;
}

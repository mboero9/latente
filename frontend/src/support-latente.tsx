import { useEffect, useState } from "preact/hooks";
import type { Language } from "./i18n";
import { cafecitoUrl } from "./support-config";

const labels: Record<Language, string> = {
  es: "Apoyá a Latente con un cafecito",
  en: "Support Latente with a coffee",
  pt: "Apoie o Latente com um cafezinho",
};

let config: Promise<unknown> | null = null;
function loadConfig() {
  config ??= fetch("/monetizacion.json", {cache: "no-cache"})
    .then(response => response.ok ? response.json() : null)
    .catch(() => null);
  return config;
}

/** Tip button for the footer; renders nothing until the owner sets a Cafecito user. */
export function SupportLatente({language}: {language: Language}) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    loadConfig().then(value => { if (active) setUrl(cafecitoUrl(value)); });
    return () => { active = false; };
  }, []);
  if (!url) return null;
  return <a class="footer-cafecito" href={url} target="_blank" rel="noopener noreferrer">
    <span aria-hidden="true">☕</span> {labels[language]}
  </a>;
}

import { useEffect, useState } from "preact/hooks";
import type { Language } from "./i18n";

const toLanguage = (value: string | null): Language => value?.startsWith("en") ? "en" : value?.startsWith("pt") ? "pt" : "es";
/** Sigue el selector de idioma del encabezado, que actualiza <html lang>. */
export function useSiteLanguage(): Language {
  const [language, setLanguage] = useState<Language>(() => {
    try { return toLanguage(localStorage.getItem("latente-language")); } catch { return "es"; }
  });
  useEffect(() => {
    const root = document.documentElement;
    const observer = new MutationObserver(() => setLanguage(toLanguage(root.lang)));
    observer.observe(root, { attributes: true, attributeFilter: ["lang"] });
    return () => observer.disconnect();
  }, []);
  return language;
}

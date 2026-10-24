/** Shared presentation locale. The ISO dates used by API queries stay unchanged. */
export function uiLocale(): string {
  let language = typeof document === "undefined" ? "es" : document.documentElement.lang;
  try { language = localStorage.getItem("latente-language") || language; } catch { /* storage may be disabled */ }
  return language.startsWith("en") ? "en-US" : language.startsWith("pt") ? "pt-BR" : "es-AR";
}

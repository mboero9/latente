import { useEffect, useState } from "preact/hooks";
import type { Language } from "./i18n";

type Translator = typeof import("./i18n");
const originalText: Translator["translateText"] = value => value;

/** Spanish visits never download or scan the translation catalogues. */
export function useLanguage(language: Language) {
  const [translator, setTranslator] = useState<Translator | null>(null);
  useEffect(() => {
    document.documentElement.lang = language === "pt" ? "pt-BR" : language;
    let active = true;
    let stop: (() => void) | undefined;
    if (translator) stop = translator.observeLanguage(language);
    else if (language !== "es") {
      void import("./i18n").then(module => {
        if (active) setTranslator(module);
      }).catch(() => { /* Keep canonical content readable if the chunk is offline. */ });
    }
    return () => { active = false; stop?.(); };
  }, [language, translator]);
  return translator?.translateText || originalText;
}

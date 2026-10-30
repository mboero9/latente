import type { Language } from "./i18n";
import "./whatsapp-channel.css";

const labels: Record<Language, string> = {
  es: "Seguí el canal de Latente en WhatsApp (abre en otra pestaña)",
  en: "Follow Latente on WhatsApp (opens in a new tab)",
  pt: "Siga o canal do Latente no WhatsApp (abre em outra aba)",
};

export function WhatsAppChannel({language}: {language: Language}) {
  return <a class="whatsapp-channel" data-no-translate
    href="https://whatsapp.com/channel/0029Vb927Xm2ER6eBGynbD2b"
    target="_blank" rel="noopener noreferrer"
    aria-label={labels[language]} title={labels[language]}>
    <svg viewBox="0 0 24 24" width="25" height="25" aria-hidden="true" focusable="false">
      <path fill="currentColor" d="M20.52 3.48A11.88 11.88 0 0 0 12.06 0C5.47 0 .1 5.37.1 11.96c0 2.11.55 4.17 1.6 5.98L0 24l6.24-1.64a11.95 11.95 0 0 0 5.82 1.49h.01c6.59 0 11.96-5.37 11.96-11.96a11.88 11.88 0 0 0-3.51-8.41ZM12.06 21.83a9.9 9.9 0 0 1-5.05-1.38l-.36-.21-3.7.97.99-3.61-.24-.37a9.88 9.88 0 0 1-1.52-5.27c0-5.48 4.46-9.94 9.95-9.94a9.87 9.87 0 0 1 7.03 2.91 9.87 9.87 0 0 1 2.91 7.04c0 5.48-4.47 9.86-10.01 9.86Zm5.46-7.44c-.3-.15-1.77-.87-2.04-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.67-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.49s1.07 2.89 1.22 3.09c.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.7.63.71.23 1.36.2 1.87.12.57-.09 1.77-.72 2.02-1.42.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35Z"/>
    </svg>
    <span>WhatsApp</span>
  </a>;
}

const instagramLabels: Record<Language, string> = {
  es: "Seguinos en Instagram: @latente.cfd (abre en otra pestaña)",
  en: "Follow Latente on Instagram: @latente.cfd (opens in a new tab)",
  pt: "Siga o Latente no Instagram: @latente.cfd (abre em outra aba)",
};

/** Official Instagram profile; drawn as an accessible, self-contained 3D-styled link. */
export function InstagramChannel({language}: {language: Language}) {
  return <a class="instagram-channel" data-no-translate
    href="https://www.instagram.com/latente.cfd/"
    target="_blank" rel="noopener noreferrer"
    aria-label={instagramLabels[language]} title={instagramLabels[language]}>
    <svg viewBox="0 0 24 24" width="25" height="25"
      aria-hidden="true" focusable="false" fill="none" stroke="currentColor"
      stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
      <rect x="2.5" y="2.5" width="19" height="19" rx="5.5"/>
      <circle cx="12" cy="12" r="4.3"/>
      <circle cx="17.9" cy="6.5" r="1.2" fill="currentColor" stroke="none"/>
    </svg>
  </a>;
}

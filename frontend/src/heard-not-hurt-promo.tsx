/** A deliberately non-commercial promotion for the anti-bullying initiative.
 *  Responsive, accessible rendition of the approved calm-purple 3D artwork.
 *  The full card is a voluntary outbound link, with no tracking or auto-redirect.
 */
export function HeardNotHurtPromo() {
  return (
    <a
      class="hnh-promo"
      href="https://heardnothurt.org/#inicio"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Heard Not Hurt: un espacio de apoyo para contar lo que pasa y pedir ayuda sin miedo, iniciativa sin fines de lucro"
    >
      <span class="hnh-promo__brand">
        <img
          class="hnh-promo__wordmark"
          src="/heardnothurt-logo.png"
          width="188"
          height="45"
          alt="Heard Not Hurt"
          loading="lazy"
          decoding="async"
        />
        <span class="hnh-promo__nonprofit">
          <span aria-hidden="true">♡</span> Sin fines de lucro
        </span>
      </span>
      <span class="hnh-promo__eyebrow">NO TE CALLES · ESTAMOS PARA ESCUCHARTE</span>
      <span class="hnh-promo__visual" aria-hidden="true">
        <svg viewBox="0 0 330 188" xmlns="http://www.w3.org/2000/svg" fill="none" role="presentation">
          <defs>
            <linearGradient id="hnhTile" x1="107" y1="12" x2="218" y2="145" gradientUnits="userSpaceOnUse">
              <stop stopColor="#62508E"/>
              <stop offset="1" stopColor="#35265A"/>
            </linearGradient>
            <linearGradient id="hnhHand" x1="68" y1="107" x2="158" y2="169" gradientUnits="userSpaceOnUse">
              <stop stopColor="#D6ABC9"/>
              <stop offset="1" stopColor="#9375AA"/>
            </linearGradient>
            <linearGradient id="hnhHand2" x1="261" y1="103" x2="185" y2="169" gradientUnits="userSpaceOnUse">
              <stop stopColor="#D6ABC9"/>
              <stop offset="1" stopColor="#9274AA"/>
            </linearGradient>
            <linearGradient id="hnhHeart" x1="166" y1="116" x2="166" y2="164" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FFC8A6"/>
              <stop offset="1" stopColor="#F0A17E"/>
            </linearGradient>
            <filter id="hnhDepth" x="-30%" y="-30%" width="170%" height="180%">
              <feDropShadow dx="0" dy="8" stdDeviation="8" floodColor="#130C2D" floodOpacity=".32"/>
            </filter>
          </defs>
          <path d="M32 153C91 111 112 106 163 128S268 128 300 92" stroke="#76619C" strokeWidth="32" opacity=".20"/>
          <path d="M103 169c-20-2-42-10-53-22-7-9-19-22-18-32 1-9 10-11 17-5l22 20-24-34c-6-10 1-18 9-17 4 0 7 4 10 8l31 37-9-24c-3-10 2-15 9-14 6 1 9 7 13 15l17 39c7 8 19 13 38 16l-16 38-46-25Z" fill="url(#hnhHand)" stroke="#CDA3C2" strokeWidth="1.6"/>
          <path d="M231 169c20-2 42-10 53-22 7-9 19-22 18-32-1-9-10-11-17-5l-22 20 24-34c6-10-1-18-9-17-4 0-7 4-10 8l-31 37 9-24c3-10-2-15-9-14-6 1-9 7-13 15l-17 39c-7 8-19 13-38 16l16 38 46-25Z" fill="url(#hnhHand2)" stroke="#CDA3C2" strokeWidth="1.6"/>
          <rect x="114" y="17" width="103" height="108" rx="28" fill="url(#hnhTile)" stroke="#806AA7" strokeWidth="2" filter="url(#hnhDepth)"/>
          <path d="M137 50c0-10 8-18 18-18h23c11 0 19 8 19 18v29c0 10-8 18-19 18h-18l-16 12V97c-4-3-7-9-7-15V50Z" fill="#D9CCEF"/>
          <path d="M156 51v24m22-24v24m-22-12h22" stroke="#35265A" strokeWidth="7" strokeLinecap="round"/>
          <circle cx="194" cy="91" r="10" fill="#F2A584"/>
          <path d="M164 164c-12-11-24-19-24-31 0-11 11-16 19-11l5 5 5-5c8-5 19 0 19 11 0 12-12 20-24 31Z" fill="url(#hnhHeart)" filter="url(#hnhDepth)"/>
          <path d="M236 37l10-10m-6 25 16-5" stroke="#F0AD90" strokeWidth="5" strokeLinecap="round"/>
        </svg>
      </span>
      <span class="hnh-promo__message">
        <strong class="hnh-promo__headline">¿Estás pasando por bullying?</strong>
        <span class="hnh-promo__description">
          Acá podés hablar, contar lo que pasa y pedir ayuda <strong>sin miedo</strong>.
          <strong> Te escuchamos, te ayudamos y promovemos</strong> un espacio seguro,
          incluso de forma anónima.
        </span>
      </span>
      <span class="hnh-promo__bottom">
        <span class="hnh-promo__cta">Pedí ayuda <span aria-hidden="true">↗</span></span>
        <span class="hnh-promo__domain">heardnothurt.org</span>
      </span>
      <span class="hnh-promo__social">♡ Iniciativa social de impacto positivo</span>
    </a>
  );
}

/** Heard Not Hurt: approved owner's artwork with separate official Argentine help lines.
 * The image links to the initiative. Telephone links are independent public services.
 */
export function HeardNotHurtPromo() {
  return (
    <section class="hnh-promo" aria-label="Heard Not Hurt y líneas públicas de orientación en Argentina">
      <a
        class="hnh-promo__art"
        href="https://heardnothurt.org/#inicio"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Conocer Heard Not Hurt, iniciativa sin fines de lucro. Acá podés hablar sin miedo, te escuchamos y te ayudamos."
      >
        <img
          src="/images/heard-not-hurt-argentina.avif"
          width="760"
          height="428"
          alt="Heard Not Hurt. Sin fines de lucro. No te calles: estamos para escucharte. ¿Estás pasando por bullying? Acá podés hablar sin miedo. Te escuchamos, te ayudamos y promovemos un espacio seguro, incluso de forma anónima."
          loading="lazy"
          decoding="async"
        />
      </a>
      <div class="hnh-promo__help">
        <p class="hnh-promo__help-heading">ARGENTINA · NÚMEROS DE AYUDA</p>
        <div class="hnh-promo__numbers">
          <a class="hnh-promo__number" href="tel:102">
            <strong>102</strong>
            <span>Escucha para chicas y chicos</span>
          </a>
          <a class="hnh-promo__number" href="tel:08002221197">
            <strong>0800-222-1197</strong>
            <span>Bullying y convivencia escolar</span>
          </a>
          <a class="hnh-promo__number" href="tel:137">
            <strong>137</strong>
            <span>Violencia familiar o sexual</span>
          </a>
          <a class="hnh-promo__number hnh-promo__number--urgent" href="tel:911">
            <strong>911</strong>
            <span>Emergencias y peligro inmediato</span>
          </a>
        </div>
        <p class="hnh-promo__note">Son líneas públicas oficiales, independientes de Heard Not Hurt. El 102 brinda orientación, no atiende emergencias.</p>
      </div>
    </section>
  );
}

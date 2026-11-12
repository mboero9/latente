import "./clausura-octavos-2026.css";

const source = "https://www.ligaprofesional.ar/notas/primera/2026/11/11/agenda-de-los-octavos-de-final-2/";
const bracketImage = "/social/clausura-2026/latente-clausura-2026-cuadro.webp";
const agendaImage = "/social/clausura-2026/latente-clausura-2026-instagram.jpg";

const fixtures = [
  ["Viernes", 20, "20:00", "Vélez", "Belgrano"],
  ["Sábado", 21, "15:00", "Defensa y Justicia", "Barracas Central"],
  ["Sábado", 21, "17:00", "Argentinos Juniors", "Independiente"],
  ["Domingo", 22, "16:00", "Rosario Central", "Gimnasia de Mendoza"],
  ["Domingo", 22, "19:00", "River Plate", "Lanús"],
  ["Domingo", 22, "22:00", "Instituto", "Huracán"],
  ["Lunes", 23, "17:00", "Gimnasia La Plata", "Newell’s"],
  ["Miércoles", 25, "21:00", "Boca Juniors", "Independiente Rivadavia"],
] as const;

export function ClausuraOctavos2026({ onBracket = false }: { onBracket?: boolean }) {
  return (
    <section class="clausura-octavos-2026 panel" aria-labelledby="clausura-octavos-heading">
      <h2 id="clausura-octavos-heading">Octavos de final del Clausura 2026</h2>
      <a class="clausura-octavos-image" href={bracketImage}
        target="_blank" rel="noopener" aria-label="Abrir el cuadro completo en tamaño original">
        <picture>
          <source media="(max-width: 640px)" srcSet={agendaImage} width={1080} height={1350} />
          <img src={bracketImage} width={1500} height={904}
            decoding="async" alt="Cuadro del Clausura 2026 con los ocho cruces de octavos" />
        </picture>
      </a>
      <details>
        <summary>Ver los cruces y horarios en texto</summary>
        <ul>
          {fixtures.map(([day, date, hour, home, away]) => (
            <li key={home}>
              <strong>{home} vs. {away}</strong>
              <span>{day} {date}/11 · {hour}</span>
            </li>
          ))}
        </ul>
      </details>
      <p class="updated">
        Hora argentina · <a href={source} target="_blank" rel="noopener">Programación de la Liga Profesional ↗</a>
        {!onBracket && <> · <a href="#/bracket/128">Cuadro de playoffs de Latente</a></>}
      </p>
    </section>
  );
}

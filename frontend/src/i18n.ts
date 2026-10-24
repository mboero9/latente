// Bilingual presentation: Spanish content remains canonical, with explicit English
// phrases and safe rules for dynamic UI strings. No paid translation API.
import { EXTENDED_EN } from "./i18n-extended.ts";
import { EXTRA_EN } from "./i18n-en-more.ts";
import { PT_BR } from "./i18n-pt.ts";
import { SPORTS_EN, SPORTS_PT } from "./i18n-sports.ts";
import { INDIVIDUAL_EN, INDIVIDUAL_PT } from "./i18n-individual-sports.ts";
import { WATCH_SOURCES_EN, WATCH_SOURCES_PT } from "./i18n-watch-sources.ts";
import { UI_COMPLETIONS_EN, UI_COMPLETIONS_PT } from "./i18n-editorial-completions.ts";
import { UI_AUDIT_EN, UI_AUDIT_PT } from "./i18n-ui-audit.ts";
export type Language = "es" | "en" | "pt";
const dictionary: Record<string, string> = {
  "LATENTE.CFD - Clubes, Fútbol y Deportes": "LATENTE.CFD - Clubs, Football and Sports",
  "Cuota de consultas agotada": "Daily API request quota exhausted",
  "Mostramos la última información disponible; puede estar desactualizada.": "Showing the latest available information; it may be out of date.",
  "Se conserva la última copia; las consultas se reanudan al renovar la cuota diaria.": "Last saved scores remain visible; updates resume when the daily API quota resets.",
  "Dónde ver el partido": "Where to watch the match",
  "📺 Dónde ver · Plataformas oficiales": "📺 Watch · Official platforms",
  "📺 Ver": "📺 Watch",
  "← Volver al partido": "← Back to match",
  "Plataformas oficiales para consultar": "Official streaming platforms",
  "Otras agendas legales": "Other legal viewing schedules",
  "LATENTE.CFD · TRANSMISIONES LEGALES": "LATENTE.CFD · OFFICIAL STREAMING",
  "Pago": "Paid",
  "Gratis según evento": "Free for selected events",
  "Registro / TV paga": "Sign-in / paid TV",
  "Cargando partido…": "Loading match…",
  "Por ahora no hay una plataforma asignada a esta liga en nuestra guía. Consultá las agendas oficiales que aparecen abajo.": "We haven't mapped a platform to this league yet. Check the official schedules below.",
  "No son transmisiones confirmadas de este partido: son catálogos donde podés encontrar eventos disponibles y comprobar opciones gratuitas o de pago.": "These are not confirmed broadcasts of this match. Check the official catalogs for free or paid events.",
  "Partidos": "Matches",
  "Ligas": "Leagues",
  "Posiciones": "Standings",
  "Goleadores": "Top scorers",
  "Equipos": "Teams",
  "COMPETICIONES": "COMPETITIONS",
  "ARGENTINA": "ARGENTINA",
  "INTERNACIONAL": "INTERNATIONAL",
  "Todos los partidos": "All matches",
  "Buscar liga": "Search leagues",
  "Buscar una liga o un país": "Search for a league or country",
  "Buscar equipo": "Search teams",
  "Explorar todas las ligas": "Explore all leagues",
  "latente.cfd - Clubes, Fútbol y Deportes": "latente.cfd - Clubs, Football & Sports",
  "LA JORNADA": "MATCHDAY",
  "EN FOCO": "SPOTLIGHT",
  "En juego": "Live",
  "En vivo": "Live",
  "Todos": "All",
  "Hoy": "Today",
  "Ayer": "Yesterday",
  "Mañana": "Tomorrow",
  "Horarios": "Time zone",
  "Hora argentina": "Argentina time",
  "Tabla": "Table",
  "Temporada": "Season",
  "Ligas y copas": "Leagues and cups",
  "EL MAPA DEL FÚTBOL": "THE FOOTBALL MAP",
  "Mostrar más ligas": "Show more leagues",
  "Equipo": "Team",
  "Jugador": "Player",
  "Goles": "Goals",
  "Asist.": "Assists",
  "Penales": "Penalties",
  "Estadio": "Stadium",
  "Ciudad": "City",
  "Fundación": "Founded",
  "Capacidad": "Capacity",
  "Próximos partidos": "Upcoming matches",
  "Últimos partidos": "Recent matches",
  "Últimos 5": "Last 5",
  "Cargando datos…": "Loading data…",
  "Reintentar": "Retry",
  "Sin datos": "No data",
  "Ver partido": "View match",
  "Siguiente": "Next",
  "Anterior": "Previous",
  "Ver equipo": "View team",
  "Volver a partidos": "Back to matches",
  "Sin partidos para esta fecha": "No matches on this date",
  "Todavía no hay una tabla disponible": "Standings are not available yet",
  "Sin goleadores disponibles": "Top scorers are not available",
  "No encontramos equipos": "No teams found",
  "No hay ligas disponibles": "No leagues available",
  "Estadísticas del partido": "Match statistics",
  "Todavía no hay estadísticas": "Statistics not available yet",
  "Sin cobertura estadística": "No statistics coverage",
  "Los resultados se actualizan solos": "Scores update automatically",
  "La carrera por el gol": "Top scorer race",
  "Partido": "Match",
  "Resultados": "Results",
  "Saltar al contenido": "Skip to content",
  "Navegación principal": "Main navigation",
  "Secciones de": "Sections of",
  "Elegir fecha de partidos": "Choose match date",
  "Filtrar competiciones": "Filter competitions",
  "No hay partidos sincronizados": "No synchronized matches",
  "Actualización automática detenida": "Automatic updates stopped",
  "API-Football limita algunas fechas o temporadas de tu plan": "API-Football restricts some dates or seasons on your plan",
  "No hay partidos disponibles para hoy": "No matches available today",
  "La clave funciona, pero el proveedor rechazó ciertas consultas por el plan contratado. Railway Hobby no amplía la cobertura de API-Football.": "The API key works, but your API-Football plan restricts some queries. Railway Hobby does not extend API-Football coverage.",
  "Mostramos los últimos datos recibidos. Revisá la hora de actualización.": "Showing the latest received data. Check the last update time.",
  "El catálogo puede estar cargado, aunque API-Football todavía no haya entregado encuentros para esta fecha.": "The league catalog is available, but API-Football has not provided matches for this date.",
  "Los marcadores se consultan automáticamente. La frescura depende de la cobertura y del plan de datos.": "Scores refresh automatically. Freshness depends on provider coverage and your data plan.",
  "Revisá la búsqueda o el estado de la sincronización.": "Check your search or synchronization status.",
  "Probá otro nombre o esperá a la primera sincronización.": "Try another name or wait for the first synchronization.",
  "Puede tratarse de una copa eliminatoria o de datos pendientes de sincronización.": "This may be a knockout competition or data awaiting synchronization.",
  "Las estadísticas aparecerán al completar la sincronización.": "Statistics will appear when synchronization completes.",
  "La fuente de datos puede tener cobertura limitada.": "The data provider may have limited coverage.",
  "La información no está disponible todavía.": "Information is not available yet.",
  "Los valores ausentes no se cuentan como cero.": "Missing values are not treated as zero.",
  "Esperando datos del proveedor": "Waiting for provider data",
  "Datos ficticios de demostración": "Fictional demo data",
  "Hora": "Time",
  "Fecha": "Date",
  "Minutos": "Minutes",
  "País": "Country",
  "Ver más": "See more",
  "Puntos": "Points",
  "Ganados": "Won",
  "Empatados": "Drawn",
  "Perdidos": "Lost",
  "Diferencia": "Difference",
  "Ligas disponibles": "Available leagues",
  "Ver tabla": "View standings",
  "Todos los derechos reservados.": "All rights reserved.",
  "Algunas fechas o temporadas no están disponibles": "Some dates or seasons are unavailable",
  "Algunos datos están restringidos por el plan de cobertura contratado.": "Some data is restricted by the current coverage plan.",
  "Las ligas están disponibles, pero todavía no hay partidos recibidos para esta fecha.": "Leagues are available, but no matches have been received for this date yet.",
  "Tabla parcial, no oficial.": "Partial, unofficial standings.",
  "Goles, tarjetas y jugadas": "Goals, cards and incidents",
  "Formación y táctica en cancha": "Starting lineup and tactical formation",
  "Jugador destacado": "Featured player",
  "Once inicial": "Starting XI",
  "Esquema sin informar": "Formation unavailable",
  "No hay posiciones en cancha informadas.": "Pitch positions not available.",
  "Once inicial todavía no disponible.": "Starting XI is not available yet.",
  "Ocultar suplentes": "Hide substitutes",
  "Las alineaciones y el dibujo táctico aparecerán cuando estén disponibles en los datos del encuentro.": "Lineups and tactics will appear when match data is available.",
  "Todavía no hay incidencias confirmadas para este encuentro.": "No confirmed match events are available yet.",
  "No hay calificaciones de jugadores para identificar un destacado. No asignamos un MVP sin datos.": "No player ratings are available. We do not select an MVP without data.",
  "Calificación del proveedor, no necesariamente MVP oficial.": "Provider rating; not necessarily the official MVP.",
  "Tarjeta": "Card",
  "Gol": "Goal",
  "Gol de penal": "Penalty goal",
  "Gol en contra": "Own goal",
  "Cambio": "Substitution",
  "Incidencia": "Event",
  "Último dato": "Last update",
  ...EXTENDED_EN,
  ...EXTRA_EN,
  ...SPORTS_EN,
  ...INDIVIDUAL_EN,
  ...WATCH_SOURCES_EN,
  ...UI_COMPLETIONS_EN,
  ...UI_AUDIT_EN,
};
// Keep Spanish as source of truth so switching languages never translates an
// already-translated DOM string (which used to break on EN → ES → EN).
const portugueseCatalogue: Record<string,string> = { ...PT_BR, ...SPORTS_PT, ...INDIVIDUAL_PT, ...WATCH_SOURCES_PT, ...UI_COMPLETIONS_PT, ...UI_AUDIT_PT };
const originals = new WeakMap<Text, { original: string; translated: string }>();
const attributeOriginals = new WeakMap<Element, Map<string,{original:string;translated:string}>>();
const rules: Record<Exclude<Language,"es">, Array<[RegExp,string]>> = {
  en: [
    [/^Ver (.+) ↗$/,"View $1 ↗"],
    [/^Dónde ver (.+) contra (.+)$/,"Where to watch $1 vs $2"],
    [/^Abrir detalles de (.+) contra (.+)$/,"Open details for $1 vs $2"],
    [/^Secciones de (.+)$/,"Sections of $1"],
    [/^Posiciones de (.+), (.+), temporada (\d+)$/,"Standings for $1, $2, season $3"],
    [/^Máximos asistidores · (.+)$/,"Top assists · $1"],
    [/(\d+) partidos\b/g,"$1 matches"],
    [/(\d+) torneos\b/g,"$1 tournaments"],
    [/(\d+) competiciones\b/g,"$1 competitions"],
    [/(\d+) goles\b/g,"$1 goals"],
    [/(\d+) más\b/g,"$1 more"],
    [/^Página (\d+)$/,"Page $1"],
    [/^Temporada (\d+)$/,"Season $1"],
    [/^Edición (\d+)$/,"Edition $1"],
    [/^Clubes participantes · Edición /,"Participating clubs · Season "],
    [/^Resultados y próximos partidos/,"Results and upcoming fixtures"],
    [/^Posiciones oficiales · /,"Official standings · "],
    [/^Fuente: /,"Source: "],
    [/^Última importación: /,"Last import: "],
    [/^Último dato: /,"Last update: "],
    [/^Última consulta: /,"Last request: "],
    [/^Última captura previa: /,"Last pre-match snapshot: "],
    [/^Actualizado: /,"Updated: "],
    [/^Importación pendiente\./,"Import pending."],
    [/^Cuota decimal · /,"Decimal odds · "],
    [/^Local · 1 · cuota /,"Home · 1 · odds "],
    [/^Empate · X · cuota /,"Draw · X · odds "],
    [/^Visitante · 2 · cuota /,"Away · 2 · odds "],
    [/^M(\d+) · /,"R$1 · "],
    [/^Partidos reales disponibles: /,"Available verified matches: "],
    [/ · fechas consultadas: /," · dates checked: "],
    [/^La importación gratuita se completa progresivamente\./,"Free-tier imports are completed progressively."],
    [/^Sin tabla oficial sincronizada /,"No official standings synchronized "],
    [/^Esperando datos del proveedor/,"Waiting for provider data"],
    [/^Ver información de cuotas/,"View odds information"],
    [/^Catálogo temporalmente no disponible: /,"Catalogue temporarily unavailable: "],
    [/^No hay partidos finalizados disponibles/,"No completed matches available"],
    [/^No hay partidos programados disponibles/,"No scheduled matches available"],
    [/^La cobertura depende de /,"Coverage depends on "],
    [/^Última actualización /,"Last updated "],
    [/^Datos importados, cobertura según competición/,"Imported data, coverage varies by competition"],
    [/^Archivo parcial; no es un historial completo/,"Partial archive; not a complete history"],
    [/^Cuota (?=\d)/,"Odds "]
  ],
  pt: [
    [/^Ver (.+) ↗$/,"Ver $1 ↗"],
    [/^Dónde ver (.+) contra (.+)$/,"Onde assistir $1 contra $2"],
    [/^Abrir detalles de (.+) contra (.+)$/,"Abrir detalhes de $1 contra $2"],
    [/^Secciones de (.+)$/,"Seções de $1"],
    [/^Posiciones de (.+), (.+), temporada (\d+)$/,"Classificação de $1, $2, temporada $3"],
    [/^Máximos asistidores · (.+)$/,"Líderes de assistências · $1"],
    [/(\d+) partidos\b/g,"$1 jogos"],
    [/(\d+) torneos\b/g,"$1 torneios"],
    [/(\d+) competiciones\b/g,"$1 competições"],
    [/(\d+) goles\b/g,"$1 gols"],
    [/(\d+) más\b/g,"$1 a mais"],
    [/^Página (\d+)$/,"Página $1"],
    [/^Temporada (\d+)$/,"Temporada $1"],
    [/^Edición (\d+)$/,"Edição $1"],
    [/^Clubes participantes · Edición /,"Clubes participantes · Edição "],
    [/^Resultados y próximos partidos/,"Resultados e próximos jogos"],
    [/^Posiciones oficiales · /,"Classificação oficial · "],
    [/^Fuente: /,"Fonte: "],
    [/^Última importación: /,"Última importação: "],
    [/^Último dato: /,"Última atualização: "],
    [/^Última consulta: /,"Última consulta: "],
    [/^Última captura previa: /,"Último registro pré-jogo: "],
    [/^Actualizado: /,"Atualizado: "],
    [/^Importación pendiente\./,"Importação pendente."],
    [/^Cuota decimal · /,"Cotação decimal · "],
    [/^Local · 1 · cuota /,"Mandante · 1 · cotação "],
    [/^Empate · X · cuota /,"Empate · X · cotação "],
    [/^Visitante · 2 · cuota /,"Visitante · 2 · cotação "],
    [/^M(\d+) · /,"R$1 · "],
    [/^Partidos reales disponibles: /,"Jogos reais disponíveis: "],
    [/ · fechas consultadas: /," · datas consultadas: "],
    [/^La importación gratuita se completa progresivamente\./,"A importação gratuita é concluída progressivamente."],
    [/^Sin tabla oficial sincronizada /,"Sem classificação oficial sincronizada "],
    [/^Esperando datos del proveedor/,"Aguardando dados do fornecedor"],
    [/^Ver información de cuotas/,"Ver informações sobre cotações"],
    [/^Catálogo temporalmente no disponible: /,"Catálogo temporariamente indisponível: "],
    [/^No hay partidos finalizados disponibles/,"Não há jogos encerrados disponíveis"],
    [/^No hay partidos programados disponibles/,"Não há jogos programados disponíveis"],
    [/^La cobertura depende de /,"A cobertura depende de "],
    [/^Última actualización /,"Última atualização "],
    [/^Datos importados, cobertura según competición/,"Dados importados, cobertura varia por competição"],
    [/^Archivo parcial; no es un historial completo/,"Arquivo parcial; não é um histórico completo"],
    [/^Cuota (?=\d)/,"Cotação "]
  ]
};
const normalized = (value:string) => value.replace(/\s+/g," ").trim();
const foldedCatalogues = {
  en: new Map(Object.entries(dictionary).map(([key,value])=>[normalized(key).toLowerCase(),value])),
  pt: new Map(Object.entries(portugueseCatalogue).map(([key,value])=>[normalized(key).toLowerCase(),value])),
};
const dynamic:Record<Exclude<Language,"es">,Array<[RegExp,string]>> = {
  en:[
    [/\b(\d+) minutos\b/g,"$1 minutes"],[/\b(\d+) minuto\b/g,"$1 minute"],
    [/\b1 victorias\b/g,"1 win"],[/\b(\d+) victorias\b/g,"$1 wins"],[/\b(\d+) títulos\b/g,"$1 titles"],
    [/\b(\d+) jugadores\b/g,"$1 players"],[/\b(\d+) temporadas\b/g,"$1 seasons"],
    [/^En vivo, /,"Live, "],[/^En vivo \(/,"Live ("],[/^Período (\d+)/,"Period $1"],
    [/^Grupo ([A-Z0-9]+)$/,"Group $1"],[/^Grupo /,"Group "],
    [/^Apertura - /,"Apertura - "],[/^Clausura - /,"Clausura - "],
    [/^Torneo Clausura (\d{4})/,"$1 Clausura Tournament"],[/^Torneo Apertura (\d{4})/,"$1 Apertura Tournament"],
    [/^Clausura (\d{4}) primero, Apertura (\d{4}) debajo\./,"Clausura $1 first, Apertura $2 below."],
    [/^Consulta: /,"Checked: "],[/^Actualización: /,"Updated: "],[/^Anterior: /,"Previous: "],
    [/^Ranking histórico de títulos de pilotos/,"All-time drivers' championship ranking"],
    [/^Campeones mundiales hasta /,"World champions through "],[/^Ver todos los campeones /,"Show all champions "],
    [/^Mostrar los últimos /,"Show the latest "],[/^Ver más partidos /,"Show more matches "],
    [/^Mostrar más ligas /,"Show more leagues "],[/^Explorar todas las ligas /,"Explore all leagues "],
    [/^Equipos encontrados /,"Teams found "],[/^Equipos identificados /,"Identified teams "],
    [/^Tabla completa de /,"Full table of "],[/^Secciones de /,"Sections of "],
    [/^Abrir detalles de (.+) contra (.+)$/,"Open details for $1 vs $2"],
    [/^Dónde ver (.+) contra (.+)$/,"Where to watch $1 vs $2"],
    [/^Ver (.+) contra (.+), (\d+) a (\d+)(.*)$/,"View $1 vs $2, $3–$4$5"],
    [/^Ver equipo /,"View team "],[/^Tanda de penales: /,"Penalty shootout: "],
    [/^Resultado global: (\d+) a (\d+)$/,"Aggregate score: $1–$2"],
    [/^Promedios de puntos por partido: /,"Points-per-match averages: "],
    [/^Retrato de /,"Portrait of "],[/^Retrato no disponible: /,"Portrait unavailable: "],
    [/^Retrato: /,"Portrait: "],[/^Top 15 (.+) para celulares$/,"Top 15 $1 on mobile"],
    [/^Tabla completa: /,"Full table: "],[/^(\d+) de (\d+) jugadores/,"$1 of $2 players"],
    [/^Calendario (\d{4}) completo$/,"Complete $1 calendar"],
  ],
  pt:[
    [/\b(\d+) minutos\b/g,"$1 minutos"],[/^En vivo, /,"Ao vivo, "],
    [/^Período (\d+)/,"Período $1"],[/^Grupo /,"Grupo "],[/^Consulta: /,"Consulta: "],
    [/^Anterior: /,"Anterior: "],[/^Ver todos los campeones /,"Ver todos os campeões "],
    [/^Mostrar los últimos /,"Mostrar os últimos "],[/^Secciones de /,"Seções de "],
    [/^Ver más partidos /,"Ver mais jogos "],[/^Mostrar más ligas /,"Mostrar mais ligas "],
    [/^Explorar todas las ligas /,"Explorar todas as ligas "],[/^Equipos encontrados /,"Equipes encontradas "],
    [/^Abrir detalles de (.+) contra (.+)$/,"Abrir detalhes de $1 contra $2"],
    [/^Dónde ver (.+) contra (.+)$/,"Onde assistir $1 contra $2"],
    [/^Tanda de penales: /,"Disputa de pênaltis: "],[/^Retrato de /,"Retrato de "],
  ],
};
function catalogueValue(value:string,language:Exclude<Language,"es">):string|undefined {
  const key=normalized(value);
  const catalogue=language==="pt"?portugueseCatalogue:dictionary;
  const exact=catalogue[key];
  if(exact!==undefined)return exact;
  const folded=foldedCatalogues[language].get(key.toLowerCase());
  return folded===undefined?undefined:key===key.toUpperCase()?folded.toUpperCase():folded;
}
export function translateText(value: string, language: Language = "en"): string {
  if(language==="es")return value;
  const trimmed=value.trim();
  if(!trimmed)return value;
  const direct=catalogueValue(trimmed,language);
  if(direct!==undefined)return value.replace(trimmed,direct);
  let translated=trimmed;
  for(const [pattern,replacement] of [...rules[language],...dynamic[language]]){
    translated=translated.replace(pattern,replacement);
  }
  // Translate complete UI segments rather than words inside proper names.
  // This also handles mixed provider labels such as "Internacional · 1 partidos".
  translated=translated.split(/(\s*·\s*|\s*:\s*)/).map(piece=>{
    const text=piece.trim();
    if(!text)return piece;
    const known=catalogueValue(text,language);
    return known===undefined?piece:piece.replace(text,known);
  }).join("");
  return value.replace(trimmed,translated);
}
export function localizePage(language: Language, scope?: Element) {
  document.documentElement.lang = language === "pt" ? "pt-BR" : language;
  const root = scope || document.getElementById("app") || document.body;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node: Node | null;
  while ((node = walker.nextNode())) {
    const txt = node as Text;
    if (!txt.parentElement ||
      ["SCRIPT","STYLE","TEXTAREA","CODE","PRE"].includes(txt.parentElement.tagName) ||
      txt.parentElement.closest('[data-no-translate], [translate="no"]')) continue;
    const previous = originals.get(txt);
    const original = previous && (txt.data === previous.translated || txt.data === previous.original)
      ? previous.original : txt.data;
    const desired = translateText(original, language);
    if (txt.data !== desired) txt.data = desired;
    originals.set(txt, {original, translated: desired});
  }
  const selector = "[placeholder],[aria-label],[title],[aria-description],[data-tooltip],img[alt]";
  const nodes = root.matches(selector)
    ? [root, ...Array.from(root.querySelectorAll(selector))]
    : Array.from(root.querySelectorAll(selector));
  nodes.forEach(el => {
    if (el.closest('[data-no-translate], [translate="no"]')) return;
    for (const attr of ["placeholder","aria-label","title","aria-description","data-tooltip","alt"]) {
      const current = el.getAttribute(attr);
      if (current == null || current === "") continue;
      let history = attributeOriginals.get(el);
      if (!history) { history = new Map(); attributeOriginals.set(el, history); }
      const old = history.get(attr);
      const original = old && (current === old.translated || current === old.original)
        ? old.original : current;
      const desired = translateText(original, language);
      if (current !== desired) el.setAttribute(attr, desired);
      history.set(attr, { original, translated: desired });
    }
  });
}
/** Translate only DOM fragments that have changed, not the entire home on each
 * live-score refresh. A full pass still runs whenever the locale is selected.
 */
export function observeLanguage(language: Language) {
  localizePage(language);
  const root = document.getElementById("app") || document.body;
  let working = false;
  const options: MutationObserverInit = {
    subtree: true, childList: true, characterData: true, attributes: true,
    attributeFilter: ["placeholder","aria-label","title","aria-description","data-tooltip","alt"],
  };
  const observer = new MutationObserver(changes => {
    if (working) return;
    const targets = new Set<Element>();
    for (const change of changes) {
      if (change.type === "characterData") {
        if (change.target.parentElement) targets.add(change.target.parentElement);
      } else if (change.type === "attributes") {
        if (change.target instanceof Element) targets.add(change.target);
      } else {
        for (const node of change.addedNodes) {
          if (node instanceof Element) targets.add(node);
          else if (node.parentElement) targets.add(node.parentElement);
        }
      }
    }
    if (!targets.size) return;
    working = true;
    observer.disconnect();
    try {
      const unique = [...targets].filter(el =>
        root.contains(el) && ![...targets].some(other => other !== el && other.contains(el)));
      for (const element of unique) localizePage(language, element);
    } finally {
      observer.observe(root, options);
      working = false;
    }
  });
  observer.observe(root, options);
  return () => observer.disconnect();
}


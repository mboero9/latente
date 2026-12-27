import { IDIOMAS, nombreDeporte, rutaDeporte } from "./modelo.mjs";

export const rotulo = { es: "Temas relacionados", en: "Related topics", pt: "Temas relacionados" };
const clave = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
// A canonical label followed by exact aliases found in older headlines.
const catalogo = [
  "Lionel Messi|Messi", "Cristiano Ronaldo", "Boca Juniors|Boca", "River Plate|River",
  "Racing Club|Racing de Avellaneda", "San Lorenzo", "Independiente Rivadavia",
  "Inter Miami", "Newell’s|Newell s", "Rosario Central", "Godoy Cruz", "Belgrano",
  "Real Madrid", "FC Barcelona|Barcelona", "Atlético de Madrid|Atlético Madrid",
  "Manchester City|Man City", "Manchester United", "Chelsea", "Liverpool", "Arsenal",
  "Gerónimo Rulli|Rulli", "Gianluigi Donnarumma|Donnarumma", "Enzo Maresca|Maresca",
  "Erling Haaland|Haaland", "Julián Álvarez", "Leandro Paredes", "Selección Argentina",
  "Copa Libertadores|Libertadores", "Copa Sudamericana|Sudamericana", "Premier League",
  "Champions League", "Copa Argentina", "CONMEBOL", "Mercado de pases",
  "Franco Colapinto|Colapinto", "Pierre Gasly|Gasly", "Alpine", "Max Verstappen|Verstappen",
  "Lewis Hamilton|Hamilton", "Ferrari", "McLaren", "Formula 1|F1",
  "Detroit Pistons|Pistons", "Chicago Bulls", "Boston Celtics|Celtics", "San Antonio Spurs|Spurs",
  "Los Angeles Lakers|Lakers", "Golden State Warriors", "LeBron James|LeBron",
  "Victor Wembanyama|Wembanyama", "Phoenix Suns", "Dallas Mavericks", "UFC", "Sean O’Malley|O Malley",
  "Chito Vera|Marlon Vera", "Los Pumas", "Las Leonas", "Carlos Alcaraz|Alcaraz",
  "Jannik Sinner|Sinner", "Novak Djokovic|Djokovic", "ATP", "WTA",
].map((entry) => ({ nombre: entry.split("|")[0], claves: entry.split("|").map(clave) }));

export function temasNota(n) {
  const idioma = n.idioma, base = IDIOMAS[idioma].base;
  const deporte = nombreDeporte(n.deporte, idioma), ruta = rutaDeporte(n.deporte, idioma);
  const texto = "-" + clave(n.titulo + " " + n.bajada) + "-";
  const etiquetas = new Map();
  function sumar(valor) {
    if (typeof valor !== "string") return;
    const nombre = valor.trim(), id = clave(nombre);
    if (!id || id === ruta || etiquetas.has(id) || nombre.length > 60 || etiquetas.size >= 5) return;
    etiquetas.set(id, { nombre, url: base + (idioma === "en" ? "topic/" : "tema/") + id + "/" });
  }
  if (Array.isArray(n.temas)) n.temas.forEach(sumar);
  for (const item of catalogo) {
    if (item.claves.some((k) => texto.includes("-" + k + "-"))) sumar(item.nombre);
  }
  if (n.competicion) n.competicion.split(/ [·|] /).forEach(sumar);
  return [...etiquetas.values(), { nombre: deporte, url: base + ruta + "/", deporte: true }];
}

export function agruparTemas(notas) {
  const grupos = new Map();
  for (const n of notas) for (const tema of temasNota(n)) {
    if (tema.deporte) continue;
    if (!grupos.has(tema.url)) grupos.set(tema.url, { ...tema, notas: [] });
    grupos.get(tema.url).notas.push(n);
  }
  return grupos.values();
}

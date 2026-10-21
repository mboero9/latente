// Displayed by the official-only broadcaster directory.
const phrases: Record<string, [string, string]> = {
  "Fuentes oficiales": ["Official broadcasters", "Transmissões oficiais"],
  "Solo plataformas y guías de transmisión oficiales. La disponibilidad cambia según el país, el torneo y los derechos de emisión. No confirmamos la transmisión de un partido concreto.": [
    "Only official platforms and broadcast guides. Availability varies by country, competition and media rights. We do not confirm a specific match broadcast.",
    "Somente plataformas e guias de transmissão oficiais. A disponibilidade varia de acordo com o país, o torneio e os direitos de transmissão. Não confirmamos a transmissão de uma partida específica."
  ],
};
export const WATCH_SOURCES_EN = Object.fromEntries(Object.entries(phrases).map(([key,value])=>[key,value[0]]));
export const WATCH_SOURCES_PT = Object.fromEntries(Object.entries(phrases).map(([key,value])=>[key,value[1]]));

/** Curated, identity-checked Commons files for 2026 cup/Primera archive.
 * Wikimedia Special:FilePath redirects to a thumbnail (width 160px);
 * browsers never call a search API and no private key is needed.
 * Source pages and licenses are linked in /creditos-historicos.html.
 */
const commonsThumbnail=(file:string)=>`https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=160`;
const CLUB_FILES:Record<string,string>={
  "Peñarol": "Escudo de Peñarol.svg",
  "Nacional": "Escudo del Club Nacional de Football.svg",
  "Olimpia": "Club olimpia logo escudo.png",
  "Grêmio": "Gremio logo.svg",
  "Lanús": "ESCUDO DE LANÚS.png",
  "LDU Quito": "LDU Quito logo.svg",
  "Athletico Paranaense": "Athletico Paranaense (Logo 2019).svg",
  "Independiente del Valle": "Independiente del Valle Logo 2022.png",
  "Racing Club": "Escudo del Racing Club de Avellaneda.svg",
  "Defensa y Justicia": "Escudo del Club Defensa y Justicia.svg",
  "Arsenal de Sarandí": "Arsenal de Sarandí.png",
  "Internacional": "Escudo do Sport Club Internacional.svg",
  "Newell's Old Boys": "Escudo del Club Altético Newell's Old Boys.svg",
};
const PLAYER_FILES:Record<string,string>={
  "Julio César Morales": "Julio César Morales.jpg",
  "Luizão": "Luizão futebolista.jpg",
  "Hernán Barcos": "Hernan Barcos.jpg",
  "Rodrigo López": "Hernán Rodrigo López.jpg",
  "Miler Bolaños": "Miller Bolaños 20150315.jpg",
  "Rafael Moura": "Rafael Moura 2021.jpg",
  "Bernardo Cuesta": "BernardoCuesta.jpg",
  "Adrián Martínez": "Racing Club vs. Huachipato - CONMEBOL Sudamericana 2024 - 54203001596.jpg",
  "Luciano": "Luciano-Sao-Paulo-Juventude-jun-2022.jpg",
  "José Sand": "José Sand.jpg",
  "Manuel Pelegrina": "Manuelpelegrina.jpg",
  "Martín Palermo": "Martín Palermo.jpg",
  "José Sanfilippo": "JoseSanfilippo.jpg",
  "Bernabé Ferreyra": "Bernabe, 1932 (colour).jpg",
  "Ricardo Infante": "Ricardoinfante.jpg",
  "Oscar Más": "OscarMas.jpg",
  "Carlos Bianchi": "Carlos bianchi 1981.jpg",
};
export const HISTORIC_CUP_CRESTS:Record<string,string>=Object.fromEntries(
 Object.entries(CLUB_FILES).map(([name,file])=>[name,commonsThumbnail(file)]));
export const HISTORIC_EXTRA_PORTRAITS:Record<string,string>=Object.fromEntries(
 Object.entries(PLAYER_FILES).map(([name,file])=>[name,commonsThumbnail(file)]));

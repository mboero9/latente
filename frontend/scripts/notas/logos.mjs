// Logos de los accesos a cada deporte: los mismos que usa el menú de la aplicación (src/sport-nav-logo.tsx).
// [dirección, forma]. «azul»: el logo es blanco y necesita el recuadro de color (el de la FIVB). Sin logo, o si no carga, va el mismo emoji que en la aplicación.
const commons = (f) => `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(f)}`;
const LOGOS = {
  mls: ["https://media.api-sports.io/football/leagues/253.png"], rugby: ["/sports/rugby-ball-latente.svg"],
  nba: [commons("National Basketball Association logo 2017-present.svg"), "alto"], f1: [commons("Formula One logo.svg")],
  tenis: ["/sports/world-tennis.svg"], padel: ["/sports/padel-latente.svg"], nfl: [commons("NFL wordmark logo 2008.svg")], nhl: [commons("National Hockey League shield.svg")],
  mlb: [commons("Major League Baseball logo.svg")], wnba: [commons("WNBA logo.png")],
  hockey: ["https://media.giphy.com/avatars/argfieldhockey/Nwkbm0bsBVqg.png"], boxing: ["/sports/wbc.png"],
  mma: ["https://a.espncdn.com/i/teamlogos/leagues/500/ufc.png"], badminton: ["/sports/bwf.svg"], motogp: ["/sports/motogp.svg"],
  golf: ["/logos/golf-igf.jpg"], cricket: [commons("ICC logo (2026).svg")], volleyball: ["/sports/fivb.svg", "azul"], handball: ["/sports/ihf.png"],
};
const EMOJIS = { futbol: "⚽", mls: "⚽", rugby: "🏉", nba: "🏀", f1: "🏎️", tenis: "🎾", padel: "🎾", nfl: "🏈", nhl: "🏒", mlb: "⚾", wnba: "🏀", basketball: "🏀", hockey: "🏑", boxing: "🥊", mma: "🥋", poker: "♠", badminton: "🏸", motogp: "🏍️", motor: "🏁", golf: "⛳", cricket: "🏏", volleyball: "🏐", handball: "🤾", otros: "🏅" };

export const logoDeporte = (d) => ({ src: LOGOS[d]?.[0] || "", forma: LOGOS[d]?.[1] || "", emoji: EMOJIS[d] });

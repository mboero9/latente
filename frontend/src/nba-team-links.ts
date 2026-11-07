/** ESPN identifiers, shared by the NBA catalogue, rosters and team profiles.
 * Resolve identities by exact names/aliases, never by API-Sports numerical IDs.
 */
const entries = [
  ["1", "Atlanta Hawks", "atl"], ["2", "Boston Celtics", "bos"],
  ["3", "New Orleans Pelicans", "no"], ["4", "Chicago Bulls", "chi"],
  ["5", "Cleveland Cavaliers", "cle"], ["6", "Dallas Mavericks", "dal"],
  ["7", "Denver Nuggets", "den"], ["8", "Detroit Pistons", "det"],
  ["9", "Golden State Warriors", "gs"], ["10", "Houston Rockets", "hou"],
  ["11", "Indiana Pacers", "ind"], ["12", "LA Clippers", "lac"],
  ["13", "Los Angeles Lakers", "lal"], ["14", "Miami Heat", "mia"],
  ["15", "Milwaukee Bucks", "mil"], ["16", "Minnesota Timberwolves", "min"],
  ["17", "Brooklyn Nets", "bkn"], ["18", "New York Knicks", "ny"],
  ["19", "Orlando Magic", "orl"], ["20", "Philadelphia 76ers", "phi"],
  ["21", "Phoenix Suns", "phx"], ["22", "Portland Trail Blazers", "por"],
  ["23", "Sacramento Kings", "sac"], ["24", "San Antonio Spurs", "sa"],
  ["25", "Oklahoma City Thunder", "okc"], ["26", "Utah Jazz", "utah"],
  ["27", "Washington Wizards", "wsh"], ["28", "Toronto Raptors", "tor"],
  ["29", "Memphis Grizzlies", "mem"], ["30", "Charlotte Hornets", "cha"],
] as const;
export const NBA_TEAMS = entries.map(([id,name,code])=>({
  id, name, logo:`https://a.espncdn.com/i/teamlogos/nba/500/${code}.png`,
}));
const normalize = (name:string) => name.trim().toLowerCase().replace(/\s+/g," ");
const byName = new Map<string,string>(entries.flatMap(([id,name,code])=>[
  [normalize(name),id] as [string,string], [code,id] as [string,string],
]));
const aliases:Record<string,string> = {
  "los angeles clippers":"12", "l.a. clippers":"12", "l.a. lakers":"13",
  "new jersey nets":"17", "seattle supersonics":"25",
  "minneapolis lakers":"13", "philadelphia warriors":"9",
  "san francisco warriors":"9", "syracuse nationals":"20",
  "washington bullets":"27", "charlotte bobcats":"30",
  "new orleans hornets":"3", "new orleans/oklahoma city hornets":"3",
};
export function nbaTeamByName(name:string) {
  const key=normalize(name), id=byName.get(key)||aliases[key];
  return NBA_TEAMS.find(team=>team.id===id);
}
export function nbaTeamBySection(section:string) {
  const id=/^team-(\d+)$/.exec(section)?.[1];
  return NBA_TEAMS.find(team=>team.id===id);
}
export const nbaTeamHref = (id:string) => `#/sport/nba/team-${id}`;

/** Explicit provider names for current constructors; mixed historic teams stay distinct. */
const ALIASES:Record<string,string>={
  "scuderia ferrari":"ferrari","scuderia ferrari hp":"ferrari","ferrari f1 team":"ferrari",
  "mercedes amg petronas":"mercedes","mercedes amg petronas f1 team":"mercedes",
  "mercedes amg petronas formula one team":"mercedes","mercedes f1 team":"mercedes",
  "mclaren racing":"mclaren","mclaren f1 team":"mclaren","mclaren formula 1 team":"mclaren",
  "oracle red bull racing":"red bull","red bull racing":"red bull",
  "visa cash app racing bulls":"racing bulls","visa cash app racing bulls f1 team":"racing bulls",
  "visa cash app rb":"racing bulls","rb f1 team":"racing bulls","rb":"racing bulls",
  // Provider labels often concatenate team name and engine sponsor.
  // RB is Racing Bulls, not Oracle Red Bull Racing.
  "rb f1 team, red bull":"racing bulls",
  "rb f1 team red bull":"racing bulls",
  "visa cash app rb f1 team":"racing bulls",
  "racing bulls f1 team":"racing bulls",
  "bwt alpine f1 team":"alpine","bwt alpine":"alpine","alpine f1 team":"alpine",
  "moneygram haas f1 team":"haas","tgr haas f1 team":"haas","haas f1 team":"haas",
  "williams racing":"williams","atlassian williams racing":"williams",
  "atlassian williams f1 team":"williams","williams f1 team":"williams",
  "aston martin aramco":"aston martin","aston martin aramco f1 team":"aston martin",
  "aston martin aramco cognizant":"aston martin","aston martin f1 team":"aston martin",
  "audi revolut f1 team":"audi","audi f1 team":"audi",
  "cadillac f1 team":"cadillac","cadillac formula 1 team":"cadillac",
};

export const F1_TEAM_LOGO_FILES:Record<string,string>={
  "ferrari":"ferrari.png","mercedes":"mercedes.png","mclaren":"mclaren.png",
  "red bull":"red-bull.svg","racing bulls":"racing-bulls.svg",
  "alpine":"alpine.png","haas":"haas.svg","williams":"williams.png",
  "aston martin":"aston-martin.jpg","audi":"audi.svg","cadillac":"cadillac.png",
};

export function canonicalF1TeamKey(name:string):string{
  const normalized=name.toLowerCase().trim().replace(/[–—-]/g," ").replace(/\s+/g," ");
  // A joint historic label must not acquire one constituent's current logo.
  if(/[\/|+;]/.test(normalized))return "";
  return ALIASES[normalized]||normalized;
}

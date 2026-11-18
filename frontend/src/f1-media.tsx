import { useState } from "preact/hooks";
import { canonicalF1TeamKey, F1_TEAM_LOGO_FILES } from "./f1-team-identity";

/** F1 photos are provided by OpenF1 as optional *source URLs* for recent
 * sessions. Never construct unknown or fake player portraits.
 * Constructor marks below are independently verified Commons file names
 * (not Formula One's protected corporate F1 logo).
 */
const VERIFIED_LOGOS: Record<string,string> = {
 "mercedes":"Mercedes-AMG Petronas F1 Team logo (2026).svg",
 "mclaren":"McLaren logo (2026).svg",
 "alpine":"BWT Alpine F1 Team Logo.png",
 "alpine f1 team":"BWT Alpine F1 Team Logo.png",
 "haas f1 team":"Haas F1 Team Logo.svg",
 "haas":"Haas F1 Team Logo.svg",
 "williams":"Williams F1 logo 2026.png",
 "williams racing":"Williams F1 logo 2026.png",
 "audi":"Audif1.com logo17 (cropped).svg",
 "cadillac":"Cadillac Formula 1 Team logo.png",
 "aston martin":"Aston Martin F1 Team logo 2024.jpg",

};
const EXTERNAL_VERIFIED_LOGOS:Record<string,string> = {
  // Provider team marks, downloaded with the other same-origin assets.
  "ferrari":"https://media.api-sports.io/formula-1/teams/3.png",
  "mercedes":"https://media.api-sports.io/formula-1/teams/5.png",
  "mclaren":"https://media.api-sports.io/formula-1/teams/2.png",
  // Distinct constructors: Red Bull Racing (UK) and Racing Bulls (Italy).
  // Identification only; image rights and team trademarks remain with owners.
  "red bull":"https://upload.wikimedia.org/wikipedia/en/f/fa/Red_Bull_Racing_Logo_2026.svg",
  "red bull racing":"https://upload.wikimedia.org/wikipedia/en/f/fa/Red_Bull_Racing_Logo_2026.svg",
  "oracle red bull racing":"https://upload.wikimedia.org/wikipedia/en/f/fa/Red_Bull_Racing_Logo_2026.svg",
  "racing bulls":"https://upload.wikimedia.org/wikipedia/en/2/2b/VCARB_F1_logo.svg",
  "rb f1 team":"https://upload.wikimedia.org/wikipedia/en/2/2b/VCARB_F1_logo.svg",
  "visa cash app racing bulls":"https://upload.wikimedia.org/wikipedia/en/2/2b/VCARB_F1_logo.svg",
  "visa cash app rb":"https://upload.wikimedia.org/wikipedia/en/2/2b/VCARB_F1_logo.svg",
  "rb":"https://upload.wikimedia.org/wikipedia/en/2/2b/VCARB_F1_logo.svg",
};
const TEAM_COLOURS:Record<string,string>={
 "ferrari":"#e80020","red bull":"#3671c6",
 "red bull racing":"#3671c6", "rb f1 team":"#4681d7",
 "racing bulls":"#4681d7", "visa cash app racing bulls":"#4681d7",
 "visa cash app rb":"#4681d7", "rb":"#4681d7", "mercedes":"#00a19c",
 "mclaren":"#f58020", "alpine":"#0090ff",
 "haas f1 team":"#666666","williams":"#005aff",
 "audi":"#f50537","cadillac":"#555555",
 "aston martin":"#00594f",
};
const COUNTRY_CODE:Record<string,string> = {
 "Argentina":"ar","Australia":"au","Austria":"at","Bélgica":"be",
 "Brasil":"br","Canadá":"ca","China":"cn","Colombia":"co",
 "Chequia":"cz","Dinamarca":"dk","Países Bajos":"nl",
 "Finlandia":"fi","Francia":"fr","Alemania":"de","India":"in",
 "Indonesia":"id","Irlanda":"ie","Italia":"it","Japón":"jp",
 "Malasia":"my","México":"mx","Mónaco":"mc","Nueva Zelanda":"nz",
 "Polonia":"pl","Portugal":"pt","Rusia":"ru",
 "Sudáfrica":"za","España":"es","Suecia":"se",
 "Suiza":"ch","Tailandia":"th","Venezuela":"ve",
 "Reino Unido":"gb","Estados Unidos":"us",
 "Uruguay":"uy","Egipto":"eg"
};

export function F1CountryFlag({name}:{name:string}) {
 const [bad,setBad]=useState(false);
 const code=COUNTRY_CODE[name];
 return code&&!bad?<img class="f1-flag" alt="" title={name}
  loading="lazy" width="25" height="18"
  src={`https://flagcdn.com/32x24/${code}.png`}
  onError={()=>setBad(true)}/>:
  <span class="f1-flag-fallback" aria-hidden="true">◻</span>;
}
// Official 2026 F1 driver-profile portrait (the OpenF1 fallback-image
// path may deliver a generic silhouette with HTTP 200 instead of an error).
// Only add independently verified full portrait URLs, never guessed slugs.
const OFFICIAL_DRIVER_PORTRAITS:Record<string,string>={
 "arvid lindblad":"https://media.formula1.com/image/upload/c_fill%2Cw_720/q_auto/v1740000001/common/f1/2026/racingbulls/arvlin01/2026racingbullsarvlin01right.webp",
};

export function F1Portrait({name,photo}:{name:string;photo?:string|null}) {
 const [bad,setBad]=useState(false);
 // Verified profile portraits take priority over OpenF1's generic fallback
 // images, which otherwise appear to load successfully as grey silhouettes.
 const chosen=OFFICIAL_DRIVER_PORTRAITS[name.trim().toLowerCase()]||photo;
 let safe=false;
 try { const parsed=new URL(chosen||""); safe=parsed.protocol==="https:" &&
   ["media.formula1.com","www.formula1.com","media.api-sports.io"].includes(parsed.hostname); }
 catch { /* empty portrait */ }
 const initials=name.trim().split(/\s+/).slice(0,2).map(v=>v[0]||"").join("").toUpperCase();
 return <span class="f1-driver-photo" title={safe&&!bad?"Retrato: "+name:"Retrato no disponible"}>
  {safe&&!bad?<img src={chosen!} alt={`Retrato de ${name}`}
    loading="lazy" decoding="async" onError={()=>setBad(true)}/>:
    <span aria-hidden="true">{initials}</span>}
 </span>;
}
export function F1TeamLogo({name}:{name:string}) {
 const [failed,setFailed]=useState<string[]>([]);
 // Joins like McLaren / Mercedes are not a single constructor emblem.
 // Data providers use different sponsor/team suffixes for the same
 // current constructor. Resolve verified API-Sports and ESPN aliases first.
 const normalized=canonicalF1TeamKey(name);
 const key=/\bcadillac\b/.test(normalized) ? "cadillac"
   : /\baston martin\b/.test(normalized) ? "aston martin" : normalized;
 const filename=VERIFIED_LOGOS[key];
 const initials=name.split(/\s+/).slice(0,2).map(s=>s[0]).join("").toUpperCase();
 const colour=TEAM_COLOURS[key]||"#5e86a5";
 const local=F1_TEAM_LOGO_FILES[key];
 const remote=EXTERNAL_VERIFIED_LOGOS[key] || (filename?
  `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(filename)}`:null);
 const sources=[local?`/logos/f1/${local}`:null,remote].filter((url):url is string=>Boolean(url));
 const url=sources.find(source=>!failed.includes(source));
 const redBullGroup = ["red bull","red bull racing","oracle red bull racing",
    "racing bulls","rb f1 team","visa cash app racing bulls","visa cash app rb","rb"].includes(key);
 return <span class={redBullGroup?"f1-team-logo f1-redbull-logo":"f1-team-logo"} title={name}>
  {url?<img key={url} alt="" src={url} loading="lazy" decoding="async"
    referrerPolicy="no-referrer" onError={()=>setFailed(previous=>[...previous,url])}/>:
    <span class="f1-team-fallback" style={{borderColor:colour,color:colour}}
      aria-hidden="true">{initials||"F1"}</span>}
 </span>;
}


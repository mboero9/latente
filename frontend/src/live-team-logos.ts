// Exact, sport-scoped aliases for score feeds that only include team names.
const normalize = (name:string) => name.normalize("NFD").replace(/[\u0300-\u036f]/g,"")
  .toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
const marks = new Map<string,string[]>();
function register(sport:string, names:string[], ...urls:string[]) {
  for (const name of names) marks.set(sport+":"+normalize(name), urls);
}

// Official club listings at stats.unitedrugby.com/clubs and
// www.epcrugby.com/{champions-cup,challenge-cup}/clubs. URC first, EPCR backup.
register("rugby", ["10bet Lions","Lions","Emirates Lions"],
  "https://www.unitedrugby.com/wp-content/uploads/2026/09/Lions.svg",
  "https://media-cdn.cortextech.io/2bc02b77-e112-46d3-9664-d247d36a7753.png?format=webp&width=125");
register("rugby", ["ASM Clermont Auvergne","Clermont","Clermont Auvergne","ASM Clermont"],
  "https://media-cdn.incrowdsports.com/d10fdc87-0873-41c3-a30f-051f79e9c5ab.png?format=webp&width=125");
register("rugby", ["Bath Rugby","Bath"],
  "https://media-cdn.incrowdsports.com/f4d9a293-9086-41bf-aa1b-c98d1c62fe3b.png?format=webp&width=125");
register("rugby", ["Bristol Bears","Bristol"],
  "https://media-cdn.incrowdsports.com/714ab764-0396-4c96-80df-4013a723d172.png?format=webp&width=125");
register("rugby", ["Cardiff Rugby","Cardiff","Cardiff Blues"],
  "https://www.unitedrugby.com/wp-content/uploads/2025/05/Cardiff-Rugby-1.svg",
  "https://media-cdn.incrowdsports.com/80dc5505-4ad9-4237-8f79-305a7e1a5965.png?format=webp&width=125");
register("rugby", ["Connacht","Connacht Rugby"],
  "https://www.unitedrugby.com/wp-content/uploads/2025/05/Connacht.svg",
  "https://media-cdn.incrowdsports.com/ad0e157f-c0e2-4833-a930-b7c1d444ec09.png?format=webp&width=125");
register("rugby", ["DHL Stormers","Stormers"],
  "https://www.unitedrugby.com/wp-content/uploads/2025/08/Stormers.svg",
  "https://media-cdn.cortextech.io/36f0df7c-f238-4c78-8337-f17f13624259.png?format=webp&width=125");
register("rugby", ["Exeter Chiefs","Exeter"],
  "https://media-cdn.incrowdsports.com/794f9439-1dd5-47e1-bd74-655d63c1b505.png?format=webp&width=125");
register("rugby", ["Glasgow Warriors","Glasgow"],
  "https://www.unitedrugby.com/wp-content/uploads/2025/05/Glasgow-Warriors-1.svg",
  "https://media-cdn.incrowdsports.com/f0e4ca1a-3001-42d4-a134-befe8348540c.png?format=webp&width=125");
register("rugby", ["Gloucester Rugby","Gloucester"],
  "https://media-cdn.incrowdsports.com/57109498-ebce-4d81-949a-c0bd84420813.png?format=webp&width=125");
register("rugby", ["Leicester Tigers","Leicester"],
  "https://media-cdn.cortextech.io/a4776d83-dbbc-4e46-b12d-aaa2c88fac9b.png?format=webp&width=125");
register("rugby", ["Leinster","Leinster Rugby"],
  "https://www.unitedrugby.com/wp-content/uploads/2025/05/Leinster.svg",
  "https://media-cdn.incrowdsports.com/02ec4396-a5c2-49b2-bd5d-4056277b1278.png?format=webp&width=125");
register("rugby", ["Montpellier Hérault Rugby","Montpellier","Montpellier HR","Montpellier Rugby"],
  "https://media-cdn.incrowdsports.com/4c93a14f-8cd4-4653-8463-e7be7a49d626.png?format=webp&width=125");
register("rugby", ["Munster","Munster Rugby"],
  "https://www.unitedrugby.com/wp-content/uploads/2025/05/Munster-Rugby.svg",
  "https://media-cdn.incrowdsports.com/887de6c7-e90a-4b89-8260-14ac3b54ffd0.png?format=webp&width=125");
register("rugby", ["Northampton Saints","Northampton"],
  "https://media-cdn.incrowdsports.com/45fedf62-349b-46af-a6c9-2504dd82ee8c.png?format=webp&width=125");
register("rugby", ["Racing 92","Racing Metro 92"],
  "https://media-cdn.incrowdsports.com/3cc066e0-e7e0-4116-ae7f-1c6c45618165.png?format=webp&width=125");
register("rugby", ["Sale Sharks","Sale"],
  "https://media-cdn.incrowdsports.com/07a5c9e0-9974-43e8-a772-bb72097702d6.png?format=webp&width=125");
register("rugby", ["Saracens"],
  "https://media-cdn.cortextech.io/17733469-fa47-4bee-bb7e-2e8c36a26e8b.png?format=webp&width=125");
register("rugby", ["Section Paloise","Pau","Section Paloise Pau"],
  "https://media-cdn.incrowdsports.com/a7cf9530-88c9-43d5-b84f-414cfc5e8731.png?format=webp&width=125");
register("rugby", ["Stade Français Paris","Stade Francais","Stade Francais Paris Rugby"],
  "https://media-cdn.incrowdsports.com/ad3caafb-37a8-4938-9771-171fd18b8b48.png?format=webp&width=125");
register("rugby", ["Stade Rochelais","La Rochelle"],
  "https://media-cdn.incrowdsports.com/19efa570-22bf-40d1-b8ad-2abb7818c31f.png?format=webp&width=125");
register("rugby", ["Stade Toulousain","Toulouse"],
  "https://media-cdn.incrowdsports.com/9b827a29-a5b1-4752-b312-477492f2819a.png?format=webp&width=125");
register("rugby", ["Union Bordeaux Bègles","Bordeaux Begles","Bordeaux-Bègles","Bordeaux","UBB"],
  "https://media-cdn.cortextech.io/3a3f88b1-d089-4b5a-aece-26469a437790.png?format=webp&width=125");
register("rugby", ["Vodacom Bulls","Bulls"],
  "https://www.unitedrugby.com/wp-content/uploads/2025/05/Vodacom.svg",
  "https://media-cdn.incrowdsports.com/12894959-14f3-4a3e-b06c-65834ae5cc07.png?format=webp&width=125");
register("rugby", ["Aviron Bayonnais","Bayonne"],
  "https://media-cdn.incrowdsports.com/90ba8743-d118-416e-9b4a-fda68eff85cd.png?format=webp&width=125");
register("rugby", ["Benetton","Benetton Rugby","Benetton Treviso","Treviso","Benetton Rugby Treviso"],
  "https://www.unitedrugby.com/wp-content/uploads/2025/05/Benetton-Rugby-1.svg",
  "https://media-cdn.incrowdsports.com/4747375d-38be-471b-a933-a26e5e4f6617.png?format=webp&width=125");
register("rugby", ["Black Lion"],
  "https://media-cdn.incrowdsports.com/055a9acc-7cb1-4dbe-aef8-4913ac865bff.png?format=webp&width=125");
register("rugby", ["Castres Olympique","Castres"],
  "https://media-cdn.cortextech.io/837b1281-13e7-4ea9-9e2f-1fac75e17379.png?format=webp&width=125");
register("rugby", ["Dragons RFC","Dragons","Newport Gwent Dragons"],
  "https://www.unitedrugby.com/wp-content/uploads/2025/05/Dragons-1.svg",
  "https://media-cdn.incrowdsports.com/93e79117-17bf-4cd0-83be-66ab2db787c0.png?format=webp&width=125");
register("rugby", ["Edinburgh","Edinburgh Rugby"],
  "https://www.unitedrugby.com/wp-content/uploads/2025/05/Edinburgh-1.svg",
  "https://media-cdn.incrowdsports.com/6df4e3d2-dc9a-469e-898a-ed2f4bdfd541.png?format=webp&width=125");
register("rugby", ["Harlequins"],
  "https://media-cdn.incrowdsports.com/ff7fb9b3-4a02-4407-b075-1d125962ce21.png?format=webp&width=125");
register("rugby", ["Hollywoodbets Sharks","Sharks","Natal Sharks"],
  "https://www.unitedrugby.com/wp-content/uploads/2026/09/HollywoodbetsSharks_Dark-1.svg",
  "https://media-cdn.incrowdsports.com/3fd8048b-5ebd-4d7d-83a2-6556854bbf8f.png?format=webp&width=125");
register("rugby", ["LOU Rugby","Lyon","Lyon OU","Lyon Rugby","Lyon Olympique Universitaire","LOU"],
  "https://media-cdn.incrowdsports.com/d75d294b-70bd-4716-abf6-c701dd77e5a6.png?format=webp&width=125");
register("rugby", ["Newcastle Red Bulls","Newcastle Falcons"],
  "https://media-cdn.cortextech.io/7fc9ef97-88f9-4353-8dff-ec260bac23ad.png?format=webp&width=125");
register("rugby", ["Ospreys"],
  "https://www.unitedrugby.com/wp-content/uploads/2025/05/Ospreys-1.svg",
  "https://media-cdn.incrowdsports.com/b0fb5733-df68-44a1-b060-44ffb352af79.png?format=webp&width=125");
register("rugby", ["RC Toulon","Toulon","Rugby Club Toulonnais"],
  "https://media-cdn.incrowdsports.com/c460bc92-ecd2-48d5-9f8e-ae8e12a2ebf4.png?format=webp&width=125");
register("rugby", ["RC Vannes","Vannes","Rugby Club Vannes"],
  "https://media-cdn.incrowdsports.com/3b363732-3af9-4b99-99a1-dff3595ec32f.png?format=webp&width=125");
register("rugby", ["Scarlets"],
  "https://www.unitedrugby.com/wp-content/uploads/2025/05/Scarlets-1.svg",
  "https://media-cdn.incrowdsports.com/5a9f2c1d-c140-499b-ab25-28e4fd80d921.png?format=webp&width=125");
register("rugby", ["Toyota Cheetahs","Cheetahs"],
  "https://media-cdn.incrowdsports.com/e18819b9-3a9d-4e52-b46b-1f8f8806da5f.png?format=webp&width=125");
register("rugby", ["USAP","USA Perpignan","Perpignan","USA Perpignan Rugby"],
  "https://media-cdn.incrowdsports.com/b41121d6-ede2-451b-a33b-07125128356d.png?format=webp&width=125");
register("rugby", ["Ulster","Ulster Rugby"],
  "https://www.unitedrugby.com/wp-content/uploads/2025/05/Ulster-1.svg",
  "https://media-cdn.incrowdsports.com/b4b5fe34-cf19-46a6-a0d9-326bb6c7a4a7.png?format=webp&width=125");
register("rugby", ["Zebre Parma","Zebre","Zebre Rugby","Zebre Rugby Club","Zebre Parma Rugby"],
  "https://www.unitedrugby.com/wp-content/uploads/2025/05/Zebre-Parma-1.svg",
  "https://media-cdn.incrowdsports.com/33156f52-4069-4bf3-9205-9ca18e8b9a7b.png?format=webp&width=125");

// ESPN team directories. Never mix league identifiers with API-Sports IDs.
const teams: Record<string, Record<string,string>> = {
  nfl: {
    "Buffalo Bills":"buf",
    "Miami Dolphins":"mia",
    "New England Patriots":"ne",
    "New York Jets":"nyj",
    "Baltimore Ravens":"bal",
    "Cincinnati Bengals":"cin",
    "Cleveland Browns":"cle",
    "Pittsburgh Steelers":"pit",
    "Houston Texans":"hou",
    "Indianapolis Colts":"ind",
    "Jacksonville Jaguars":"jax",
    "Tennessee Titans":"ten",
    "Denver Broncos":"den",
    "Kansas City Chiefs":"kc",
    "Las Vegas Raiders":"lv",
    "Los Angeles Chargers":"lac",
    "Dallas Cowboys":"dal",
    "New York Giants":"nyg",
    "Philadelphia Eagles":"phi",
    "Washington Commanders":"wsh",
    "Chicago Bears":"chi",
    "Detroit Lions":"det",
    "Green Bay Packers":"gb",
    "Minnesota Vikings":"min",
    "Atlanta Falcons":"atl",
    "Carolina Panthers":"car",
    "New Orleans Saints":"no",
    "Tampa Bay Buccaneers":"tb",
    "Arizona Cardinals":"ari",
    "Los Angeles Rams":"lar",
    "San Francisco 49ers":"sf",
    "Seattle Seahawks":"sea",
  },
  mlb: {
    "Chicago White Sox":"chw",
    "Cleveland Guardians":"cle",
    "Detroit Tigers":"det",
    "Kansas City Royals":"kc",
    "Minnesota Twins":"min",
    "Baltimore Orioles":"bal",
    "Boston Red Sox":"bos",
    "New York Yankees":"nyy",
    "Tampa Bay Rays":"tb",
    "Toronto Blue Jays":"tor",
    "Athletics":"ath",
    "Houston Astros":"hou",
    "Los Angeles Angels":"laa",
    "Seattle Mariners":"sea",
    "Texas Rangers":"tex",
    "Chicago Cubs":"chc",
    "Cincinnati Reds":"cin",
    "Milwaukee Brewers":"mil",
    "Pittsburgh Pirates":"pit",
    "St. Louis Cardinals":"stl",
    "Atlanta Braves":"atl",
    "Miami Marlins":"mia",
    "New York Mets":"nym",
    "Philadelphia Phillies":"phi",
    "Washington Nationals":"wsh",
    "Arizona Diamondbacks":"ari",
    "Colorado Rockies":"col",
    "Los Angeles Dodgers":"lad",
    "San Diego Padres":"sd",
    "San Francisco Giants":"sf",
  },
  nhl: {
    "Boston Bruins":"bos",
    "Buffalo Sabres":"buf",
    "Detroit Red Wings":"det",
    "Florida Panthers":"fla",
    "Montreal Canadiens":"mtl",
    "Ottawa Senators":"ott",
    "Tampa Bay Lightning":"tb",
    "Toronto Maple Leafs":"tor",
    "Chicago Blackhawks":"chi",
    "Colorado Avalanche":"col",
    "Dallas Stars":"dal",
    "Minnesota Wild":"min",
    "Nashville Predators":"nsh",
    "St. Louis Blues":"stl",
    "Utah Mammoth":"utah",
    "Winnipeg Jets":"wpg",
    "Carolina Hurricanes":"car",
    "Columbus Blue Jackets":"cbj",
    "New Jersey Devils":"nj",
    "New York Islanders":"nyi",
    "New York Rangers":"nyr",
    "Philadelphia Flyers":"phi",
    "Pittsburgh Penguins":"pit",
    "Washington Capitals":"wsh",
    "Anaheim Ducks":"ana",
    "Calgary Flames":"cgy",
    "Edmonton Oilers":"edm",
    "Los Angeles Kings":"la",
    "San Jose Sharks":"sj",
    "Seattle Kraken":"sea",
    "Vancouver Canucks":"van",
    "Vegas Golden Knights":"vgk",
  },
};
for (const [sport, clubs] of Object.entries(teams)) {
  for (const [name, code] of Object.entries(clubs)) {
    register(sport,[name, code, name.replace(/^Los Angeles /,"LA ").replace(/^New York /,"NY ")],
      `https://a.espncdn.com/i/teamlogos/${sport}/500/${code}.png`);
  }
}

// National sides only, never infer a player's nationality from a surname.
const nations:Record<string,string> = {
  ar:"Argentina|Los Pumas|Las Leonas|Los Leones",au:"Australia",za:"South Africa|Sudáfrica",
  nz:"New Zealand|Nueva Zelanda",gb:"Great Britain|Gran Bretaña","gb-eng":"England|Inglaterra",
  "gb-sct":"Scotland|Escocia","gb-wls":"Wales|Gales",fr:"France|Francia",it:"Italy|Italia",
  es:"Spain|España",be:"Belgium|Bélgica",nl:"Netherlands|Países Bajos|Holanda",de:"Germany|Alemania",
  jp:"Japan|Japón",in:"India",cn:"China",us:"USA|Estados Unidos|United States",cl:"Chile",
  uy:"Uruguay",ca:"Canada",br:"Brazil|Brasil",pk:"Pakistan",kr:"South Korea|Corea del Sur",
  fj:"Fiji|Fiyi",ws:"Samoa",to:"Tonga",ge:"Georgia",pt:"Portugal",ro:"Romania|Rumania",
  my:"Malaysia|Malasia",eg:"Egypt|Egipto",pl:"Poland|Polonia",at:"Austria",mx:"Mexico",
};
for (const [code, names] of Object.entries(nations)) {
  for (const sport of ["rugby","hockey"]) register(sport,names.split("|"),"https://flagcdn.com/w80/"+code+".png");
}
register("hockey",["Ireland","Irlanda"],"https://flagcdn.com/w80/ie.png");

export function liveTeamLogos(sport:string, name:string):string[] {
  const key=normalize(name).replace(/ (?:w|women|femenino|fem|u20|u21)$/,"");
  return marks.get(sport+":"+key) ?? [];
}

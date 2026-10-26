import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import vm from "node:vm";
import {argentinaDay, validFixtures, selectAgenda, fixtureSummary, agendaText} from "../public/partidos-hoy/agenda-model.js";

const fixture = (id,extra={}) => ({id,league_id:128,kickoff:"2026-10-25T18:00:00Z",status:"NS",home:{name:"Local"},away:{name:"Visitante"},league:{name:"Liga Profesional",country:"Argentina"},home_goals:null,away_goals:null,...extra});

test("the agenda changes day at Argentina midnight, including the UTC date boundary",()=>{
  assert.equal(argentinaDay(new Date("2026-10-26T02:59:59Z")),"2026-10-25");
  assert.equal(argentinaDay(new Date("2026-10-26T03:00:00Z")),"2026-10-26");
  assert.equal(validFixtures([fixture(1),fixture(2,{kickoff:"2026-10-26T02:30:00Z"}),fixture(3,{kickoff:"2026-10-26T03:00:00Z"}),null,{id:4}],"2026-10-25").length,2);
});

test("filters and chronological ordering preserve the original fixtures and proper names",()=>{
  const input=[fixture(1,{league_id:300,league:{name:"Another league",country:"Spain"}}),fixture(2,{kickoff:"2026-10-25T17:00:00Z"}),fixture(3,{league_id:39,league:{name:"Premier League",country:"England"}})];
  const before=JSON.stringify(input);
  assert.deepEqual(selectAgenda(input,"argentina").map(x=>x.id),[2]);
  assert.deepEqual(selectAgenda(input,"featured").map(x=>x.id),[2,3]);
  assert.equal(selectAgenda(input,"all").length,3);
  assert.equal(JSON.stringify(input),before);
});

test("scheduled and unknown scores are never fabricated, and stale fixtures cannot claim live",()=>{
  assert.equal(fixtureSummary(fixture(1)).score,"");
  assert.equal(fixtureSummary(fixture(1,{status:"FT",home_goals:0,away_goals:0})).score,"0–0");
  assert.equal(fixtureSummary(fixture(1,{status:"FT",home_goals:null,away_goals:null})).score,"");
  const stale=fixtureSummary(fixture(1,{status:"2H",stale:true,home_goals:1,away_goals:0}));
  assert.equal(stale.live,false);
  assert.equal(stale.state,"Sin confirmación reciente");
  assert.equal(fixtureSummary(fixture(1,{status:"PST"}),"en").state,"Postponed");
});

test("the publication text is bounded and prioritizes live and upcoming matches",()=>{
  const input=[fixture(1,{status:"FT",home:{name:"Finished"},home_goals:2,away_goals:0}),fixture(2,{home:{name:"Upcoming"}}),fixture(3,{status:"1H",home:{name:"Live"},home_goals:0,away_goals:1})];
  const text=agendaText(input,"2026-10-25","featured","en",2);
  assert.ok(text.includes("Argentina time (UTC−3)"));
  assert.ok(text.indexOf("Live")<text.indexOf("Upcoming"));
  assert.ok(!text.includes("Finished"));
  assert.ok(!text.includes("undefined"));
});

const shareSource=await readFile(new URL("../public/share-tools.js",import.meta.url),"utf8");
function sharing({consent=null,copyError=false,nativeError=false}={}) {
  const events=[],copied=[],opened=[];
  const w={localStorage:{getItem:()=>JSON.stringify(consent)},navigator:{clipboard:{writeText:async text=>{if(copyError)throw new Error("denied");copied.push(text);}},share:async()=>{if(nativeError)throw new Error("cancelled");}},gtag:(...args)=>events.push(args),open:(...args)=>opened.push(args)};
  const d={createElement:()=>({select(){},remove(){}}),body:{appendChild(){}},execCommand:()=>false};
  vm.runInNewContext(shareSource,{window:w,document:d,URL,Object,TypeError,Error});
  return {api:w.LatenteShare,events,copied,opened};
}

test("share campaigns keep the selected match hash and discard inherited tracking or arbitrary parameters",()=>{
  const {api}=sharing();
  const url=new URL(api.urlFor("/?utm_source=old&token=private#/match/123","whatsapp","partido"));
  assert.equal(url.origin,"https://latente.cfd");
  assert.equal(url.hash,"#/match/123");
  assert.equal(url.searchParams.get("utm_source"),"whatsapp");
  assert.equal(url.searchParams.get("utm_campaign"),"compartir_organico");
  assert.equal(url.searchParams.has("token"),false);
  assert.equal(new URL(api.urlFor("/partidos-hoy/?lang=pt","copy","agenda")).searchParams.get("lang"),"pt");
  assert.throws(()=>api.urlFor("https://other.example/","copy"));
  assert.throws(()=>api.urlFor("//other.example/","copy"));
  assert.throws(()=>api.urlFor("javascript:alert(1)","copy"));
});

test("sharing is useful without analytics consent and only successful copies report a share",async()=>{
  const denied=sharing({consent:"none"});
  await denied.api.share({method:"copy",url:"/partidos-hoy/",kind:"agenda",text:"Today's fixtures"});
  assert.ok(denied.copied[0].includes("Today's fixtures\nhttps://latente.cfd/partidos-hoy/"));
  assert.equal(denied.events.length,0);
  const allowed=sharing({consent:"analytics"});
  await allowed.api.share({method:"copy",url:"/#/match/123",kind:"partido"});
  assert.equal(allowed.events[0][1],"share");
  assert.equal(allowed.events[0][2].send_to,"G-WGKG57N8FD");
  assert.equal(allowed.events[0][2].item_id,"/#/match/123");
  const failed=sharing({consent:"all",copyError:true});
  await assert.rejects(failed.api.share({method:"copy",url:"/"}));
  assert.equal(failed.events.length,0);
});

test("opening WhatsApp reports intent, and cancelling the native dialog reports no share or conversion",async()=>{
  const whatsapp=sharing({consent:"analytics"});
  await whatsapp.api.share({method:"whatsapp",url:"/partidos-hoy/",title:"Agenda",kind:"agenda"});
  assert.equal(new URL(whatsapp.opened[0][0]).hostname,"wa.me");
  assert.equal(whatsapp.events[0][1],"share_intent");
  const native=sharing({consent:"all",nativeError:true});
  await assert.rejects(native.api.share({method:"native",url:"/"}));
  assert.equal(native.events.length,0);
  assert.ok(!whatsapp.events.some(x=>x[1]==="conversion"));
});

// The home agenda already has a permanent WhatsApp channel in the header.
// Its card stays compact without suppressing WhatsApp from other share actions.
test("home agenda keeps copy and native share without the redundant WhatsApp action",async()=>{
  const component=await readFile(new URL("../src/share-actions.tsx",import.meta.url),"utf8");
  assert.match(component,/showWhatsApp = true/);
  assert.match(component,/showWhatsApp && <a class="share-whatsapp"/);
  assert.match(component,/<ShareActions title=\{t\.agenda \+ " · Latente"\} path=\{path\} kind="agenda" language=\{language\} showWhatsApp=\{false\}\/>/);
  assert.match(component,/onClick=\{\(\) => void send\("copy"\)\}/);
  assert.match(component,/onClick=\{\(\) => void send\("native"\)\}/);
});

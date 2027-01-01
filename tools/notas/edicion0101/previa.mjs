import fs from 'node:fs'
import { execFileSync as run } from 'node:child_process'
import { pathToFileURL } from 'node:url'
run('npm',['install','--prefix','tools/notas/edicion0101','--no-save','--no-audit','--ignore-scripts','sharp@0.34.5'])
const {default:sharp}=await import("sharp");
const ruta = 'frontend/public/images/brand/latente-logo-420.webp'
const urls={"gre":"https://a.espncdn.com/photo/2026/1120/r1748569_1296x729_16-9.jpg","her":"https://a.espncdn.com/i/headshots/nba/players/full/4395725.png","jok":"https://a.espncdn.com/i/headshots/nba/players/full/3112335.png","mil":"https://a.espncdn.com/i/teamlogos/nba/500/mil.png","den":"https://a.espncdn.com/i/teamlogos/nba/500/den.png","eve":"https://a.espncdn.com/i/teamlogos/soccer/500/368.png","logo":"https://latente.ar/images/brand/latente-logo-420.webp"}
const img={};
for(const [k,url] of Object.entries(urls)){
  const p=k==='logo'?ruta:k+'.'+url.split('.').pop()
  if(k!=='logo')run('curl',['-fsSL','--retry','2','--max-time','18','-o',p,url])
  const m = await sharp(p).metadata()
  console.log(k,m.width,m.height,m.format)
  img[k]='data:image/'+(p.endsWith('.jpg')?'jpeg':p.split('.').pop())+';base64,'+fs.readFileSync(p).toString('base64')
}
async function render(name,html){
  fs.writeFileSync(name+'.html','<!doctype html><meta charset="utf-8">'+html)
  run('google-chrome',['--headless','--disable-gpu','--disable-dev-shm-usage','--hide-scrollbars','--window-size=1280,720','--virtual-time-budget=3000','--screenshot='+name+'.png',pathToFileURL(name+'.html').href])
  await sharp(name+'.png').jpeg({quality:90}).toFile(name+'.jpg')
  const mini=await sharp(name+'.jpg').resize(346).jpeg().toBuffer()
  console.log('MINI'+name+'='+mini.toString('base64'))
  const s=fs.readFileSync(name+'.jpg').toString('base64')
  console.log('LATENTE-'+name+'-size='+s.length)
  for(let i=0;i<s.length;i+=2880)console.log('LATENTE-'+name+'-'+i+'='+s.slice(i,i+2880))
}
const common=`<style>
*{box-sizing:border-box}body{margin:0;background:#10151d;width:1280px;height:720px;overflow:hidden;color:#f6f1e4;font-family:"DejaVu Sans",sans-serif}img{object-fit:contain}body>*{position:absolute}.wood{inset:0;background:repeating-linear-gradient(94deg,#fff0 0 124px,#0003 125px,#fff1 126px,#0000 128px 176px);opacity:.6}.grain{position:absolute;inset:0;width:1280px;height:720px;mix-blend-mode:soft-light;opacity:.69;pointer-events:none}.badge{filter:drop-shadow(0 3px 0 #0006) drop-shadow(0 10px 9px #0005)}.brand{width:232px;left:46px;top:26px;background:linear-gradient(176deg,#fffdf5,#dfdfd8);border-radius:5px;box-shadow:0 3px 0 #b8bcb8,0 7px 20px #0004;padding:0 4px}.small{font-size:21px;letter-spacing:4.5px;font-weight:700}b{font-weight:900} .heavy{font:bold 112px/1 "DejaVu Sans",sans-serif;letter-spacing:-5px;transform:scaleX(.8);transform-origin:left;color:#fff9eb;text-shadow:0px 2px #c5baa6,0 5px #77716c,0 10px 19px #0009}.foil{background:#ffe09d;height:5px}
</style>`
const grain=`<svg class="grain" xmlns="http://www.w3.org/2000/svg"><filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".49" numOctaves="3" stitchTiles="stitch"/></filter><rect width="100%" height="100%" filter="url(#grain)" opacity=".92"/></svg>`
const brand='<img class="brand" src="'+img.logo+'">'
await render('everton',common+`
<div style="inset:0;background:radial-gradient(ellipse at 2% 89%,#254bb5,#123689 43%,#01112e 81%)"></div>
<div class="wood"></div>
<img style="width:1280px;height:720px;object-fit:cover;left:333px;top:0;mask-image:linear-gradient(90deg,transparent 6%,black 32%)" src="${img.gre}">
<div style="inset:0;background:linear-gradient(90deg,#061849ee,#0c287c99 34%,transparent 55%),linear-gradient(0deg,#03112daa,transparent 28%)"></div>
${grain}${brand}
<div class="small" style="top:153px;left:58px;color:#b4d9ff">PREMIER LEAGUE</div>
<div class="heavy" style="left:50px;top:194px">GREALISH</div>
<div class="foil" style="width:74px;left:59px;top:342px"></div>
<div style="left:43px;top:351px;font-weight:900;font-size:264px;line-height:1;color:#ffe09d;text-shadow:0 2px #e8b66b,0 5px #b07f40,0 15px 16px #020e36">0</div>
<div style="left:245px;top:435px;font-size:58px;line-height:1.01;font-weight:bold;letter-spacing:-2px">GOLES<br><span style="font-size:43px;letter-spacing:0">EN 2026</span></div>
<div style="left:59px;top:626px;width:406px;border-top:1px solid #e5edff77;padding-top:16px;font-size:23px;letter-spacing:1.5px;font-weight:bold">JACK GREALISH  ·  EVERTON</div>
<img class="badge" style="width:128px;right:36px;bottom:32px" src="${img.eve}">`)
await render('bucks',common+`
<div style="inset:0;background:radial-gradient(circle at 23% 40%,#287258 0%,#103e31 32%,#091c18 65%)"></div>
<div style="inset:0;clip-path:polygon(53.2% 0,100% 0,100% 100%,46.8% 100%);background:radial-gradient(circle at 74% 40%,#244d7c 0%,#102949 35%,#081320 65%)"></div>
<div class="wood"></div>
<div style="height:750px;left:638px;width:4px;background:#e3c98a;transform:skewX(-6.5deg)"></div>
${grain}
<img class="badge" src="${img.mil}" style="top:123px;left:24px;width:197px">
<img class="badge" src="${img.den}" style="top:119px;right:40px;width:170px">
<img class="badge" src="${img.her}" style="height:492px;top:77px;left:19px">
<img class="badge" src="${img.jok}" style="height:500px;top:69px;right:11px">
<div style="top:405px;height:169px;width:100%;background:linear-gradient(0deg,#041323,transparent)"></div>
<div style="top:559px;height:161px;width:100%;background:linear-gradient(#111d29,#07111b)"></div>
<div style="top:559px;height:3px;width:100%;background:#e8c480"></div>
${brand}
<div class="small" style="right:54px;top:49px">NBA &nbsp; / &nbsp; ENERO 2027</div>
<div class="heavy" style="left:54px;top:452px;font-size:79px;letter-spacing:-3px">T. HERRO</div>
<div class="heavy" style="right:54px;top:452px;transform-origin:right;font-size:79px;letter-spacing:-3px">N. JOKIĆ</div>
<div style="left:54px;top:604px;font-weight:bold;font-size:54px;letter-spacing:-2px">MILWAUKEE</div>
<div style="right:54px;top:604px;font-weight:bold;font-size:54px;letter-spacing:-2px">DENVER</div>
<div style="width:330px;text-align:center;left:475px;top:586px;font-weight:bold;color:#ffe09d;font-size:41px">12 ENE<br><span style="font-size:24px;letter-spacing:2px;color:#f8f5ed">22:00 · ARG</span></div>`)

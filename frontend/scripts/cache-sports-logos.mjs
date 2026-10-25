/** Cache real federation marks into Vite's dist at build time.
 * This prevents slow/blocked third-party image requests on every page load.
 * Network failures must not break an unrelated release; remote URL fallback
 * remains available in SportNavLogo, and the pictogram remains last resort.
 * All assets are editorial identifiers, not endorsements or sponsorship.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { createHash } from "node:crypto";
const root = resolve(process.cwd(), "public/logos");
const commons = name => {
  const file = name.replaceAll(" ", "_");
  const md5 = createHash("md5").update(file).digest("hex");
  return "https://upload.wikimedia.org/wikipedia/commons/"+md5[0]+"/"+md5.slice(0,2)+"/"+encodeURIComponent(file);
};
export const MARKS = [
  {name:"wbc.png",url:"https://wbcboxing.com/wp-content/uploads/wbclogo-1.png",type:"png"},
  {name:"motogp.svg",url:commons("MotoGP_logo_(2024).svg"),type:"svg"},
  {name:"world-tennis.svg",url:"https://itftennis-ep.azureedge.net/media/assets/images/world_tennis_logo.svg",type:"svg"},
  {name:"golf-igf.jpg",url:"https://www.paralympic.org/sites/default/files/styles/large_original/public/images/151218142537909_IGF_RGB.jpg?itok=-uZtDZdy",type:"jpeg"},
];
await mkdir(root,{recursive:true});
await Promise.all(MARKS.map(async mark=>{
  try {
    const response=await fetch(mark.url,{
      headers:{"User-Agent":"LatenteSports/1.0 (editorial asset cache; https://latente.cfd)"},
      signal:AbortSignal.timeout(10000)
    });
    if(!response.ok)throw new Error("HTTP "+response.status);
    const contentType=response.headers.get("content-type")||"";
    const bytes=Buffer.from(await response.arrayBuffer());
    if(bytes.length<200||bytes.length>2000000)throw new Error("Invalid asset size "+bytes.length);
    if(mark.type==="svg"){
      const str=bytes.toString("utf8");
      if(!str.includes("<svg")||!contentType.includes("svg")&&!contentType.includes("xml")&&!contentType.includes("text/plain"))
        throw new Error("Source is not an SVG");
      if(/<script|onload\s*=|javascript:|<foreignObject/i.test(str)) throw new Error("Unsafe SVG markup");
    } else if(mark.type==="png"){
      if(!bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))
        throw new Error("Source is not a PNG");
    } else if(bytes[0]!==0xff||bytes[1]!==0xd8||bytes[2]!==0xff){
      throw new Error("Source is not a JPEG");
    }
    await writeFile(resolve(root,mark.name),bytes);
    console.log("[logos] cached",mark.name,bytes.length,"bytes");
  } catch(error){
    console.warn("[logos] source not cached",mark.name,String(error));
  }
}));

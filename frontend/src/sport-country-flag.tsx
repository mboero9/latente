import {useState} from "preact/hooks";
import {uiLocale} from "./ui-locale";
/** Translate geography while retaining the supplied athlete/team name. */
export function SportCountryFlag({code,name}:{code?:string;name?:string}){
  const [failed,setFailed]=useState(false);
  let label=name||code||"—";
  if(code&&/^[A-Z]{2}$/.test(code))try{label=new Intl.DisplayNames([uiLocale()],{type:"region"}).of(code)||label;}catch{}
  return <span class="motogp-country">{code&&/^[A-Z]{2}$/.test(code)&&!failed&&
    <img width="24" height="18" alt="" src={`https://flagcdn.com/32x24/${code.toLowerCase()}.png`}
      loading="lazy" onError={()=>setFailed(true)}/>}<span>{label}</span></span>;
}

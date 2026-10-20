import { useState } from "preact/hooks";
import type { ComponentChildren } from "preact";

/** Try known sources in order and reset failures when the identity changes. */
export function IdentityImage({sources,alt="",fallback,width,height,class:className}:{
  sources:(string|undefined)[];alt?:string;fallback:ComponentChildren;
  width?:number;height?:number;class?:string;
}) {
  const candidates=[...new Set(sources.filter((src):src is string=>!!src))];
  const signature=candidates.join("\n");
  const [failure,setFailure]=useState({signature:"",index:0});
  const index=failure.signature===signature?failure.index:0;
  const src=candidates[index];
  if(!src)return <>{fallback}</>;
  return <img key={src} src={src} alt={alt} width={width} height={height}
    class={className} loading="lazy" decoding="async" referrerPolicy="no-referrer"
    onError={()=>setFailure({signature,index:index+1})}/>;
}

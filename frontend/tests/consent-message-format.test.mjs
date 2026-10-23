import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";

const script=readFileSync(new URL("../public/consent.js",import.meta.url),"utf8");
function launch(preference){
  const events=[];
  const store={getItem:(name)=>name==="latente-cookie-preferences-v1"?
    preference===null?null:JSON.stringify(preference):null};
  const window={dataLayer:[]};
  const document={body:null,readyState:"loading",
    addEventListener:(name,callback)=>events.push([name,callback])};
  runInNewContext(script,{window,document,location:{search:""},localStorage:store,URLSearchParams});
  return window.dataLayer;
}
test("GTM consent commands use gtag arguments, not opaque JS arrays",()=>{
  const commands=launch(null);
  assert.equal(commands.length,1);
  assert.equal(Object.prototype.toString.call(commands[0]),"[object Arguments]");
  assert.equal(commands[0][0],"consent");
  assert.equal(commands[0][1],"default");
  for(const key of ["ad_storage","analytics_storage","ad_user_data","ad_personalization"]){
    assert.equal(commands[0][2][key],"denied");
  }
});
test("existing analytics-only choice does not grant ad storage",()=>{
  const commands=launch("analytics");
  assert.equal(commands.length,2);
  assert.equal(commands[1][1],"update");
  assert.equal(commands[1][2].analytics_storage,"granted");
  assert.equal(commands[1][2].ad_storage,"denied");
  assert.equal(commands[1][2].ad_user_data,"denied");
});

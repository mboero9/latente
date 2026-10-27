import { test } from "node:test";
import assert from "node:assert/strict";
import worker from "../../deploy/cloudflare/worker.mjs";

const root="https://latente.dimebag.workers.dev";
const allowed="https://nginx-production-c1c2.up.railway.app";
const env={
  API_ORIGIN:allowed,
  ASSETS:{fetch:async()=>new Response("static", {status:200})},
};
const mockRequest=(path, method="GET")=>new Request(root+path,{method});

test("worker serves assets without contacting Railway",async()=>{
  const result=await worker.fetch(mockRequest("/"),env);
  assert.equal(result.status,200);
  assert.equal(await result.text(),"static");
});

test("visitor country comes from Cloudflare edge, not attacker-provided headers",async()=>{
  const req=new Request(root+"/api/visitor/country",{headers:{"CF-IPCountry":"AR"}});
  let result=await worker.fetch(req,env);
  assert.equal((await result.json()).data.country,null);
  Object.defineProperty(req,"cf",{value:{country:"AR"}});
  result=await worker.fetch(req,env);
  const body=await result.json();
  assert.equal(body.data.country,"AR");
  assert.ok(body.meta);
  assert.equal(result.headers.get("cache-control"),"no-store");
});

test("unsafe methods and developer documentation are blocked at edge",async()=>{
  const bad=await worker.fetch(mockRequest("/api/fixtures/123","POST"),env);
  assert.equal(bad.status,405);
  const previous=globalThis.fetch;
  globalThis.fetch=async()=>{throw new Error("Documentation must not reach the origin");};
  try {
    for (const path of ["/api/docs", "/api/docs/", "/api/docs/oauth2-redirect",
                        "/api/openapi.json", "/api/openapi.json/", "/api/DOCS/"]) {
      const docs=await worker.fetch(mockRequest(path),env);
      assert.equal(docs.status,404,path);
      assert.equal(docs.headers.get("location"),null,path);
      assert.equal(docs.headers.get("cache-control"),"no-store",path);
    }
  } finally {globalThis.fetch=previous;}
});

test("public API is proxied to fixed Railway domain without credentials",async()=>{
  const previous=globalThis.fetch;
  let called;
  globalThis.fetch=async(url,init)=>{
    called={url,init};
    return new Response('{"data":[],"meta":{"mode":"api"}}',{headers:{"Content-Type":"application/json"}});
  };
  try {
    const incoming=new Request(root+"/api/fixtures?date=2026-10-21",{
      headers:{Authorization:"Bearer private",Cookie:"secret=x"}
    });
    const response=await worker.fetch(incoming,env);
    assert.equal(response.status,200);
    assert.deepEqual((await response.json()).data,[]);
    assert.equal(called.url,allowed+"/api/fixtures?date=2026-10-21");
    assert.equal(called.init.headers.Authorization,undefined);
    assert.equal(called.init.headers.Cookie,undefined);
    assert.equal(called.init.redirect,"manual");
  } finally {globalThis.fetch=previous;}
});

test("HTML outage responses become retryable 502 JSON; no spoofed upstream domains",async()=>{
  const previous=globalThis.fetch;
  globalThis.fetch=async()=>new Response("<html>down</html>",{status:503,headers:{"Content-Type":"text/html"}});
  try {
    const response=await worker.fetch(mockRequest("/api/leagues"),env);
    assert.equal(response.status,502);
    assert.match(response.headers.get("content-type"),/application\/json/);
  } finally {globalThis.fetch=previous;}
  const bad=await worker.fetch(mockRequest("/api/leagues"),{...env,API_ORIGIN:"https://another-domain.example"});
  assert.equal(bad.status,503);
});

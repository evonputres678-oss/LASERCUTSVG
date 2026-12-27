// No Cloudflare credentials or real network actions: exercise the Worker with a mocked asset binding.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import worker from '../src/worker.js';
const origin='https://lasercutsvg.example.workers.dev';
const env={ASSETS:{fetch: async (req)=>{
 const p=new URL(req.url).pathname;
 const file=p==='/'?'index.html':p.slice(1);
 return new Response(await readFile(new URL('../public/'+file,import.meta.url)),{headers:{'content-type':file.endsWith('.xml')?'application/xml':file.endsWith('.html')?'text/html':'text/plain'}});
}}};
for (const path of ['/', '/index.html','/robots.txt','/sitemap.xml']) {
 const r=await worker.fetch(new Request(origin+path),env);
 assert.equal(r.status,200,path); assert.equal(r.headers.get('location'),null);
 const t=await r.text(); assert.ok(t.includes(origin),path); assert.ok(!t.includes('__LASERCUTSVG_ORIGIN__'),path);
}
const health=await worker.fetch(new Request(origin+'/api/health'),env);
assert.deepEqual(await health.json(),{ok:true,ai:false,needsKey:false,google:null,telegram:false,orderContact:null});
const config=await readFile(new URL('../wrangler.jsonc',import.meta.url),'utf8');
assert.match(config,/"name":\s*"lasercutsvg"/);
assert.doesNotMatch(config,/"account_id"\s*:|"routes"\s*:|"kv_namespaces"\s*:|"triggers"\s*:/);
console.log('PASS standalone Worker, separate request origin, health and config isolation');

// Run: node test/export-compatibility.mjs
// A delayed in-process worker exercises the same app entry point, real geometry builders and export handler.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from '../public/core/pipeline.js';
import { finishProject } from '../public/core/projects.js';
import { MACHINES, toGcode, toLightBurn } from '../public/core/machine.js';
import { withMaterial, toGcodePlus, jobStats, testGrid, toDXF } from '../public/core/laserjob.js';
import { planJob } from '../public/core/playjob.js';
import { importDXF, importPDFVector } from '../public/core/importers.js';
const { JSDOM } = await import(process.env.JSDOM || 'jsdom');
const pub = fileURLToPath(new URL('../public/', import.meta.url));
const html = await readFile(pub + 'index.html', 'utf8');
const dom = new JSDOM(html, { url: 'http://localhost/', pretendToBeVisual: true });
const w = dom.window;
for (const k of ['window','document','localStorage','sessionStorage','Node','HTMLElement','Image','Blob','URL','navigator','getComputedStyle','DOMParser','XMLSerializer','File','Event','CustomEvent']) {
  try { globalThis[k] = k === 'window' ? w : w[k]; } catch {}
}
w.HTMLElement.prototype.scrollIntoView = () => {};
globalThis.requestAnimationFrame = f => setTimeout(f, 0);
const originalFetch = globalThis.fetch, requests = [];
globalThis.fetch = async (u, o) => {
  const s = String(u); requests.push(s);
  if (s.includes('/api/health')) return new Response('{"ok":true,"ai":false,"google":null}');
  if (s.startsWith('file:')) return new Response(await readFile(fileURLToPath(s)));
  const m = s.match(/(?:^|\/)(i18n\/\w+\.json|gallery\/meta\.json|free\/(?:meta|pack)\.json)$/);
  if (m) return new Response(await readFile(pub + m[1]));
  return originalFetch(u,o);
};
w.fetch = globalThis.fetch;
const downloads = [];
w.claude = { use: async () => ({ save: async d => downloads.push(d) }) };
let hold = false, releaseHeld = null, pending = 0;
globalThis.Worker = class {
  postMessage({ id, input, opts }) {
    pending++;
    const finish = () => {
      try {
        const res = input.kind === 'project' ? finishProject(input, opts) : build(input, opts);
        this.onmessage({ data: { id, res } });
      } catch (e) { this.onmessage({data:{id,error:String(e)}}); }
      finally { pending--; }
    };
    if (hold) { hold=false; releaseHeld=finish; }
    else setTimeout(finish, 35);
  }
  terminate() {}
};
const errors = [];
w.addEventListener('error', e => errors.push(e.message));
w.localStorage.setItem('laser-dashboard-mode', 'workshop');
w.localStorage.setItem('laser-svg-maker-v1', 'should be deleted');
w.localStorage.setItem('unrelated-app-data', 'keep this');
await import(pathToFileURL(pub + 'app.js').href);
assert.equal(w.localStorage.getItem('laser-dashboard-mode'), 'workshop');
assert.equal(w.localStorage.getItem('laser-svg-maker-v1'), null);
assert.equal(w.localStorage.getItem('unrelated-app-data'), 'keep this');
const $ = s => w.document.querySelector(s);
const sleep = ms => new Promise(r => setTimeout(r,ms));
async function until(fn, label, ms=15000) {
  const end = Date.now()+ms;
  while (Date.now()<end) { if(fn()) return; await sleep(30); }
  assert.fail('Timed out: '+label);
}
const ready = () => $('#preview').getAttribute('aria-busy') === 'false' && !$('#download').disabled && pending === 0;
const settle = async () => { await until(ready,'preview ready'); await sleep(1000); await until(ready,'full quality ready'); };

// Deliberately use innocuous representative geometry: engraved square, scoring line,
// and closed cut border, thus every operation must be independently removable.
const rect = (x,y,w,h) => ({pts:[[x,y],[x+w,y],[x+w,y+h],[x,y+h],[x,y]],closed:true});
const job = {W:100,H:80,engRule:'evenodd',eng:[rect(10,10,30,20)],score:[{pts:[[10,40],[80,40]],closed:false}],cut:[rect(5,5,90,65)]};
const normal = withMaterial(MACHINES.x20pro,'birch3');
const parse = xml => {const d=new DOMParser().parseFromString(xml,'application/xml');assert.equal(d.querySelector('parsererror'),null);return d};
const enabled = parse(toLightBurn(job, normal));
assert.equal(enabled.querySelectorAll('CutSetting').length,3);
assert.equal(enabled.querySelectorAll('Shape[CutIndex="2"]').length,1);
const dxf = toDXF(job);
assert.match(dxf,/AC1009/);
for(const k of ['CUT','SCORE','ENGRAVE']) assert.match(dxf,new RegExp(k));
const imported=importDXF(dxf);
assert.ok(Math.abs(imported.w-90)<0.01);
assert.ok(Math.abs(imported.h-65)<0.01);
for (const m of [withMaterial(normal,'slate'),withMaterial(normal,'aluminium'),{...normal,cut:{...normal.cut,power:0}}, {...normal,cut:{...normal.cut,passes:0}}]) {
  const lb=parse(toLightBurn(job,m));
  assert.equal(lb.querySelector('Shape[CutIndex="2"]'),null);
  assert.deepEqual([...lb.querySelectorAll('CutSetting index')].map(x=>x.getAttribute('Value')),['0','1']);
  for(const g of [toGcode(job,m).text,toGcodePlus(job,m).text]) {
    assert.doesNotMatch(g,/^; cut:/mi);
    assert.doesNotMatch(g,/\bS1000\b/,'disabled full power cut never emitted');
  }
  assert.equal(jobStats(job,m).parts.cut,0);
  assert.equal(planJob(job,m,'M10 10L40 10').steps.some(s=>s.kind==='cut'),false);
  assert.equal(toDXF(job),dxf,'geometry unchanged by machine settings');
}
const disabled = {...normal,engrave:{...normal.engrave,power:0},score:{...normal.score,power:0},cut:{...normal.cut,power:0}};
assert.equal(parse(toLightBurn(job,disabled)).querySelectorAll('Shape').length,0);
assert.equal(jobStats(job,disabled).seconds,0);
assert.equal(planJob(job,disabled).steps.length,0);
for(const key of ['slate','aluminium']) {
  const g=testGrid({material:key,m:normal});
  assert.equal(g.job.cut.length,0);
  assert.doesNotMatch(g.gcode,/cut the card out/);
  assert.throws(()=>testGrid({material:key,m:normal,mode:'cut'}),/engraving only/);
}
const inDxf=(units,value)=>[0,'SECTION',2,'HEADER',9,'$INSUNITS',70,units,0,'ENDSEC',0,'SECTION',2,'ENTITIES',0,'LINE',8,'0',10,0,20,0,11,value,21,0,0,'ENDSEC',0,'EOF'].join('\r\n');
for(const [units,value,width] of [[1,1,25.4],[8,1000000,25.4],[9,1000,25.4],[13,10000,10],[12,10000000,10]]) {
  assert.ok(Math.abs(importDXF(inDxf(units,value)).w-width)<0.01,'correct unit conversion '+units);
}
await assert.rejects(importPDFVector(Buffer.from('%PDF-1.4\n1 0 obj << /Length 12 >>\nstream\nM1')), /Truncated PDF stream/);
await assert.rejects(importPDFVector(Buffer.from('%PDF-1.4\n1 0 obj << /Test <123')), /Truncated PDF hex string/);
console.log('PASS operation filtering, estimates, preview, calibration card, DXF units and malformed PDF');

await settle();
// Featured designs change with each release; find the exact fixture by search.
const search=$('#shQ'); assert.ok(search,'gallery search'); search.value='Café menu QR sign';
search.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
await until(()=>$('#showcase [data-scid="nx2-qr-cafe"]'),'QR cafe gallery');
$('#showcase [data-scid="nx2-qr-cafe"]').click();
await settle();
const choose=(id,value)=>{ const e=$(id);assert.ok(e,id); e.value=value; e.dispatchEvent(new w.Event('change',{bubbles:true})); };
async function download(sel,ext){
  downloads.length=0;
  $(sel).click();
  await until(()=>downloads.some(d=>d.filename.endsWith(ext)),'download '+ext);
  const data=downloads.find(d=>d.filename.endsWith(ext)).data;
  await sleep(600);
  return data;
}
choose('#lzMaterial','birch3');await settle();
assert.equal($('#lzCutP').value,'100');
const svg1=await download('#download','.svg');
const dxf1=await download('#saveDxf','.dxf');
const lb1=await download('#saveLbrn','.lbrn2');
assert.ok(parse(svg1).querySelector('#cut'));
assert.ok(parse(lb1).querySelector('Shape[CutIndex="2"]'));
assert.match(dxf1,/CUT/);
for (const mat of ['slate','aluminium']) {
  choose('#lzMaterial',mat);await settle();
  assert.equal($('#lzCutP').value,'0');
  assert.equal($('#lzPasses').value,'0');
  const lb=await download('#saveLbrn','.lbrn2');
  assert.equal(parse(lb).querySelector('Shape[CutIndex="2"]'),null);
  assert.equal(await download('#download','.svg'),svg1);
  assert.equal(await download('#saveDxf','.dxf'),dxf1);
}
choose('#machine','other');await settle();
assert.equal($('#lzCutP').value,'0');
assert.equal($('#lzPasses').value,'0');
choose('#lzMaterial','birch3');await settle();
assert.equal($('#lzCutP').value,'100');
assert.equal($('#lzPasses').value,'1');
choose('#lzMaterial','');choose('#lzPasses','0');await settle();
assert.equal(parse(await download('#saveLbrn','.lbrn2')).querySelector('Shape[CutIndex="2"]'),null);
choose('#lzPasses','1');choose('#lzCutP','0');await settle();
assert.equal(parse(await download('#saveLbrn','.lbrn2')).querySelector('Shape[CutIndex="2"]'),null);
assert.deepEqual(errors,[]);
console.log('PASS real app material switching, zero inputs and SVG/DXF geometry preservation');
dom.window.close();
process.exit(0);

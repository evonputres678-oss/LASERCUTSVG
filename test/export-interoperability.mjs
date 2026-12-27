// Run: node test/export-interoperability.mjs
// For independent parser fixtures: EXPORT_AUDIT_DIR=/tmp/laser-interop node test/export-interoperability.mjs
// Actual application presets, deterministic local worker, identical geometry and export functions.
import assert from 'node:assert/strict';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { GALLERY } from '../public/core/gallery.js';
import { sheetJob } from '../public/core/machine.js';
import { pathToRings } from '../public/core/svgimport.js';
import { copiesResult } from '../public/core/bedtools.js';
import { safeFilePart, xmlText } from '../public/core/export-text.js';
import { projectBundle, storeZip } from '../public/core/project-bundle.js';
import { deflateSync } from 'node:zlib';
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
let hold = false, releaseHeld = null, pending = 0, last = null;
globalThis.Worker = class {
  postMessage({ id, input, opts }) {
    pending++;
    const finish = () => {
      try {
        const res = input.kind === 'project' ? finishProject(input, opts) : build(input, opts); last={res,input,opts};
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
await import(pathToFileURL(pub + 'app.js').href);
assert.equal(w.localStorage.getItem('laser-dashboard-mode'), 'workshop');
const $ = s => w.document.querySelector(s);
const sleep = ms => new Promise(r => setTimeout(r,ms));
async function until(fn, label, ms=60000) {
  const end = Date.now()+ms;
  while (Date.now()<end) { if(fn()) return; await sleep(30); }
  assert.fail('Timed out: '+label);
}
const ready = () => $('#preview').getAttribute('aria-busy') === 'false' && !$('#download').disabled && pending === 0;
const settle = async () => { await until(ready,'preview ready'); await sleep(1000); await until(ready,'full quality ready'); };

const parse = xml => {
  const d = new DOMParser().parseFromString(xml,'application/xml');
  assert.equal(d.querySelector('parsererror'),null,'valid exported XML');
  return d;
};
const uniqueIDs = svg => {
  const ids = [...parse(svg).querySelectorAll('[id]')].map(e=>e.id);
  assert.equal(new Set(ids).size,ids.length,'combined SVG IDs unique');
};
const rectangle = (x,y,w,h) => 'M'+x+' '+y+'L'+(x+w)+' '+y+'L'+(x+w)+' '+(y+h)+'L'+x+' '+(y+h)+'Z';
const raw = {parts:[
  {name:'one',label:'سارة---محمد',w:80,h:80,cut:[rectangle(0,0,80,80)]},
  {name:'two',label:'ܣܠܝܡ & Café',w:80,h:80,cut:[rectangle(0,0,80,80)]}
]};
const separated = finishProject(raw,{bed:{w:100,h:100}});
assert.equal(separated.sheets.length,2);
for(const s of separated.sheets) { parse(s.svg); assert.match(s.svg,/id="cut"/); }
assert.match(separated.sheets[0].svg,/سارة-محمد/);
uniqueIDs(separated.combined);
assert.match(separated.combined,/id="cut-sheet-2"/);
uniqueIDs(copiesResult(separated,{rows:1,cols:2,bedW:400,bedH:400}).combined);
const layered=build({kind:'vector',ds:[rectangle(0,0,30,20)],w:30,h:20},{mode:'layered',border:'offset',bed:{w:100,h:100}});
assert.ok(layered.sheets.length>1);uniqueIDs(layered.combined);
const j0=sheetJob(separated,separated.sheets[0]);
const badControl=String.fromCharCode(11), lone=String.fromCharCode(0xd83d);
const note=parse(toLightBurn(j0,MACHINES.x20pro,{name:'سارة & محمد'+badControl+' <Café> 😀'})).querySelector('Notes').getAttribute('Notes');
assert.ok(note.startsWith('سارة & محمد� <Café> 😀'));
assert.equal(safeFilePart('A / B',{dashSpaces:true}),'A-B');
const emoji='A'.repeat(23)+'😀';
assert.equal(safeFilePart(emoji+'Z',{maxChars:24,dashSpaces:true}),emoji);
assert.equal(xmlText('A'+lone),'A�');
assert.throws(()=>storeZip([{name:'broken'+lone+'.svg',data:'x'}]),/Invalid ZIP entry name/);

function blobBytes(blob){return new Promise((resolve,reject)=>{const r=new w.FileReader();r.onload=()=>resolve(Buffer.from(r.result));r.onerror=()=>reject(r.error);r.readAsArrayBuffer(blob);})}
function zipEntries(buf) {
  const e=buf.length-22;assert.equal(buf.readUInt32LE(e),0x06054b50);
  const n=buf.readUInt16LE(e+10), start=buf.readUInt32LE(e+16);let i=start;
  const files=new Map();
  for(let k=0;k<n;k++){
    assert.equal(buf.readUInt32LE(i),0x02014b50);
    const size=buf.readUInt32LE(i+24),len=buf.readUInt16LE(i+28),offset=buf.readUInt32LE(i+42);
    const name=buf.toString('utf8',i+46,i+46+len), localLen=buf.readUInt16LE(offset+26);
    const data=buf.subarray(offset+30+localLen,offset+30+localLen+size);
    files.set(name,data);i+=46+len+buf.readUInt16LE(i+30)+buf.readUInt16LE(i+32);
  }
  assert.equal(i,e);return files;
}
const invalidBase=projectBundle({base:'A'+lone,title:'B'+lone,sheets:[separated.sheets[0]]});
const invalidFiles=zipEntries(await blobBytes(invalidBase)),invalidManifest=JSON.parse(invalidFiles.get('manifest.json').toString());
assert.ok(invalidFiles.has(invalidManifest.sheets[0].file),'ZIP UTF-8 entry and manifest agree');
assert.equal(invalidManifest.title,'B�');
console.log('PASS XML labels/notes, combined operation IDs, Unicode filenames and ZIP manifest');

// Small PDF content fixtures; page dictionary, inherited rotation, compressed
// stream and explicit PDF painting operations.
function pdf(content,{box='0 0 100 50',page='',parent=''}={}) {
  const bytes=deflateSync(Buffer.from(content));
  return Buffer.concat([Buffer.from('%PDF-1.4\n1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 '+parent+' >> endobj\n3 0 obj << /Type /Page /Parent 2 0 R /MediaBox ['+box+'] '+page+' /Contents 4 0 R >> endobj\n4 0 obj << /Filter /FlateDecode /Length '+bytes.length+' >>\nstream\n'),bytes,Buffer.from('\nendstream\nendobj')]);
}
const mm=25.4/72, near=(a,b,tol=.001)=>assert.ok(Math.abs(a-b)<=tol,a+' != '+b);
const border=await importPDFVector(pdf('0 0 100 50 re S 20 10 15 15 re S'));
assert.equal(border.closedCount,2);near(border.w,100*mm);near(border.h,50*mm);
const background=await importPDFVector(pdf('q 1 g 0 0 100 50 re f Q 20 10 15 15 re S'));
assert.equal(background.closedCount,1);near(background.w,15*mm);near(background.h,15*mm);
const black=await importPDFVector(pdf('0 g 0 0 100 50 re f'));
assert.equal(black.closedCount,1);near(black.w,100*mm);
for(const op of ['f','f*','B','B*','b','b*']){
  const triangle=await importPDFVector(pdf('10 10 m 30 10 l 15 30 l f'.replace(/f$/,op)));
  assert.equal(triangle.closedCount,1,op+' implicitly closes filled polygon');assert.equal(triangle.openCount,0);
}
const stroke=await importPDFVector(pdf('0 0 m 5 0 l 5 5 l 20 0 m 25 0 l 25 5 l s'));
assert.equal(stroke.closedCount,1);assert.equal(stroke.openCount,1);
const triangle='10 90 m 90 90 l 20 70 l h S';
for(const [page,parent,w,h,points] of [
  ['', '',80,20,[[0,0],[80,0],[10,20]]],
  ['/UserUnit 2','',160,40,[[0,0],[160,0],[20,40]]],
  ['','/Rotate 90',20,80,[[20,0],[20,80],[0,10]]],
  ['/Rotate 180','',80,20,[[80,20],[0,20],[70,0]]],
  ['/Rotate 270','',20,80,[[0,80],[0,0],[20,70]]],
  ['/UserUnit 2','/Rotate 90',40,160,[[40,0],[40,160],[0,20]]],
]){
  const p=await importPDFVector(pdf(triangle,{box:'0 0 200 100',page,parent}));
  near(p.w,w*mm);near(p.h,h*mm);
  const pts=pathToRings(p.ds[0])[0].pts;
  assert.equal(pts.length,points.length);pts.forEach(([x,y],i)=>{near(x,points[i][0]*mm);near(y,points[i][1]*mm);});
}
const nested=await importPDFVector(pdf('0 0 10 10 re S q 1 0 0 1 30 40 cm 2 0 0 1.5 0 0 cm 0 0 10 20 re S Q',{box:'0 0 200 200'}));
near(nested.w,50*mm);near(nested.h,70*mm);
console.log('PASS PDF actual cut-border, white background, implicit closure, mm units and rotated page orientation');

const ids=['nx2-qr-cafe','bx-crate','fx-heart','tg2-place-heart','tg2-favor','kc-engrave','gm-puzzle','sk-vase','wk-guestbook','wk-earrings','hk-board','jw-wedding','wa3-favor-arabic','pa-floral','fr-cloud','wg4-arabic','wg3-rail-ar','wp3-panel-hex','wp3-hinge-wave-spine','wp3-coaster-botanical','wb3-layered-sureth-key','wb3-family-kurdish','wb3-ar-booking-qr'];
const selected=GALLERY.flatMap(sec=>sec.items.map(it=>({sec,it})));
async function open(id) {
  const v=selected.find(x=>x.it.id===id);assert.ok(v,id);
  $('#openGallery').click();await sleep(10);
  const tab=[...w.document.querySelectorAll('#galTabs .gtab')].find(b=>b.dataset.g===v.sec.id);assert.ok(tab,id);tab.click();
  const card=$('#galBody .gtile[data-id="'+id+'"]');assert.ok(card,id);card.click();await settle();
}
const pkey=p=>p.map(v=>Math.round(v*1000)).join(',');
function clean(r){
  const p=r.pts.map(pkey).filter((v,i,a)=>i===0||v!==a[i-1]);
  if(r.closed&&p.length>1&&p[0]===p.at(-1))p.pop();
  return p;
}
function canonical(r){
  const p=clean(r);if(!p.length)return '';
  const s=p.join(';'),t=p.slice().reverse().join(';');
  if(!r.closed)return 'O:'+ (s<t?s:t);
  const min=p.reduce((a,b)=>a<b?a:b);let best=null;
  for(let i=0;i<p.length;i++)if(p[i]===min){
    const forward=p.slice(i).concat(p.slice(0,i)).join(';');
    const reverse=p.slice(0,i+1).reverse().concat(p.slice(i+1).reverse()).join(';');
    for(const x of [forward,reverse])if(best===null||x<best)best=x;
  }
  return 'C:'+best;
}
function duplicateCuts(rings) {
  const paths=new Set(),segments=new Set();
  for(const r of rings) {
    const k=canonical(r);assert.ok(!paths.has(k),'duplicate cut contour');paths.add(k);
    const p=clean(r);
    for(let j=1;j<p.length+(r.closed?1:0);j++){
      const a=p[j-1],b=p[j%p.length];if(a===b)continue;
      const k=a<b?a+'|'+b:b+'|'+a;
      assert.ok(!segments.has(k),'duplicate exact cut segment');segments.add(k);
    }
  }
}
const out=process.env.EXPORT_AUDIT_DIR;if(out)await mkdir(out,{recursive:true});
await settle();
let sheets=0,cuts=0;
for(const id of ids){
  await open(id);
  const res=last?.res;assert.ok(res?.sheets?.length,id);
  for(let i=0;i<res.sheets.length;i++){
    const s=res.sheets[i],j=sheetJob(res,s);cuts+=j.cut.length;sheets++;
    duplicateCuts(j.cut);
    const xml=parse(s.svg);near(parseFloat(xml.documentElement.getAttribute('width')),j.W,.051);
    near(parseFloat(xml.documentElement.getAttribute('height')),j.H,.051);
    const dx=toDXF(j),lb=toLightBurn(j,MACHINES.x20pro,{name:id});parse(lb);
    const all=[...j.cut,...j.score,...j.eng].flatMap(r=>r.pts);
    if(all.length) {
      const imported=importDXF(dx);
      let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
      for(const [x,y] of all){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}
      near(imported.w,Math.max(.01,maxX-minX),.003);near(imported.h,Math.max(.01,maxY-minY),.003);
    }
    if(out){
      const filename=out+'/'+id+'-'+(i+1);
      await writeFile(filename+'.svg',s.svg);await writeFile(filename+'.dxf',dx);await writeFile(filename+'.lbrn2',lb);
      await writeFile(filename+'.json',JSON.stringify({W:j.W,H:j.H,cut:j.cut.length,engrave:j.eng.length,score:j.score.length}));
    }
  }
  if(res.combined){uniqueIDs(res.combined);if(out)await writeFile(out+'/'+id+'-combined.svg',res.combined);}
}
console.log('PASS '+ids.length+' projects, '+sheets+' sheets, '+cuts+' cut contours; no exact duplicates, mm/geometry checked');

// The actual app download handlers use the same sanitized filename in
// ordinary SVG, LightBurn and ZIP. The name lands exactly at the old
// UTF-16 truncation boundary, plus a legitimate multi-hyphen Arabic label.
await open('wa3-favor-arabic');
const input=$('#tg2Names');
input.value='سارة---محمد';input.dispatchEvent(new w.Event('input',{bubbles:true}));await settle();
async function download(selector, ext) {
  const before=downloads.length;$(selector).click();
  await until(()=>downloads.slice(before).some(d=>d.filename.endsWith(ext)),'download '+ext);
  const item=downloads.slice(before).find(d=>d.filename.endsWith(ext));await sleep(500);
  return item;
}
const arabic=await download('#download','.svg');
parse(arabic.data);assert.ok(arabic.filename.includes('سارة---محمد'));
input.value=emoji;input.dispatchEvent(new w.Event('input',{bubbles:true}));await settle();
const unicodeSVG=await download('#download','.svg');
const unicodeLB=await download('#saveLbrn','.lbrn2');
const unicodeZIP=await download('#downloadBundle','.zip');
assert.ok(unicodeSVG.filename.includes(emoji));assert.ok(unicodeLB.filename.includes(emoji));
assert.ok(parse(unicodeLB.data).querySelector('Notes').getAttribute('Notes').includes(emoji));
const files=zipEntries(await blobBytes(unicodeZIP.data));const manifest=JSON.parse(files.get('manifest.json').toString());
assert.ok(files.has(unicodeSVG.filename));assert.equal(manifest.sheets[0].file,unicodeSVG.filename);
assert.equal(files.get(unicodeSVG.filename).toString(),unicodeSVG.data);
if(out)for(const item of [arabic,unicodeSVG,unicodeLB])await writeFile(out+'/'+item.filename,item.data);
console.log('PASS actual application Arabic labels, boundary emoji filenames and ZIP entry bytes');
assert.deepEqual(errors,[]);dom.window.close();process.exit(0);

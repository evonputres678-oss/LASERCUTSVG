// Run: node test/project-bundle.mjs
// A delayed in-process worker exercises the same app entry point, real geometry builders and export handler.
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { crc32 } from 'node:zlib';
import { storeZip, projectBundle } from '../public/core/project-bundle.js';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from '../public/core/pipeline.js';
import { finishProject } from '../public/core/projects.js';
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
// Capture the native browser Blob/object-URL download path without Claude.
const downloads = [], objects = new Map();
let nextUrl = 0;
w.URL.createObjectURL = blob => { const id='blob:fixture-'+nextUrl++; objects.set(id,blob); return id; };
w.URL.revokeObjectURL = url => objects.delete(url);
w.HTMLAnchorElement.prototype.click = function() { downloads.push({filename:this.download,data:objects.get(this.href)}); };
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
const $ = s => w.document.querySelector(s), $$ = s => [...w.document.querySelectorAll(s)];
const sleep = ms => new Promise(r => setTimeout(r,ms));
async function until(fn, label, ms=15000) {
  const end = Date.now()+ms;
  while (Date.now()<end) { if(fn()) return; await sleep(30); }
  assert.fail('Timed out: '+label);
}
const ready = () => $('#preview').getAttribute('aria-busy') === 'false' && !$('#download').disabled && pending === 0;
const settle = async () => { await until(ready,'preview ready'); await sleep(1000); await until(ready,'full quality ready'); };

function bytes(blob) {
  return new Promise((resolve,reject)=>{
    const r=new w.FileReader(); r.onload=()=>resolve(Buffer.from(r.result)); r.onerror=()=>reject(r.error); r.readAsArrayBuffer(blob);
  });
}
// Independent reader: traverse the central directory, verify local headers and
// check every payload CRC with Node's zlib rather than the writer implementation.
function readZip(buf) {
  const end=buf.length-22;
  assert.equal(buf.readUInt32LE(end),0x06054b50);
  const count=buf.readUInt16LE(end+10), start=buf.readUInt32LE(end+16), size=buf.readUInt32LE(end+12);
  assert.equal(start+size,end);
  assert.equal(buf.readUInt16LE(end+8),count);
  let pos=start; const files=new Map();
  for(let i=0;i<count;i++) {
    assert.equal(buf.readUInt32LE(pos),0x02014b50);
    assert.equal(buf.readUInt16LE(pos+8),0x0800);
    assert.equal(buf.readUInt16LE(pos+10),0);
    const crc=buf.readUInt32LE(pos+16), n=buf.readUInt32LE(pos+24), nameN=buf.readUInt16LE(pos+28), offset=buf.readUInt32LE(pos+42);
    assert.equal(n,buf.readUInt32LE(pos+20));
    const name=buf.toString('utf8',pos+46,pos+46+nameN);
    assert.equal(buf.readUInt32LE(offset),0x04034b50);
    assert.equal(buf.readUInt16LE(offset+6),0x0800);
    assert.equal(buf.readUInt16LE(offset+8),0);
    assert.equal(buf.readUInt32LE(offset+14),crc);
    assert.equal(buf.readUInt32LE(offset+22),n);
    assert.equal(buf.readUInt16LE(offset+26),nameN);
    assert.equal(buf.toString('utf8',offset+30,offset+30+nameN),name);
    const data=buf.subarray(offset+30+nameN,offset+30+nameN+n);
    assert.equal(buf.readUInt32LE(offset+18),data.length);
    assert.equal(crc32(data),crc);
    assert.ok(!files.has(name)); files.set(name,data);
    pos+=46+nameN+buf.readUInt16LE(pos+30)+buf.readUInt16LE(pos+32);
  }
  assert.equal(pos,end);
  return files;
}
// UTF-8 filenames, path traversal and duplicate-entry protection, embedded
// image data (not an external reference), deterministic output.
const fixture={base:'فن',title:'فن',kind:'project',sheets:[{name:'s1',svg:'<svg width="10mm" height="12mm"><image href="data:image/png;base64,AA=="/></svg>',preview:{Wmm:10,Hmm:12,imageSvg:'yes'}}],instructions:'تجميع'};
const a=await bytes(projectBundle(fixture)), b=await bytes(projectBundle(fixture));
assert.deepEqual(a,b);
const fa=readZip(a);
assert.equal(fa.get('فن.svg').toString(),fixture.sheets[0].svg);
assert.equal(fa.get('فن_instructions.txt').toString(),'تجميع');
assert.throws(()=>storeZip([{name:'../bad',data:'x'}]),/Invalid ZIP entry name/);
assert.throws(()=>storeZip([{name:'A.svg',data:'x'},{name:'a.svg',data:'z'}]),/Duplicate ZIP entry name/);
assert.throws(()=>projectBundle({...fixture,sheets:[{...fixture.sheets[0],svg:'<svg>__PHOTO__</svg>'}]}),/Invalid sheet export/);
console.log('PASS standard ZIP headers, CRC, UTF-8, duplicate and traversal protection');

async function capture(selector, ext){
  const before=downloads.length;
  $(selector).click();
  await until(()=>downloads.slice(before).some(x=>x.filename.endsWith(ext)),'download '+ext,20000);
  const got=downloads.slice(before).find(x=>x.filename.endsWith(ext));
  return {...got,bytes:await bytes(got.data)};
}
function openGallery(id){
  const b=$('#showcase [data-scid="'+id+'"]'); assert.ok(b,'gallery '+id);b.click();
}
await settle();
await until(()=>$('#shQ'),'gallery search');
$('#shQ').value='Café menu QR sign'; $('#shQ').dispatchEvent(new w.Event('input',{bubbles:true}));
await until(()=>$('#showcase [data-scid="nx2-qr-cafe"]'),'QR sign gallery');
openGallery('nx2-qr-cafe');await settle();
assert.equal($('#downloadBundle').hidden,false);
assert.equal($('#downloadBundle').disabled,false);
const one=await capture('#downloadBundle','.zip'), map1=readZip(one.bytes);
assert.equal(one.data.type,'application/zip');
const meta1=JSON.parse(map1.get('manifest.json').toString());
assert.equal(meta1.sheets.length,1);
assert.equal(meta1.containsMachineSettings,false);
assert.equal(meta1.layout,'separate-sheets');
assert.equal(meta1.units,'mm');
const single=await capture('#download','.svg');
assert.equal(meta1.sheets[0].file,single.filename);
assert.deepEqual(map1.get(single.filename),single.bytes);
assert.equal(meta1.sheets[0].operations.engrave,true);
assert.equal(meta1.sheets[0].operations.cut,true);
assert.ok(map1.get('cut-notes.txt').toString().includes('no machine power'));
assert.equal([...map1.keys()].some(k=>k.endsWith('.gcode')),false);
const instructions1=await capture('#stepsDl','.txt');
assert.deepEqual(map1.get(instructions1.filename),instructions1.bytes);
console.log('PASS single-sheet bundle is identical to normal SVG and assembly download');

$('#shQ').value='Farmhouse crate'; $('#shQ').dispatchEvent(new w.Event('input',{bubbles:true}));
await until(()=>$('#showcase [data-scid="bx-crate"]'),'crate gallery');
hold=true;openGallery('bx-crate');
assert.equal($('#preview').getAttribute('aria-busy'),'true');
assert.equal($('#downloadBundle').disabled,true);
const old=downloads.length;$('#downloadBundle').click();await sleep(50);assert.equal(downloads.length,old);
await until(()=>!!releaseHeld,'delayed build');releaseHeld();
await settle();
const multi=await capture('#downloadBundle','.zip'), map2=readZip(multi.bytes);
const meta2=JSON.parse(map2.get('manifest.json').toString());
assert.ok(meta2.sheets.length>1,'crate is multi-sheet');
assert.equal(meta2.sheets.length,$$('#sheetSeg button[data-i]').length);
assert.equal(meta2.units,'mm');
assert.ok(meta2.sheets.every(x=>x.widthMM===400&&x.heightMM===400));
for (let i=0;i<meta2.sheets.length;i++){
  $('#sheetSeg button[data-i="'+i+'"]').click();
  const dl=await capture('#download','.svg');
  assert.equal(meta2.sheets[i].file,dl.filename);
  assert.deepEqual(map2.get(dl.filename),dl.bytes);
  const doc=new DOMParser().parseFromString(dl.bytes.toString(),'application/xml');
  assert.equal(doc.querySelector('parsererror'),null);
  assert.equal(doc.documentElement.getAttribute('width'),'400mm');
  assert.equal(doc.documentElement.getAttribute('height'),'400mm');
}
const instructions2=await capture('#stepsDl','.txt');
assert.deepEqual(map2.get(instructions2.filename),instructions2.bytes);
assert.equal([...map2.keys()].filter(k=>k.endsWith('.svg')).length,meta2.sheets.length);
assert.equal([...map2.keys()].some(k=>/\.(?:gcode|lbrn2|dxf)$/i.test(k)),false);
// Bundle always contains all sheets even if only one is selected.
const again=await capture('#downloadBundle','.zip');
assert.deepEqual(again.bytes,multi.bytes);
console.log('PASS stale preview guard, multi-sheet selection and byte-for-byte exports');
$('#editParts').click();
await until(()=>!$('#peBar').hidden,'parts edit open');
assert.equal($('#downloadBundle').disabled,true);
$('#peDone').click();
await until(()=>!$('#downloadBundle').disabled,'bundle enabled after edits committed');
$('[data-lang="ar"]').click();
await until(()=>w.document.documentElement.lang==='ar','Arabic language');
assert.equal($('#downloadBundle').textContent,'تنزيل ZIP');
$('[data-lang="en"]').click();
await until(()=>w.document.documentElement.lang==='en','English language');
assert.equal($('#downloadBundle').textContent,'Download ZIP');
console.log('PASS part editor blocks stale ZIP and translated download control');
if(process.env.ZIP_TEST_OUT) await writeFile(process.env.ZIP_TEST_OUT,multi.bytes);
assert.deepEqual(errors,[]);
dom.window.close();
process.exit(0);

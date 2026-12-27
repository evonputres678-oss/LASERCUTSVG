// Local synthetic fixtures only. No request is made for SVG references.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { deflateSync } from 'node:zlib';
import { File as NativeFile, Blob as NativeBlob } from 'node:buffer';
import { importDXF, importPDFVector, importAny } from '../public/core/importers.js';
import { importSVG, pathToRings } from '../public/core/svgimport.js';
import { parseSafeSVG } from '../public/core/safe-svg.js';
import { inspectPictureFile } from '../public/core/image-import.js';
import { build } from '../public/core/pipeline.js';
import { finishProject } from '../public/core/projects.js';
const { JSDOM } = await import(process.env.JSDOM || 'jsdom');
const pub = fileURLToPath(new URL('../public/', import.meta.url));
const html = await readFile(pub + 'index.html', 'utf8');
const dom = new JSDOM(html, { url:'http://localhost/', pretendToBeVisual:true });
const w = dom.window;
globalThis.DOMParser = w.DOMParser;

// Common self-contained SVG: namespace, legacy external DTD (stripped without
// loading), local gradient reference, ordinary nested groups and path commands.
const svg = body=>'<svg xmlns="http://www.w3.org/2000/svg" width="100" height="80">'+body+'</svg>';
const classic = '<?xml version="1.0"?><!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://example.invalid/never-fetch.dtd">' + svg('<defs><linearGradient id="g"><stop offset="0" stop-color="#fff"/></linearGradient></defs><style>.a { fill: url(#g); }</style><g transform="translate(2 3)"><rect class="a" width="25" height="15"/><path fill="none" stroke="#000" d="M0 0L10 0 10 10Q5 15 0 10Z"/></g>');
const requests = [];
const originalFetch = globalThis.fetch;
globalThis.fetch = async u=>{requests.push(String(u));throw new Error('No reference fetching permitted');};
const ok=importSVG(classic);
assert.ok(ok.d.length>0);
assert.doesNotMatch(ok.source,/DOCTYPE/);
assert.doesNotMatch(ok.d.join(''),/NaN|Infinity/);
assert.equal(requests.length,0);
const bare = parseSafeSVG('<!-- comment containing <svg> -->\n<svg><rect width="10" height="10"/></svg>');
assert.equal(new w.DOMParser().parseFromString(bare.source,'image/svg+xml').documentElement.namespaceURI,'http://www.w3.org/2000/svg');
assert.equal(importSVG('<svg><rect width="10" height="10"/></svg>').d.length,1);
assert.equal(new w.DOMParser().parseFromString(parseSafeSVG('<svg xmlns=""><rect width="10" height="10"/></svg>').source,'image/svg+xml').documentElement.namespaceURI,'http://www.w3.org/2000/svg');
assert.equal(importSVG(svg('<rect width="10" height="10"/><foreign:rect xmlns:foreign="urn:test" width="1000" height="1000"/>')).d.join(''),importSVG(svg('<rect width="10" height="10"/>')).d.join(''));
assert.throws(()=>importSVG('<svg xmlns="urn:not-svg"><rect width="10" height="10"/></svg>'),/does not look like an SVG/);
assert.throws(()=>importSVG(svg('<foreign:rect xmlns:foreign="urn:test" width="10" height="10"/>')),/No shapes/);
for(const content of [
 '<path fill="none" stroke="red" d="M0 0L10 0L10 10L5"/>',
 '<path fill="none" stroke="red" d="M0 0L10 0X10 10Z"/>',
 '<path stroke="red" stroke-width="1e309" fill="none" d="M0 0L10 10"/>',
 '<rect transform="translate(1e309 0)" width="10" height="10"/><rect x="10" y="10" width="1" height="1"/>',
 '<path fill="none" stroke="red" d="M0 0L1e309 10"/>',
]) assert.throws(()=>importSVG(svg(content)),/invalid or non-finite/);
assert.ok(pathToRings('M0 0A10 10 0 0110 10L0 10Z').length);
for(const text of [
 svg('<rect width="10" height="10"/><image href="https://example.invalid/never.png" width="10" height="10"/>'),
 svg('<use href="other.svg#local"/>'),
 svg('<rect width="10" height="10" style="fill:url(https://example.invalid/a.svg)"/>'),
 svg('<style>@import "https://example.invalid/a.css";</style><rect width="10" height="10"/>'),
 '<?xml-stylesheet href="https://example.invalid/a.css"?>'+svg('<rect width="10" height="10"/>'),
 '<!DOCTYPE svg [<!ENTITY a "never expand">]>'+svg('<title>&a;</title><rect width="10" height="10"/>'),
 svg('<g xml:base="https://example.invalid/"><use href="#x"/></g>'),
]) assert.throws(()=>parseSafeSVG(text),/outside content/);
for(const text of [
 svg('<script>void 0</script><rect width="10" height="10"/>'),
 svg('<rect onload="void 0" width="10" height="10"/>'),
 svg('<foreignObject width="10" height="10"><div xmlns="http://www.w3.org/1999/xhtml">test</div></foreignObject>'),
 svg('<use href="#x"><animate attributeName="href" values="a;b"/></use>'),
]) assert.throws(()=>parseSafeSVG(text),/interactive content/);
assert.doesNotThrow(()=>parseSafeSVG(svg('<image href="data:image/png;base64,AA==" width="10" height="10"/>')));
assert.doesNotThrow(()=>parseSafeSVG(svg('<defs><rect id="r" width="10" height="10"/></defs><use href="#r"/>')));
assert.equal(requests.length,0);

const dxf=ents=>[0,'SECTION',2,'ENTITIES',...ents,0,'ENDSEC',0,'EOF'].join('\r\n');
const emptyLine = [0,'LWPOLYLINE',90,0,70,0,0,'LINE',10,0,20,0,11,10,21,10];
assert.equal(importDXF(dxf(emptyLine)).w,10);
assert.throws(()=>importDXF(dxf([0,'LINE',10,0,20,0,11,'junk',21,10])),/invalid or non-finite/);
assert.throws(()=>importDXF(dxf([0,'ARC',10,0,20,0,40,1,50,'Infinity',51,0])),/invalid or non-finite/);
// These angle cases froze the previous importer; constant-time wrap now
// produces bounded, finite geometry without trying to loop by full turns.
for(const e of [
 [0,'ARC',10,0,20,0,40,1,50,'1e100',51,0],
 [0,'ELLIPSE',10,0,20,0,11,5,21,0,40,0.5,41,'1e100',42,0],
 [0,'ELLIPSE',10,0,20,0,11,5,21,0,40,0.5,41,0,42,'1e100'],
]) {
 const r=importDXF(dxf(e));
 assert.ok(r.ds.join('').length<20000);
 assert.doesNotMatch(r.svgText,/NaN|Infinity/);
}
const pdf=(content, compress=false)=>{
 const data=compress?deflateSync(content):Buffer.from(content);
 return Buffer.concat([Buffer.from('%PDF-1.4\n1 0 obj << /Type /Page /MediaBox [0 0 100 100] /Contents 2 0 R >> endobj\n2 0 obj << /Length '+data.length+(compress?' /Filter /FlateDecode':'')+' >>\nstream\n'),data,Buffer.from('\nendstream\nendobj')]);
};
assert.equal((await importPDFVector(pdf('0 0 10 10 re S'))).closedCount,1);
await assert.rejects(importPDFVector(pdf('0 0 m 10 10 l 20 l S')),/invalid or non-finite/);
await assert.rejects(importPDFVector(Buffer.from('%PDF-1.4\n1 0 obj << /Type /Page /MediaBox [0 0 100')),/Truncated PDF/);
await assert.rejects(importPDFVector(pdf(Buffer.alloc(33*1024*1024,32),true)),/too complex/);
await assert.rejects(importAny('huge.dxf',new Uint8Array(21*1024*1024)),/over 20 MB/);

// Header preflight rejects an oversized PNG before decoding it.
const pngHeader=Buffer.alloc(24);Buffer.from([137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82]).copy(pngHeader);pngHeader.writeUInt32BE(100000,16);pngHeader.writeUInt32BE(100000,20);
await assert.rejects(inspectPictureFile(new NativeFile([pngHeader],'huge.png',{type:'image/png'})),/too large/);
assert.deepEqual(await inspectPictureFile(new NativeFile([svg('<rect width="2" height="2"/>')],'mislabeled.png',{type:'image/png'})),{svg:true});
await assert.rejects(inspectPictureFile({name:'oversized.jpg',type:'image/jpeg',size:33*1024*1024,slice:()=>assert.fail('must not read oversized file')}),/over 32 MB/);
console.log('PASS safe SVG XML, finite geometry, DXF angle bounds, PDF decompression budget and image preflight');

// Actual app entry point with deterministic worker and native local File
// objects. The image decoder is stubbed solely to control error/race outcomes;
// source upload/validation, storage, feedback and URL cleanup are real app code.
for (const k of ['window','document','localStorage','sessionStorage','Node','HTMLElement','Image','Blob','URL','navigator','getComputedStyle','DOMParser','XMLSerializer','File','Event','CustomEvent']) {
 try { globalThis[k] = k==='window'?w:w[k]; } catch {}
}
globalThis.File=NativeFile; globalThis.Blob=NativeBlob;
w.HTMLElement.prototype.scrollIntoView=()=>{};
globalThis.requestAnimationFrame=f=>setTimeout(f,0);
const objects=new Map(), released=[], decodes=[];
let seq=0;
w.URL.createObjectURL=file=>{const u='blob:fixture-'+(++seq);objects.set(u,file);return u;};
w.URL.revokeObjectURL=url=>{released.push(url);objects.delete(url);};
class FixtureImage {
 set src(url){
  this._src=url; const file=objects.get(url), name=file?.name||'generated';
  decodes.push(name);
  setTimeout(()=>{
   if(name.includes('broken')||name.includes('popup-error')) this.onerror?.();
   else {this.naturalWidth=name.includes('oversized-decode')?90000:100;this.naturalHeight=100;this.width=this.naturalWidth;this.height=this.naturalHeight;this.onload?.();}
  }, name.includes('slow')?250:15);
 }
 get src(){return this._src;}
}
globalThis.Image=FixtureImage;
w.Image=FixtureImage;
globalThis.fetch=async (u,o)=>{
 const s=String(u);requests.push(s);
 if(s.includes('/api/health')) return new Response('{"ok":true,"ai":false,"google":null}');
 if(s.startsWith('file:')) return new Response(await readFile(fileURLToPath(s)));
 const m=s.match(/(?:^|\/)(i18n\/\w+\.json|gallery\/meta\.json|free\/(?:meta|pack)\.json)$/);
 if(m) return new Response(await readFile(pub+m[1]));
 return originalFetch(u,o);
};
w.fetch=globalThis.fetch;
let pending=0;
globalThis.Worker=class {
 postMessage({id,input,opts}){pending++;setTimeout(()=>{try{const res=input.kind==='project'?finishProject(input,opts):build(input,opts);this.onmessage({data:{id,res}});}catch(e){this.onmessage({data:{id,error:String(e)}});}finally{pending--;}},20);}
 terminate(){}
};
const errors=[];
w.addEventListener('error',e=>errors.push(e.message));
process.on('unhandledRejection',e=>errors.push(String(e)));
w.localStorage.setItem('laser-dashboard-mode','workshop');
await import(pathToFileURL(pub+'app.js').href);
const $=s=>w.document.querySelector(s);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,label,ms=15000){const end=Date.now()+ms;while(Date.now()<end){if(fn())return;await sleep(25);}assert.fail('Timed out: '+label+'; toast: '+$('#toast')?.textContent);}
const ready=()=>$('#preview').getAttribute('aria-busy')==='false'&&!$('#download').disabled&&pending===0;
await until(ready,'app preview ready');
const setFiles=(sel,files)=>{const el=$(sel);Object.defineProperty(el,'files',{configurable:true,value:files});el.dispatchEvent(new w.Event('change',{bubbles:true}));};
const library=()=>JSON.parse(w.sessionStorage.getItem('laser-svg-maker-svgs')||'[]');
const toast=()=>$('#toast')?.textContent||'';
const makeSVG=(body,name='shape.svg')=>new NativeFile([svg(body)],name,{type:'image/svg+xml'});
setFiles('#svgFiles',[new NativeFile([classic],'legacy.svg',{type:'image/svg+xml'})]);
await until(()=>library().some(x=>x.name==='legacy'),'library import');
assert.doesNotMatch(library()[0].raw,/DOCTYPE/);
const count=library().length;
setFiles('#svgFiles',[makeSVG('<rect width="10" height="10"/><image href="https://example.invalid/never.png"/>','linked.svg')]);
await until(()=>toast().includes('outside content'),'external reference blocked in library');
assert.equal(library().length,count);
setFiles('#svgFiles',[makeSVG('<path fill="none" stroke="red" d="M0 0L10 0L5"/>','invalid.svg')]);
await until(()=>toast().includes('invalid or non-finite'),'malformed SVG blocked in library');
assert.equal(library().length,count);

// Picture input accepts self-contained SVG and preserves the prior good image
// on native decoder failure, oversized input, invalid XML, or stale decode.
setFiles('#file',[makeSVG('<rect width="10" height="10"/>','valid.svg')]);
await until(()=>$('#dropText').textContent==='valid.svg','picture import');
await until(()=>library().some(x=>x.name==='valid'),'also retained valid vector');
const oldThumb=$('#thumb').src;
setFiles('#file',[new NativeFile(['binary fixture'],'broken.png',{type:'image/png'})]);
await until(()=>toast().includes('could not be opened'),'image decode failure feedback');
assert.equal($('#thumb').src,oldThumb);
assert.equal($('#dropText').textContent,'valid.svg');
assert.ok(released.some(u=>!objects.has(u)),'failed URL released');
const before=decodes.length;
setFiles('#file',[new NativeFile([svg('<image href="https://example.invalid/never.png"/>')],'linked.png',{type:'image/png'})]);
await until(()=>toast().includes('outside content'),'mislabeled SVG rejected before native decode');
assert.equal(decodes.length,before);
assert.equal($('#thumb').src,oldThumb);
setFiles('#file',[new NativeFile([pngHeader],'oversized.png',{type:'image/png'})]);
await until(()=>toast().includes('too large'),'PNG rejected before decode');
assert.equal(decodes.length,before);
setFiles('#file',[new NativeFile(['<svg xmlns="http://www.w3.org/2000/svg" width="1000000" height="1000000"><rect width="2" height="2"/></svg>'],'oversized.svg',{type:'image/svg+xml'})]);
await sleep(100);
assert.equal(decodes.length,before,'oversized SVG rejected before decode');
setFiles('#file',[new NativeFile(['pic'],'oversized-decode.jpg',{type:'image/jpeg'})]);
await until(()=>decodes.includes('oversized-decode.jpg'),'decoded dimensions inspected');
await until(()=>toast().includes('too large'),'oversized decoded image rejected');
assert.equal($('#thumb').src,oldThumb);
setFiles('#file',[new NativeFile(['pic'],'slow.jpg',{type:'image/jpeg'})]);
await until(()=>decodes.includes('slow.jpg'),'slow image starts');
setFiles('#file',[new NativeFile(['pic'],'new.jpg',{type:'image/jpeg'})]);
await until(()=>$('#dropText').textContent==='new.jpg','newer image accepted');
await sleep(400);
assert.equal($('#dropText').textContent,'new.jpg');
assert.equal(objects.has(oldThumb),false,'previous thumbnail URL released');
// Merge input shares preflight/validation; malformed file leaves prior state.
setFiles('#mergeFile',[makeSVG('<rect width="10" height="10"/>','merge.svg')]);
await until(()=>$('#mergeName').textContent==='merge','valid merge vector');
const mergeThumb=$('#mergeThumb').src;
setFiles('#mergeFile',[new NativeFile(['binary'],'popup-error.jpg',{type:'image/jpeg'})]);
await until(()=>toast().includes('could not be opened'),'merge decode error feedback');
assert.equal($('#mergeThumb').src,mergeThumb);
assert.deepEqual(errors,[]);
assert.equal(requests.some(x=>x.includes('example.invalid')),false);
dom.window.close();
console.log('PASS app library and picture imports, malformed/linked content blocked before decode, previous image retained, URL cleanup, upload races, project merge errors');
process.exit(0);

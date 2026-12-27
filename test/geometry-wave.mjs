import assert from 'node:assert/strict';
import fs from 'node:fs';
import {initText,bboxOf} from '../public/core/text.js';
import {physicalFit} from '../public/core/craft-display.js';
import {workshopParts} from '../public/core/workshop.js';
import {GEOMETRY_ITEMS} from '../public/core/gallery-geometry.js';
import {finishProject} from '../public/core/projects.js';
import {finishedLook} from '../public/core/finished.js';
import {sheetJob,toLightBurn,MACHINES} from '../public/core/machine.js';
import {toDXF} from '../public/core/laserjob.js';
import {pathToRings} from '../public/core/svgimport.js';
const here=new URL('.',import.meta.url).pathname;
const T=await initText('../vendor/harfbuzz/index.mjs',here+'../public/fonts/',async p=>{const b=fs.readFileSync(p);return b.buffer.slice(b.byteOffset,b.byteOffset+b.length)});
const ctx={text:async(txt,key)=>{const F=await T.font(key);return T.shape(F,txt,50)}};
const near=(x,y,eps=0.025)=>assert.ok(Math.abs(x-y)<=eps,`${x} != ${y}`);
function inside(point,ring){
 let inPoly=false;
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
 const [x,y]=ring[i],[u,v]=ring[j];
 if((y>point[1])!==(v>point[1]) && point[0]<(u-x)*(point[1]-y)/(v-y)+x)inPoly=!inPoly;
 }return inPoly;
}
function geometry(raw){
 for(const p of raw.parts){
   assert.ok(p.cut.length&&p.w>0&&p.h>0);
   const rings=p.cut.map(d=>{
     assert.ok(!/NaN|Infinity/.test(d));
     const [r]=pathToRings(d,0.03);
     assert.ok(r.closed&&r.pts.length>3,p.name+' contour closed');
     return r.pts;
   });
   for(const [i,r] of rings.entries()){
      const bb=bboxOf([p.cut[i]]);
      assert.ok(bb.x0>=-.03&&bb.y0>=-.03&&bb.x1<=p.w+.03&&bb.y1<=p.h+.03,p.name+' bounds');
      if(i)assert.ok(r.every(q=>inside(q,rings[0])),p.name+' hole strictly internal');
   }
   for(let i=1;i<rings.length;i++)for(let j=i+1;j<rings.length;j++){
      const a=bboxOf([p.cut[i]]),b=bboxOf([p.cut[j]]);
      assert.ok(Math.min(a.x1,b.x1)-Math.max(a.x0,b.x0)<=2||Math.min(a.y1,b.y1)-Math.max(a.y0,b.y0)<=2,p.name+' holes separated');
   }
 }
}
let variants=0;
const notext={};
for(const t of [1,3,5,10])for(const kerf of [0,0.1,0.35,0.5]){
 const f=physicalFit(t,kerf,18,.2);
 near(f.across+kerf-t,.2);near(f.along+kerf-(18-kerf),.2);
 for(const shape of ['pegdesk','pegwall','raildesk','railwall'])for(const size of [1,220,999]){
    const kind=shape.startsWith('peg')?'pegdisplay':'labelrail';
    const r=await workshopParts({kind,shape,size,t,kerf,count:99,list:'',font:'cinzel'},notext);
    geometry(r); variants++;
    const p=r.parts[0];
    if(kind==='pegdisplay'){
      const peg=r.parts.find(p=>p.name==='peg-1');
      const slot=p.cut[shape==='pegwall'?3:1],b=bboxOf([slot]);
      near(b.w+kerf-t,.12);
      const pegShoulder=Math.max(3.4,t*.55);
      near(b.h+kerf-(peg.h-2*pegShoulder-kerf),.12);
    }else{
      const card=r.parts.find(p=>p.name==='rail-card-1');
      const spacer=r.parts.find(p=>p.name==='rail-spacer-1');
      const points=pathToRings(spacer.cut[0],.03)[0].pts;
      near(points[3][0]-points[2][0]+kerf-(card.w-kerf),.6);
    }
 }
}
const zero=await workshopParts({kind:'pegdisplay',shape:'pegdesk',size:180,t:3,count:0},notext);
assert.equal(zero.parts.length,2);
const out=process.env.GEOMETRY_OUT;
if(out)fs.mkdirSync(out,{recursive:true});
let exported=0;
for(const {id,set} of GEOMETRY_ITEMS){
 const o={kind:set.wkKind,shape:set.wkShape,size:set.wkSize,count:set.wkCount,line1:set.wkLine1,line2:set.wkLine2,list:set.wkList,font:set.wkFont,font2:set.wkFont2,t:3,kerf:.1};
 const raw=await workshopParts(o,ctx); geometry(raw);
 const res=finishProject(raw,{bed:{w:400,h:400}});
 assert.equal(res.sheets.flatMap(s=>s.parts).length,res.pieces.length,id);
 assert.equal(res.warnings.length,0,id+' '+res.warnings.join(';'));
 assert.ok(res.pieces.some(p=>p.eng.length),id+' engraving');
 const look=finishedLook(res,{t:3});assert.ok(look?.svg&&!/NaN|Infinity/.test(look.svg),id+' assembly');
 if(out){fs.writeFileSync(out+'/'+id+'.svg',look.svg);fs.writeFileSync(out+'/'+id+'.json',JSON.stringify({parts:res.stats.parts,sheets:res.sheets.length,size:res.stats.sizeText}));}
 for(const s of res.sheets){
 const j=sheetJob(res,s);
 assert.ok(j.cut.length&&j.cut.every(c=>c.closed));
 assert.match(s.svg,/id="cut"/); if(j.eng.length)assert.match(s.svg,/id="engrave"/);
 const dxf=toDXF(j);assert.match(dxf,/CUT/i);if(j.eng.length)assert.match(dxf,/ENGRAVE/i);
 const lb=toLightBurn(j,MACHINES.x20pro);assert.match(lb,/CutIndex="2"/);if(j.eng.length)assert.match(lb,/CutIndex="0"/);
 exported++;
 }
}
console.log(`Passed ${variants} geometry configurations, ${GEOMETRY_ITEMS.length} showcase presets, ${exported} complete SVG/DXF/LightBurn sheets.`);

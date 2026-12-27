import assert from 'node:assert/strict';
import fs from 'node:fs';
import {initText,bboxOf} from '../public/core/text.js';
import {loomMetrics} from '../public/core/hand-loom.js';
import {workshopParts} from '../public/core/workshop.js';
import {LOOM_ITEMS} from '../public/core/gallery-loom.js';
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
function intersects(a,b,c,d){
 const x=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
 return x(a,b,c)*x(a,b,d)<-1e-7&&x(c,d,a)*x(c,d,b)<-1e-7;
}
for(const t of [1,3,5,10])for(const kerf of [0,.1,.35,.5]){
 for(const shape of ['loomsquare','loomportrait','loomchunky'])for(const size of [1,180,999])for(const qty of [1,16,99]){
    const W=Math.max(120,Math.min(280,size)),requested=Math.max(4,Math.min(32,qty)),m=loomMetrics(W,requested,shape,t,kerf);
    const r=await workshopParts({kind:'handloom',shape,size,t,kerf,count:qty,line1:'Weaving',line2:'Made by hand'}, {});
    geometry(r);variants++;
    assert.equal(r.parts.length,3);
    const [frame,shuttle,comb]=r.parts;
    assert.equal(frame.cut.length,2);assert.equal(shuttle.cut.length,1);assert.equal(comb.cut.length,1);
    near(frame.w,m.W);near(frame.h,m.H);near(m.gap+kerf,m.finishedGap);
    assert.ok(m.pitch-m.gap>=Math.max(4,.8*t+2)-.025,'minimum actual teeth bridge');
    assert.ok(m.rail-m.depth>=15,'continuous top/bottom web');
    assert.ok(comb.w+3<=m.W-2*m.side,'comb fits inner aperture');
    assert.ok(shuttle.w<m.W-2*m.side&&shuttle.h<m.H-2*m.rail,'shuttle fits inner aperture');
    const fr=pathToRings(frame.cut[0],.03)[0].pts,cr=pathToRings(comb.cut[0],.03)[0].pts;
    for(const [i,x]of m.centres.entries()){
      assert.ok(!inside([x,m.depth-1],fr)&&!inside([x,m.H-m.depth+1],fr),'paired rounded open notches');
      assert.ok(inside([x,m.depth+1],fr)&&inside([x,m.H-m.depth-1],fr),'solid rail below each notch');
      assert.ok(!inside([m.combCentres[i],2],cr),'matching comb notch open');
    }
    for(const p of [frame,shuttle,comb]){
      const rr=pathToRings(p.cut[0],.03)[0].pts;
      for(let i=0;i<rr.length-1;i++)for(let j=i+2;j<rr.length-1;j++)assert.ok(!intersects(rr[i],rr[i+1],rr[j],rr[j+1]),p.name+' no self intersection');
    }
 }
}
const plain=await workshopParts({kind:'handloom',size:160,count:10,line1:'',line2:''},{});
assert.equal(plain.parts.length,3);assert.ok(plain.parts.every(p=>!p.eng.length));
const out=process.env.LOOM_OUT;
if(out)fs.mkdirSync(out,{recursive:true});
let exported=0;
for(const {id,set} of LOOM_ITEMS){
 const o={kind:set.wkKind,shape:set.wkShape,size:set.wkSize,count:set.wkCount,line1:set.wkLine1,line2:set.wkLine2,list:set.wkList,font:set.wkFont,font2:set.wkFont2,t:3,kerf:.1};
 const raw=await workshopParts(o,ctx); geometry(raw);
 // Engraving must reside in material, never in open channels or tag tie holes.
 for(const p of raw.parts) {
  const rings=p.cut.map(d=>pathToRings(d,.03)[0].pts);
  for(const d of p.eng)for(const r of pathToRings(d,.03)){
    assert.ok(r.pts.every(q=>inside(q,rings[0])&&!rings.slice(1).some(h=>inside(q,h))),p.name+' engraving clear from cuts');
  }
 }
 const res=finishProject(raw,{bed:{w:400,h:400}});
 assert.equal(res.sheets.flatMap(s=>s.parts).length,res.pieces.length,id);
 assert.equal(res.warnings.length,0,id+' '+res.warnings.join(';'));
 assert.ok(res.pieces.some(p=>p.eng.length),id+' engraving');
 const look=finishedLook(res,{t:3});assert.ok(look?.svg&&!/NaN|Infinity/.test(look.svg),id+' assembly');
 if(out){fs.writeFileSync(out+'/'+id+'.svg',look.svg); for(const [i,s]of res.sheets.entries())fs.writeFileSync(out+'/'+id+'-sheet'+(i+1)+'.svg',s.svg);fs.writeFileSync(out+'/'+id+'.json',JSON.stringify({parts:res.stats.parts,sheets:res.sheets.length,size:res.stats.sizeText}));}
 for(const s of res.sheets){
 const j=sheetJob(res,s);
 assert.ok(j.cut.length&&j.cut.every(c=>c.closed));
 assert.match(s.svg,/id="cut"/); if(j.eng.length)assert.match(s.svg,/id="engrave"/);
 const dxf=toDXF(j);assert.match(dxf,/CUT/i);if(j.eng.length)assert.match(dxf,/ENGRAVE/i);
 const lb=toLightBurn(j,MACHINES.x20pro);assert.match(lb,/CutIndex="2"/);if(j.eng.length)assert.match(lb,/CutIndex="0"/);
 exported++;
 }
}
console.log(`Passed ${variants} geometry configurations, ${LOOM_ITEMS.length} showcase presets, ${exported} complete SVG/DXF/LightBurn sheets.`);

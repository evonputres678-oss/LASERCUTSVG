import assert from 'node:assert/strict';
import fs from 'node:fs';
import {initText,bboxOf} from '../public/core/text.js';
import {riserMetrics} from '../public/core/tier-display.js';
import {workshopParts} from '../public/core/workshop.js';
import {RISER_ITEMS} from '../public/core/gallery-riser.js';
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
for(const t of [1,3,5,10])for(const kerf of [0,.1,.35,.5]){
 for(const shape of ['risercards','risergoods','risermini'])for(const size of [1,210,999])for(const count of [1,3,99]){
  const W=Math.max(140,Math.min(300,size)),levels=Math.max(2,Math.min(4,count)),m=riserMetrics(W,levels,shape,t,kerf);
  const r=await workshopParts({kind:'tierdisplay',shape,size,t,kerf,count,line1:'Market',line2:'Studio',list:'A, B\nC'}, {});
  geometry(r);variants++;
  assert.equal(r.parts.length,3+levels*2+1);
  assert.equal(r.parts.filter(p=>p.name.startsWith('riser-rail')).length,3);
  const rail=r.parts[0],R=pathToRings(rail.cut[0],.03)[0].pts;
  near(rail.w,m.totalD);near(rail.h,m.height);
  for(let i=0;i<levels;i++){
    // Every tongue exists in the continuous rail profile with supporting
    // material below. The space above the shelf ledge is unobstructed.
    const y=m.height-(i+1)*m.R;
    for(const local of m.tongueYs){
      const x=i*m.step+local;
      assert.ok(inside([x,y-t/2],R),'tongue protrudes above support ledge');
      assert.ok(inside([x,y+2],R),'tongue connected to continuous rail');
    }
    assert.ok(!inside([i*m.step+m.step/2,y-t/2],R),'unobstructed ledge');
    const shelf=r.parts.find(p=>p.name==='riser-shelf-'+(i+1));
    near(shelf.w,m.W);near(shelf.h,m.shelfD);
    assert.equal(shelf.cut.length,1+6+2+(i===levels-1?2:0));
    const all=shelf.cut.slice(1).map(d=>bboxOf([d]));
    for(let j=0;j<all.length;j++){
      const b=all[j],cx=(b.x0+b.x1)/2,cy=(b.y0+b.y1)/2;
      if(j<6){
        near(cx,m.supportXs[Math.floor(j/2)]);near(cy,m.tongueYs[j%2]);
        near(b.w+kerf-t,.24);near(b.h+kerf-(m.tabLen-kerf),.24);
      }else{
        near(cx,m.lipXs[(j-6)%2]);near(cy,j<8?m.lipY:m.headY);
        near(b.h+kerf-t,.24);near(b.w+kerf-(m.lipLen-kerf),.24);
      }
      assert.ok(b.x0>=5&&b.y0>=4&&b.x1<=shelf.w-5&&b.y1<=shelf.h-4,'slot edge margin');
      for(let k=j+1;k<all.length;k++){
        const a=all[k];assert.ok(Math.max(a.x0-b.x1,b.x0-a.x1,a.y0-b.y1,b.y0-a.y1)>=4,'minimum intact bridge among slots');
      }
    }
    const lip=r.parts.find(p=>p.name==='riser-lip-'+(i+1));
    const lr=pathToRings(lip.cut[0],.03)[0].pts;
    for(const x of m.lipXs)assert.ok(inside([x-3,m.L+t/2],lr),'lip tab located under its socket');
  }
  // Lower rails continue to the floor on their full length, except chamfers.
  assert.ok(inside([m.totalD/2,m.height-1],R));
 }
}
const plain=await workshopParts({kind:'tierdisplay',shape:'risermini',size:150,count:2,t:3,line1:'',line2:'',list:''},{});
assert.equal(plain.parts.length,7,'optional header omitted');
assert.ok(!plain.parts.some(p=>p.name==='riser-header'));
assert.ok(plain.parts.filter(p=>p.name.startsWith('riser-shelf')).every(p=>p.cut.length===9),'no extra sockets if header absent');
const out=process.env.RISER_OUT;
if(out)fs.mkdirSync(out,{recursive:true});
let exported=0;
for(const {id,set} of RISER_ITEMS){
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
console.log(`Passed ${variants} geometry configurations, ${RISER_ITEMS.length} showcase presets, ${exported} complete SVG/DXF/LightBurn sheets.`);

import assert from 'node:assert/strict';
import fs from 'node:fs';
import {initText,bboxOf} from '../public/core/text.js';
import {dividerMetrics} from '../public/core/drawer-divider.js';
import {workshopParts} from '../public/core/workshop.js';
import {DIVIDER_ITEMS} from '../public/core/gallery-divider.js';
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
 for(const shape of ['dividerequal','dividerwidefront','dividerwideleft'])for(const [size,depth,height] of [[1,999,25],[260,220,45],[999,1,90],[100,100,25]])for(const [count,rows] of [[1,99],[4,3],[99,99]]){
    const w=Math.max(100,Math.min(360,size)),d=Math.max(100,Math.min(360,depth)),h=height,cols=Math.max(2,Math.min(6,count)),rws=Math.max(2,Math.min(6,rows));
    const m=dividerMetrics(w,d,h,cols,rws,shape,t,kerf);
    const r=await workshopParts({kind:'drawerdivider',shape,size,depth,height,t,kerf,count,rows,line1:'A,B',line2:'X,Y'}, {});
    geometry(r);variants++;
    assert.equal(r.parts.length,m.x.count+m.y.count-2);
    assert.equal(r.parts.filter(p=>p.name.startsWith('divider-row')).length,m.y.count-1);
    assert.equal(r.parts.filter(p=>p.name.startsWith('divider-col')).length,m.x.count-1);
    near(m.x.cut-kerf,w-2);near(m.y.cut-kerf,d-2);near(m.H-kerf,h);
    near(m.notchW+kerf-t,.24);
    near(2*m.notchD-h,.32);
    for(const axis of [m.x,m.y]){
      assert.ok(axis.cells.every(v=>v>=17.99),'clear cell size at least 18mm');
      near(axis.cells.reduce((a,b)=>a+b,0)+(axis.count-1)*t,axis.finished,.05);
      for(const [i,c]of axis.centres.entries()){
        near(c-axis.spans[i][1],t/2);
        near(axis.spans[i+1][0]-c,t/2);
      }
    }
    if(shape==='dividerwidefront')assert.ok(m.y.cells[0]>m.y.cells[1]);
    if(shape==='dividerwideleft')assert.ok(m.x.cells[0]>m.x.cells[1]);
    for(const p of r.parts){
      const top=p.name.startsWith('divider-row'),axis=top?m.x:m.y,ring=pathToRings(p.cut[0],.03)[0].pts;
      near(p.w,axis.cut);near(p.h,m.H);
      assert.equal(p.cut.length,1,'open notch contour is one closed part');
      for(const c of axis.centres){
        const openY=top?m.notchD/2:m.H-m.notchD/2;
        const bridgeY=top?m.notchD+1:m.H-m.notchD-1;
        assert.ok(!inside([c,openY],ring),'half-lap notch open');
        assert.ok(inside([c,bridgeY],ring),'remaining web connected beneath notch');
        assert.ok(inside([c-m.notchW/2-2,openY],ring),'adjacent solid bridge');
        assert.ok(inside([c+m.notchW/2+2,openY],ring),'adjacent solid bridge');
      }
      assert.ok(m.H-m.notchD>=12,'minimum remaining web');
    }
    assert.ok(r.view.faces.every(f=>f.clip[2]>f.clip[0]));
 }
}
const plain=await workshopParts({kind:'drawerdivider',size:150,depth:150,height:35,count:2,rows:2,line1:'',line2:''},{});
assert.equal(plain.parts.length,2);
assert.ok(plain.parts.every(p=>!p.eng.length));
const out=process.env.DIVIDER_OUT;
if(out)fs.mkdirSync(out,{recursive:true});
let exported=0;
for(const {id,set} of DIVIDER_ITEMS){
 const o={kind:set.wkKind,shape:set.wkShape,size:set.wkSize,depth:set.wkDrawerDepth,height:set.wkDrawerHeight,rows:set.wkDrawerRows,count:set.wkCount,line1:set.wkLine1,line2:set.wkLine2,list:set.wkList,font:set.wkFont,font2:set.wkFont2,t:3,kerf:.1};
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
console.log(`Passed ${variants} geometry configurations, ${DIVIDER_ITEMS.length} showcase presets, ${exported} complete SVG/DXF/LightBurn sheets.`);

// Regression for scalloped ornaments/birth plaques/constellation plates.
// UI width ranges 30..250, 40..280 and 50..280 respectively. Every integer
// width in the union of those ranges, both without and with a hanging tab.
import assert from 'node:assert/strict';
import { ornamentShape } from '../public/core/templates.js';
import { circleD,parsePath,flatten } from '../public/core/geom.js';
import { finishProject } from '../public/core/projects.js';
const edges=r=>r.map((a,i)=>[a,r[(i+1)%r.length]]).filter(([a,b])=>Math.hypot(a[0]-b[0],a[1]-b[1])>1e-7);
function pointSeg(p,a,b){const x=b[0]-a[0],y=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*y)/(x*x+y*y)));return Math.hypot(p[0]-a[0]-t*x,p[1]-a[1]-t*y);}
function inside(p,r){let yes=false;for(const [a,b]of edges(r))if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<a[0]+(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1]))yes=!yes;return yes;}
function chord(r,x,y) {
 const xs=[];for(const [a,b]of edges(r))if((a[1]>y)!==(b[1]>y))xs.push(a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]));
 xs.sort((a,b)=>a-b);for(let i=0;i+1<xs.length;i+=2)if(xs[i]<x&&x<xs[i+1])return xs[i+1]-xs[i];return 0;
}
const [shard,shards]=(process.env.SHARD||'0/1').split('/').map(Number);
const dims=Array.from({length:251},(_,i)=>i+30).filter((_,i)=>i%shards===shard);
const mins={full:{rim:Infinity,neck:Infinity},fast:{rim:Infinity,neck:Infinity}};let tested=0;
for(const W of dims){
 const o=ornamentShape('scalloped',W);assert.ok(o.tabNeck);
 for(const hole of [false,true]){
  for(const fast of [false,true]){
   const c=[...o.ds],h=[];
   if(hole){c.push(o.tabNeck,circleD(...o.hole,5));h.push(circleD(...o.hole,2));}
   const job=finishProject({parts:[{name:'scalloped',label:'Scalloped',w:o.w,h:o.h,cutUnion:c,cut:h,eng:[],hang:hole?o.hole:null}]},{fast});
   const p=job.pieces[0];assert.ok(p.w>0&&p.h>0);
   assert.equal(p.cut.length,hole?2:1,`W${W} ${hole} ${fast}: intended cut path count`);
   const outer=flatten(parsePath(p.cut[0]),0.04);
   assert.equal(outer.length,1,`W${W} ${hole} ${fast}: disconnected component or unintended extra hole`);
   if(hole){
    const [inner]=flatten(parsePath(p.cut[1]),0.04);
    const [cx,cy]=p.hang;assert.ok(inside([cx,cy],outer[0]));
    let minRim=Infinity;for(const q of inner){assert.ok(inside(q,outer[0]),`W${W}: hole enclosed`);for(const [a,b]of edges(outer[0]))minRim=Math.min(minRim,pointSeg(q,a,b));}
    let minNeck=Infinity;for(let y=cy+3;y<=cy+Math.max(8,W/2*0.14+3)-0.5;y+=0.5)minNeck=Math.min(minNeck,chord(outer[0],cx,y));
    assert.ok(minRim>=2.45,`W${W} ${fast}: adequate hole rim ${minRim} mm`);
    assert.ok(minNeck>=5.25,`W${W} ${fast}: connected neck ${minNeck} mm`);
    const cur=mins[fast?'fast':'full'];cur.rim=Math.min(cur.rim,minRim);cur.neck=Math.min(cur.neck,minNeck);
   }
   tested++;
  }
 }
 if(W%20===0||W===dims.at(-1))console.log('checked width',W,'cases',tested);
}
console.log(JSON.stringify({widths:dims.length,cases:tested,minimumRimFullMM:+mins.full.rim.toFixed(3),minimumNeckFullMM:+mins.full.neck.toFixed(3),minimumRimFastMM:+mins.fast.rim.toFixed(3),minimumNeckFastMM:+mins.fast.neck.toFixed(3)}));

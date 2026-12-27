import assert from 'node:assert/strict';
import { parsePath, flatten, ringsBBox, ringArea } from '../public/core/geom.js';
import { HERITAGE_MOTIFS } from '../public/core/heritage-motifs.js';
import { MOTIFS, GROUPS } from '../public/core/motifs.js';
const dist = (a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const cross = (a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
function pointSeg(p,a,b){const x=b[0]-a[0],y=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*y)/(x*x+y*y)));return dist(p,[a[0]+t*x,a[1]+t*y]);}
function segments(a,b,c,d){
  if(cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0)return 0;
  return Math.min(pointSeg(a,c,d),pointSeg(b,c,d),pointSeg(c,a,b),pointSeg(d,a,b));
}
const edges=p=>p.map((a,i)=>[a,p[(i+1)%p.length]]);
function inside(p,r){let yes=false;for(const [a,b] of edges(r)) if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<a[0]+(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1]))yes=!yes;return yes;}
const metrics={};
for(const [id,m] of Object.entries(HERITAGE_MOTIFS)){
  assert.equal(MOTIFS[id],m);assert.equal(m.group,'heritagegeo');assert.ok(GROUPS[m.group]);
  const ps=m.d.map(d=>{
    const cmds=parsePath(d);assert.equal(cmds.at(-1)[0],'Z',id+': closed path');
    const [ring,...extra]=flatten(cmds);assert.equal(extra.length,0,id+': no nested holes');
    assert.ok(ring.length>=3);
    const r=ring[0][0]===ring.at(-1)[0]&&ring[0][1]===ring.at(-1)[1]?ring.slice(0,-1):ring;
    assert.ok(Math.abs(ringArea(r))>8,id+': positive area');
    const bbox=ringsBBox([r]);assert.ok(bbox.x0>=0&&bbox.y0>=0&&bbox.x1<=100&&bbox.y1<=100,id+': design space bounds');
    const e=edges(r);for(let i=0;i<e.length;i++)for(let j=i+2;j<e.length;j++){if(i===0&&j===e.length-1)continue;assert.ok(segments(...e[i],...e[j])>0.0001,id+': self intersection')}
    return r;
  });
  let minGap=Infinity;
  for(let i=0;i<ps.length;i++)for(let j=i+1;j<ps.length;j++){
    const a=ps[i],b=ps[j];assert.ok(!inside(a[0],b)&&!inside(b[0],a),id+': nested region');
    for(const p of edges(a))for(const q of edges(b))minGap=Math.min(minGap,segments(...p,...q));
  }
  metrics[id]={polygons:ps.length,minGap:+minGap.toFixed(3)};
  console.log(id,metrics[id]);assert.ok(minGap>=3,id+': separated stencil contours (>=3% normalized scale)');
}
console.log('Original motif closure, topology, bounds and separation passed.');

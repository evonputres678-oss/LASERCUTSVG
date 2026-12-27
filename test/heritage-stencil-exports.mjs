// Inspect actual SVG outputs of the integrated ornament cut-window presets.
// Run after pattern-fifth-exports.mjs shards: node test/geo-stencil-exports.mjs render-sixth
import { readFileSync,readdirSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { parsePath,flatten,ringsBBox } from '../public/core/geom.js';
import { HERITAGE_MOTIFS } from '../public/core/heritage-motifs.js';
import { PATTERN_WAVE_SIXTH } from '../public/core/gallery-wave-patterns-sixth.js';
const dir=process.argv[2]||'render-sixth';
const files=readdirSync(dir,{recursive:true}).filter(f=>f.endsWith('.svg'));
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const edges=r=>r.map((a,i)=>[a,r[(i+1)%r.length]]).filter(([a,b])=>dist(a,b)>1e-7);
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
function pointSeg(p,a,b){const x=b[0]-a[0],y=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*y)/(x*x+y*y)));return dist(p,[a[0]+t*x,a[1]+t*y]);}
function gap(a,b,c,d){
 if(cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0)return 0;
 return Math.min(pointSeg(a,c,d),pointSeg(b,c,d),pointSeg(c,a,b),pointSeg(d,a,b));
}
function contains(p,r){let yes=false;for(const [a,b] of edges(r))if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<a[0]+(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1]))yes=!yes;return yes;}
const result={};
for(const [,,id,,set] of PATTERN_WAVE_SIXTH){
 if(set.ornMotifHow!=='cut')continue;
 const matches=files.filter(f=>f.split('/').at(-1).startsWith(id+'-'));
 const paths=matches.flatMap(f=>{
  const doc=new JSDOM(readFileSync(join(dir,f),'utf8'),{contentType:'image/svg+xml'}).window.document;
  return [[...doc.querySelectorAll('#cut path')].flatMap(p=>flatten(parsePath(p.getAttribute('d')),0.08))];
 });
 let outerCount=0,innerCount=0,minWeb=Infinity;
 for(const rings of paths){
  const parents=rings.map((r,i)=>rings.map((s,j)=>j!==i&&contains(r[0],s)?j:-1).filter(j=>j!==-1));
  assert.ok(parents.every(p=>p.length<=1),id+': no disconnected nested islands');
  outerCount+=parents.filter(p=>!p.length).length;
  innerCount+=parents.filter(p=>p.length).length;
  const es=rings.map(edges),bounds=rings.map(r=>ringsBBox([r]));
  for(let i=0;i<rings.length;i++)for(let j=i+1;j<rings.length;j++){
   const a=bounds[i],b=bounds[j];const lb=Math.hypot(Math.max(0,a.x0-b.x1,b.x0-a.x1),Math.max(0,a.y0-b.y1,b.y0-a.y1));
   if(lb>=minWeb)continue;
   for(const p of es[i])for(const q of es[j])minWeb=Math.min(minWeb,gap(...p,...q));
  }
 }
 const expect=set.ornCount*(HERITAGE_MOTIFS[set.ornMotif].d.length+Number(set.ornHole));
 assert.equal(outerCount,set.ornCount,id+': one connected outer plate per copy');
 assert.equal(innerCount,expect,id+': every individual negative shape survives export');
 assert.ok(minWeb>=2.5,id+': minimum cut-to-cut edge distance of 2.5 mm');
 result[id]={outerCount,innerCount,minWebMM:+minWeb.toFixed(3)};console.log(id,result[id]);
}
console.log(JSON.stringify(result,null,2));

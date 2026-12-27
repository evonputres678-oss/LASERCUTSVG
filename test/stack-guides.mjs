// Regression: assembly guide strokes must remain on the material they mark.
import assert from 'node:assert/strict';
import { stackParts } from '../public/core/luban.js';
import { bboxOf } from '../public/core/text.js';
import { finishProject } from '../public/core/projects.js';
import { flatten, parsePath } from '../public/core/geom.js';

const cases = [
  {shape:'circle',profile:'vase',layers:14,wall:8,size:120},
  {shape:'circle',profile:'bowl',layers:14,wall:8,size:120},
  {shape:'heart',profile:'vase',layers:9,wall:6,size:100},
  {shape:'circle',profile:'cone',layers:8,size:100},
  {shape:'star',profile:'dome',layers:8,size:100},
];
for (const opts of cases) {
  const raw = await stackParts({...opts,numbers:false,pins:false});
  const none = await stackParts({...opts,numbers:false,pins:false,guides:false});
  let guides = 0;
  const inside = (pts,x,y) => {
    let ok=false;
    for(let i=0,j=pts.length-1;i<pts.length;j=i++) {
      const [a,b]=pts[i], [c,d]=pts[j];
      if((b>y)!==(d>y) && x < (c-a)*(y-b)/(d-b)+a) ok=!ok;
    }
    return ok;
  };
  for(let i=0;i<raw.parts.length;i++) {
    const p=raw.parts[i];
    // Removing guide lines must never change cut geometry.
    assert.deepEqual(p.cut,none.parts[i].cut);
    assert.deepEqual(p.cutUnion,none.parts[i].cutUnion);
    if(!p.score.length) continue;
    guides++;
    const b=bboxOf(p.score);
    assert.ok(b.x0>=0 && b.y0>=0 && b.x1<=p.w && b.y1<=p.h,opts.profile+' guide bounds');
    const contours=[...p.cutUnion,...p.cut].flatMap(d=>flatten(parsePath(d),0.05));
    for(const path of p.score) for(const r of flatten(parsePath(path),0.05)) {
      for(let k=0;k<r.length;k++) {
        const a=r[k],b=r[(k+1)%r.length],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/0.25));
        for(let j=0;j<n;j++) {
          const x=a[0]+(b[0]-a[0])*j/n,y=a[1]+(b[1]-a[1])*j/n;
          assert.equal(contours.reduce((n,r)=>n+ +inside(r,x,y),0)%2,1,opts.profile+' score inside actual wood');
        }
      }
    }
  }
  if(opts.profile==='vase'||opts.profile==='bowl') assert.ok(raw.notes.some(n=>n.includes('guide lines are omitted')));
  if(opts.profile==='cone') assert.ok(guides>0,'retain useful guides');
  const res=finishProject({kind:'project',...raw},{bed:{w:150,h:150}});
  for(const s of res.sheets) if(s.preview.score) {
    const b=bboxOf([s.preview.score]);
    assert.ok(b.x0>=0&&b.y0>=0&&b.x1<=150&&b.y1<=150,'all exported guides remain inside the bed');
  }
  console.log('PASS',opts.shape,opts.profile,guides+' guided layers');
}

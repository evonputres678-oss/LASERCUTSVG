// Original flat-pack tiered product display. All dimensions in millimetres.
// Three continuous stepped side rails support each shelf via paired integral
// tongues; replaceable front labels and optional upper branding plate fit the
// same measured sheet. Designed for small, light, dry craft items only.
// Copyright (c) Doctor Saleem Andraws.
import { X6_HELP } from './xmas6.js';
const { poly, rect, rrect, words } = X6_HELP;
const clamp = (v,a,b) => Math.min(b,Math.max(a,v));
const n = (v,f) => v !== '' && v !== null && Number.isFinite(+v) ? +v : f;
const mm = v=>Math.round(v*100)/100;
const txt = v=>Array.from(String(v??'').trim()).slice(0,120).join('');
const part = (name,label,w,h,cut) => ({name,label,w:mm(w),h:mm(h),cut,eng:[],score:[],res:16});
const slot = (x,y,w,h)=>rect(x-w/2,y-h/2,x+w/2,y+h/2);
const styles = { risercards: [55,44,24], risergoods:[76,42,16], risermini:[45,33,17] };

// A tab cut from a sheet loses one kerf across its in-plane length; a socket
// gains one. Across the sheet the tab comes from the actual measured stock,
// not a cut dimension. The 0.24 mm designed clearance is test-fit only.
export function riserMetrics(width,levels,shape,t,kerf){
  const [depth,rise,lip]=styles[shape]||styles.risercards;
  const step=mm(Math.max(depth,6*t)),R=mm(Math.max(rise,4*t+10)),L=mm(Math.max(lip,t+8));
  const totalD=step*levels, height=R*levels+t, shelfD=step-1.2;
  const outerX=Math.max(12,t+6), supportXs=[outerX,width/2,width-outerX];
  const tabLen=mm(Math.max(12,Math.min(20,step*.22)));
  const tongueYs=[mm(step*.29),mm(step*.71)];
  const lipLen=mm(Math.max(13,Math.min(24,width*.1)));
  const lipXs=[width*.31,width*.69];
  const across=mm(t+.24-kerf), along=len=>mm(len+.24-2*kerf);
  const lipY=mm(t/2+5), headY=mm(shelfD-t/2-5);
  return {W:width,levels,step,R,L,totalD,height,shelfD,supportXs,tabLen,tongueYs,lipLen,lipXs,across,along,lipY,headY};
}

function railOutline(m,t){
  const {levels,step,R,totalD,height,tabLen,tongueYs}=m;
  // Local X runs front to back, local Y from the highest tongue down to feet.
  // Each ledge follows the shelf underside; tongue height is equal to t.
  const points=[];
  for(let i=0;i<levels;i++){
    const x=i*step,y=height-(i+1)*R;
    points.push([x,y]);
    for(const centre of tongueYs){
      const p=x+centre;
      points.push([p-tabLen/2,y],[p-tabLen/2,y-t],[p+tabLen/2,y-t],[p+tabLen/2,y]);
    }
    points.push([x+step,y]);
  }
  // Full-depth foot with tiny end chamfers, no cutouts or unsupported risers.
  const c=3;
  points.push([totalD,height-c],[totalD-c,height],[c,height],[0,height-c]);
  return poly(points);
}

function uprightOutline(w,h,t,xs,l){
  // Rectangular fascia with small clipped corners and integral downward tabs.
  const c=3,pts=[[c,0],[w-c,0],[w,c],[w,h-c],[w-c,h]];
  for(const x of [...xs].reverse())pts.push([x+l/2,h],[x+l/2,h+t],[x-l/2,h+t],[x-l/2,h]);
  pts.push([c,h],[0,h-c],[0,c]);
  return poly(pts);
}

export async function tierDisplayParts(opts={},ctx={}){
  const t=mm(clamp(n(opts.t,3),1,10)),kerf=mm(clamp(n(opts.kerf,.1),0,.5));
  const W=mm(clamp(n(opts.size,215),140,300)),levels=clamp(Math.round(n(opts.count,3)),2,4);
  const shape=styles[opts.shape]?opts.shape:'risercards',m=riserMetrics(W,levels,shape,t,kerf);
  const {step,R,L,totalD,height,shelfD,supportXs,tabLen,tongueYs,lipLen,lipXs,across,along,lipY,headY}=m;
  const heading=txt(opts.line1),subtitle=txt(opts.line2),hasHeader=!!(heading||subtitle);
  const names=String(opts.list||'').split(/[\n,،]+/).map(txt).filter(Boolean);
  const font=opts.font||'cinzel',font2=opts.font2||'poppins',notes=[],warnings=[],parts=[],faces=[];
  if(n(opts.size,W)!==W)notes.push('Display width is limited to 140–300 mm.');
  if(n(opts.count,levels)!==levels)notes.push('Select two to four levels.');
  if(n(opts.t,t)!==t)warnings.push('Material thickness must be between 1 and 10 mm.');
  if(n(opts.kerf,kerf)!==kerf)warnings.push('Kerf must be between 0 and 0.5 mm.');
  if(names.length>levels)notes.push('Only one shelf label per selected level is used.');
  for(const [j,x]of supportXs.entries()){
    const name='riser-rail-'+(j+1),p=part(name,'Stepped support rail '+(j+1),totalD,height,[railOutline(m,t)]);
    parts.push(p);faces.push({name,o:[x,totalD,height],u:[0,-1,0],v:[0,0,-1],shade:j===2?.08:.16});
  }
  const shelfFaces=[],headerH=mm(Math.max(39,t+30));
  for(let i=0;i<levels;i++){
    const k=i+1, z=k*R+t,frontY=totalD-i*step;
    const holes=[];
    for(const x of supportXs)for(const y of tongueYs)holes.push(slot(x,y,across,along(tabLen)));
    for(const x of lipXs)holes.push(slot(x,lipY,along(lipLen),across));
    if(hasHeader&&i===levels-1)for(const x of lipXs)holes.push(slot(x,headY,along(lipLen),across));
    const shelf=part('riser-shelf-'+k,'Shelf '+k,W,shelfD,[rrect(0,0,W,shelfD,3),...holes]);
    parts.push(shelf);
    // Fascia stops light display cards and small objects at the front. It is
    // removable, and its two tabs are deliberately away from the rail joints.
    const inset=3,lipW=W-2*inset;
    const lip=part('riser-lip-'+k,'Removable shelf lip '+k,lipW,L+t,[uprightOutline(lipW,L,t,lipXs.map(x=>x-inset),lipLen)]);
    await words(lip.eng,ctx,notes,names[i]||'',font2,[7,3,lipW-7,L-3],Math.min(12,L-6));
    parts.push(lip);
    const sf={name:shelf.name,o:[0,frontY,z],u:[1,0,0],v:[0,-1,0],shade:0.025};
    const lf={name:lip.name,o:[inset,frontY-lipY+t/2,z+L],u:[1,0,0],v:[0,0,-1],clip:[0,0,lipW,L],shade:0.06};
    shelfFaces.push([sf,lf]);
    if(hasHeader&&i===levels-1){
      const inset=5,hW=W-2*inset;
      const banner=part('riser-header','Removable brand sign',hW,headerH+t,
        [uprightOutline(hW,headerH,t,lipXs.map(x=>x-inset),lipLen)]);
      const mainEnd=subtitle?headerH*.62:headerH-6;
      await words(banner.eng,ctx,notes,heading,font,[10,5,hW-10,mainEnd],18);
      await words(banner.eng,ctx,notes,subtitle,font2,[10,mainEnd+2,hW-10,headerH-5],8);
      parts.push(banner);
      shelfFaces[i].splice(1,0,{name:banner.name,o:[inset,frontY-headY+t/2,z+headerH],u:[1,0,0],v:[0,0,-1],clip:[0,0,hW,headerH]});
    }
  }
  // Draw furthest shelf and back sign first, then forward tiers; keep all rail
  // tongues and lip slots present in the exported shelf cuts.
  for(let i=levels-1;i>=0;i--)faces.push(...shelfFaces[i]);
  notes.push('Use a flat, stable table and only light, dry crafts, cards or miniature items. This stand is not load rated.');
  notes.push('Lay loose cards flat. Upright products must be self-standing; the open back is not a support for leaning cards or books.');
  if(t<3)notes.push('For use as a display, prefer measured 3 mm or thicker laser-safe plywood; test stiffness first.');
  notes.push('Measure actual sheet thickness and kerf, then cut a small joint sample first. Sand any tight fit rather than forcing or bending the parts.');
  notes.push('Cut all three support rails. Shelf surfaces rest on the solid steps; the paired tongues keep the shelves in position.');
  notes.push('The front lips and optional top sign are removable. For permanent use, glue the rail-to-shelf joints with suitable adhesive after dry fitting.');
  const steps=['Engrave the removable labels and sign first, then cut all pieces.',
    'Stand the three support rails upright and parallel, with all steps facing the same direction.',
    'Lower the shelves onto their six matching tongues, starting at the lowest level; fit the middle rail as well as both outside rails.',
    'Insert each front lip into its two slots. Fit the optional brand sign into the rear slots of the highest shelf.',
    'Check the empty stand for rocking or loose joints before adding only light items.'];
  return {parts,notes,warnings,steps,title:'Modular tiered market display',
    sizeText:`${levels} levels · ${W} × ${totalD} mm footprint · shelves ${shelfD} mm deep · ${height+(hasHeader?headerH:L)} mm high`,
    view:{kind:'iso',az:22,el:29,t,floor:[[0,0],[W,0],[W,totalD],[0,totalD]],faces}};
}

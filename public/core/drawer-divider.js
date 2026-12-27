// Original measured half-lap drawer divider insert. Existing drawer supplies
// the floor and outside walls. Each crossing has a compensated open notch
// from opposite edges; no separate tiny cut-out holes or overlapping paths.
// No external drawing or model used. (c) Doctor Saleem Andraws.
import { X6_HELP } from './xmas6.js';
const { poly, words }=X6_HELP;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const num=(v,f)=>v!==null&&v!==''&&Number.isFinite(+v)?+v:f;
const mm=x=>Math.round(x*100)/100;
const text=x=>Array.from(String(x??'').trim()).slice(0,120).join('');
const list=x=>String(x||'').split(/[\n,،]+/).map(text);
const MIN_CELL=18, END_CLEARANCE=2;

// L is measured inside the drawer. Account for the total end clearance and
// one kerf across the cut strip length. Centers are measured from cut path,
// not from the finished edge. A weighted first compartment is wider without
// making the other compartments unexpectedly too narrow.
export function dividerAxis(L,requested,wide,t,kerf) {
  const finished=mm(L-END_CLEARANCE), cut=mm(finished+kerf);
  let count=requested;
  const weights=c=>Array.from({length:c},(_,i)=>wide&&i===0?1.8:1);
  const unit=c=>(finished-(c-1)*t)/weights(c).reduce((a,b)=>a+b,0);
  while(count>2&&unit(count)<MIN_CELL)count--;
  const cells=weights(count).map(w=>w*unit(count));
  let cursor=kerf/2;const centres=[], spans=[];
  for(let i=0;i<count;i++){
    const start=cursor,end=cursor+cells[i];
    spans.push([mm(start),mm(end)]);
    if(i<count-1){centres.push(mm(end+t/2));cursor=end+t;}
  }
  return {count,finished,cut,centres,spans,cells:cells.map(mm)};
}

export function dividerMetrics(width,depth,height,cols,rows,shape,t,kerf){
  const x=dividerAxis(width,cols,shape==='dividerwideleft',t,kerf);
  const y=dividerAxis(depth,rows,shape==='dividerwidefront',t,kerf);
  const H=mm(height+kerf), notchW=mm(t+.24-kerf), notchD=mm(height/2+.16);
  return {x,y,H,notchW,notchD,t,kerf};
}

// One polygon for a whole strip. Top and bottom versions are mirror images.
// Slots are open at one edge and never leave a disconnected island.
function stripOutline(length,height,centres,gap,depth,fromTop){
  const c=2.5,points=[[c,0]];
  for(const x of centres){
    const l=x-gap/2,r=x+gap/2;
    points.push([l,0],[l,depth],[r,depth],[r,0]);
  }
  points.push([length-c,0],[length,c],[length,height-c],[length-c,height],[c,height],[0,height-c],[0,c]);
  return poly(fromTop?points:points.map(([x,y])=>[x,height-y]).reverse());
}

function strip(name,label,length,H,centres,gap,depth,fromTop){
  return {name,label,w:mm(length),h:mm(H),cut:[stripOutline(length,H,centres,gap,depth,fromTop)],eng:[],score:[],res:16};
}

export async function drawerDividerParts(opts={},ctx={}){
  const t=mm(clamp(num(opts.t,3),1,10)),kerf=mm(clamp(num(opts.kerf,.1),0,.5));
  const width=mm(clamp(num(opts.size,260),100,360)),depth=mm(clamp(num(opts.depth,220),100,360)),height=mm(clamp(num(opts.height,45),25,90));
  const cols=clamp(Math.round(num(opts.count,4)),2,6),rows=clamp(Math.round(num(opts.rows,3)),2,6);
  const shape=['dividerwidefront','dividerwideleft'].includes(opts.shape)?opts.shape:'dividerequal';
  const m=dividerMetrics(width,depth,height,cols,rows,shape,t,kerf),{x,y,H,notchW,notchD}=m;
  const notes=[],warnings=[],parts=[],faces=[],widthNames=list(opts.line1),depthNames=list(opts.line2);
  if(num(opts.size,width)!==width||num(opts.depth,depth)!==depth)notes.push('Inside width and depth must each be between 100 and 360 mm.');
  if(num(opts.height,height)!==height)notes.push('Divider height is limited to 25–90 mm.');
  if(num(opts.count,cols)!==cols||num(opts.rows,rows)!==rows)notes.push('Select 2–6 rows and columns.');
  if(num(opts.t,t)!==t)warnings.push('Material thickness must be between 1 and 10 mm.');
  if(num(opts.kerf,kerf)!==kerf)warnings.push('Kerf must be between 0 and 0.5 mm.');
  if(x.count!==cols||y.count!==rows)notes.push(`Reduced to ${x.count} columns and ${y.count} rows to preserve at least 18 mm clear space in every compartment.`);
  if(widthNames.filter(Boolean).length>y.count-1||depthNames.filter(Boolean).length>x.count-1)
    notes.push('Only one optional name per divider strip is used.');
  // Engraving avoids every slot, using the widest intact segment for legibility.
  const broadest=axis=>axis.spans.reduce((a,b)=>b[1]-b[0]>a[1]-a[0]?b:a);
  for(let i=0;i<y.centres.length;i++){
    const p=strip('divider-row-'+(i+1),'Widthwise divider '+(i+1),x.cut,H,x.centres,notchW,notchD,true);
    const [a,b]=broadest(x);
    await words(p.eng,ctx,notes,widthNames[i]||'',opts.font||'poppins',[a+3,H*.2,b-3,H*.8],Math.min(16,H*.4));
    parts.push(p);
    faces.push({name:p.name,o:[0,y.cut-y.centres[i]+t/2,H],u:[1,0,0],v:[0,0,-1],shade:.04});
  }
  for(let i=0;i<x.centres.length;i++){
    const p=strip('divider-col-'+(i+1),'Depthwise divider '+(i+1),y.cut,H,y.centres,notchW,notchD,false);
    const [a,b]=broadest(y);
    await words(p.eng,ctx,notes,depthNames[i]||'',opts.font2||'poppins',[a+3,H*.2,b-3,H*.8],Math.min(16,H*.4));
    parts.push(p);
    faces.push({name:p.name,o:[x.centres[i]+t/2,y.cut,H],u:[0,-1,0],v:[0,0,-1],shade:.13});
  }
  // Make an isometric assembly using spans between crossings as depth-sorted
  // segments. View only; exact exported pieces retain their complete outlines.
  const segmented=[];
  for(const f of faces){
    const row=f.name.startsWith('divider-row'),axis=row?x:y;
    const edges=[0,...axis.centres,axis.cut];
    for(let i=0;i<edges.length-1;i++){
      const left=edges[i],right=edges[i+1],mid=(left+right)/2;
      const px=f.o[0]+f.u[0]*mid,py=f.o[1]+f.u[1]*mid;
      segmented.push({depth:px*.36+py*.93,face:{...f,clip:[left,0,right,H]}});
    }
  }
  segmented.sort((a,b)=>a.depth-b.depth);
  notes.push('Measure the narrowest inside width and depth at the drawer floor. This insert leaves 2 mm total clearance in each horizontal direction.');
  notes.push('Choose a divider height that leaves enough room for the drawer to close. The drawer itself supplies the bottom and outer walls.');
  notes.push('Use measured sheet thickness and kerf. Test one crossed pair before cutting everything; sand a tight fit rather than forcing it.');
  if(t<3)notes.push('For a reusable divider insert, consider measured 3 mm or thicker laser-safe sheet material.');
  notes.push('Use only for light, dry household or craft contents. Not a sealed tray, food-contact surface or load-bearing structure.');
  notes.push(`Clear column widths: ${x.cells.join(' / ')} mm. Clear row depths: ${y.cells.join(' / ')} mm.`);
  const steps=['Engrave the optional names first, then cut all divider strips.',
   'Place the widthwise strips with the open notches facing up. Lift the depthwise strips over them with their open notches facing down.',
   'Slide matching half-lap notches together until all strips rest flat on the same level. Do not force a tight joint.',
   'Place the assembled grid inside the measured drawer, check it closes freely and use the drawer walls to contain the contents.'];
  return {parts,notes,warnings,steps,title:'Measured drawer divider grid',
    sizeText:`${x.count} × ${y.count} compartments · ${x.finished} × ${y.finished} × ${height} mm insert`,
    view:{kind:'iso',az:21,el:32,t,floor:[[0,0],[x.cut,0],[x.cut,y.cut],[0,y.cut]],faces:segmented.map(s=>s.face)}};
}

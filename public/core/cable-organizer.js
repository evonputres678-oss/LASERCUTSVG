// Original desk cable identifier and comb organizer, parametrically drawn in mm.
// For loose, unpowered, low-voltage data leads; not an electrical enclosure,
// strain relief, insulation or mains wiring component. (c) Doctor Saleem Andraws.
import { X6_HELP } from './xmas6.js';
const { poly, rect, rrect, circ, words } = X6_HELP;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const n = (x, fallback) => x !== null && x !== '' && Number.isFinite(+x) ? +x : fallback;
const mm = x => Math.round(x * 100) / 100;
const text = x => Array.from(String(x ?? '').trim()).slice(0, 120).join('');
const part = (name,label,w,h,cut) => ({ name,label,w:mm(w),h:mm(h),cut,eng:[],score:[],res:16 });
const fitSlot = (cx,cy,along,across) => rect(cx-along/2,cy-across/2,cx+along/2,cy+across/2);

// An open rounded channel follows the exterior contour as one continuous cut.
// The cut path is compensated to leave a 1.5 mm finished gap around the largest
// measured cable. The cable is laid in from above; it is never forced/snapped in.
export function channelMetrics(diameter, t, kerf, count) {
  const gap = mm(diameter + 1.5 - kerf);
  const bridge = Math.max(12, 1.8*t + 3);
  const pitch = mm(Math.max(31,gap+bridge));
  const margin = mm(Math.max(19,2*t+5));
  const W = mm(2*margin+(count-1)*pitch+gap);
  const H = mm(Math.max(59,diameter*2+37, t*2+44));
  const bottom = mm(Math.max(22,diameter+13));
  const r = gap/2;
  return {gap,pitch,margin,W,H,bottom,r,centres:Array.from({length:count},(_,i)=>mm(margin+r+i*pitch))};
}

function combOutline(m, tabs, t, tw) {
  const { W,H,gap,centres,bottom,r } = m, c=5;
  const pts=[[c,0]];
  // Rounded U-bottom. Chamfers soften the entrance, while the straight sides
  // maintain the requested width. Every channel is open at the top and each
  // separating rib is at least 12 mm before kerf.
  for (const x of centres) {
    const l=x-gap/2, q=x+gap/2;
    pts.push([l-1.5,0],[l,1.5],[l,bottom-r]);
    for(let i=1;i<20;i++){
      const a=Math.PI-i*Math.PI/20;
      pts.push([x+r*Math.cos(a),bottom-r+r*Math.sin(a)]);
    }
    pts.push([q,bottom-r],[q,1.5],[q+1.5,0]);
  }
  pts.push([W-c,0],[W,c],[W,H-c],[W-c,H]);
  for(const x of [...tabs].sort((a,b)=>b-a))pts.push([x+tw/2,H],[x+tw/2,H+t],[x-tw/2,H+t],[x-tw/2,H]);
  pts.push([c,H],[0,H-c],[0,c]);
  return poly(pts);
}

export async function cableOrganizerParts(opts={},ctx={}) {
  const t=mm(clamp(n(opts.t,3),1,10)), kerf=mm(clamp(n(opts.kerf,0.1),0,0.5)), diameter=mm(clamp(n(opts.size,6),3,12));
  const count=clamp(Math.round(n(opts.count,5)),3,8), notes=[], warnings=[];
  const tagsOnly=opts.shape==='cabletags', wall=opts.shape==='cablewall', desk=!wall&&!tagsOnly;
  const font=opts.font||'poppins',font2=opts.font2||'cinzel', heading=text(opts.line1), detail=text(opts.line2);
  const arr=String(opts.list||'').split(/[\n,،]+/).map(text).filter(Boolean);
  const names=Array.from({length:count},(_,i)=>arr[i]||`Cable ${i+1}`);
  if(arr.length>count) notes.push('Only the first selected number of cable names is included.');
  if(n(opts.size,diameter)!==diameter) notes.push('Cable diameter is limited to 3–12 mm.');
  if(n(opts.count,count)!==count) notes.push('Select 3–8 cable positions.');
  if(n(opts.t,t)!==t) warnings.push('Material thickness must be between 1 and 10 mm.');
  if(n(opts.kerf,kerf)!==kerf) warnings.push('Kerf must be between 0 and 0.5 mm.');
  const m=channelMetrics(diameter,t,kerf,count),{W,H,pitch,centres,bottom}=m;
  const parts=[], faces=[];
  let baseW=W,baseD=0,ox=0,oy=0,z=0;
  if(!tagsOnly){
    const tw=mm(Math.min(30,Math.max(16,W*0.13)));
    const tabs=desk?[W*0.24,W*0.76]:[];
    const mount=wall?[m.margin*0.5,W-m.margin*0.5].map(x=>circ(x,H-9,(4.5-kerf)/2,36)):[];
    const comb=part('cable-comb','Open cable comb',W,H+(desk?t:0),[combOutline(m,tabs,t,tw),...mount]);
    for(let i=0;i<count;i++) {
      const x=centres[i];
      await words(comb.eng,ctx,notes,names[i],font,[x-pitch/2+4,bottom+3,x+pitch/2-4,bottom+15],8);
    }
    await words(comb.eng,ctx,notes,heading,font2,[Math.max(14,m.margin),bottom+17,W-Math.max(14,m.margin),H-5],10);
    parts.push(comb);
    if(desk){
      baseW=mm(W+2*Math.max(5,t));baseD=mm(Math.max(62, H*0.9,6*t));
      ox=(baseW-W)/2;const cy=baseD*0.42;oy=cy+t/2;z=t;
      const across=t+0.2-kerf,along=tw+0.2-2*kerf;
      const base=part('cable-base','Slotted base',baseW,baseD,[rrect(0,0,baseW,baseD,5),...tabs.map(x=>fitSlot(x+ox,cy,along,across))]);
      parts.push(base);
      faces.push({name:base.name,o:[0,0,t],u:[1,0,0],v:[0,1,0],shade:0.05});
    }
    faces.push({name:comb.name,o:[ox,oy,H+z],u:[1,0,0],v:[0,0,-1],clip:[0,0,W,H]});
  }
  // Soft fabric ties (not included) pass through these rounded attachment slots,
  // rather than placing a rigid laser-cut clamp directly onto the cable jacket.
  const tagW=mm(Math.max(65,diameter*3+42,t*5+36)),tagH=mm(Math.max(31,2.5*t+9));
  const strapW=mm(Math.max(12,1.6*t+5)),strapH=mm(Math.max(5,0.75*t+2));
  const strapLeft=mm(Math.max(5,t*.65+3)),tagTextLeft=strapLeft+strapW+4;
  for(const [i,label] of names.entries()){
    const tag=part('cable-tag-'+(i+1),'Soft-tie tag '+(i+1),tagW,tagH,
      [rrect(0,0,tagW,tagH,4),rrect(strapLeft,(tagH-strapH)/2,strapLeft+strapW,(tagH+strapH)/2,strapH/2)]);
    await words(tag.eng,ctx,notes,label,font,[tagTextLeft,detail?4:6,tagW-5,detail?tagH*.56:tagH-6],12);
    await words(tag.eng,ctx,notes,detail,font2,[tagTextLeft,tagH*.58,tagW-5,tagH-4],6.5);
    parts.push(tag);
    // Show a representative set of tags beside the assembled comb. Exact
    // quantities and all text are included in the packing and exported sheets.
    if(i<(tagsOnly?count:3)){
      const cols=tagsOnly?Math.min(3,count):1,row=Math.floor(i/cols),col=i%cols;
      const x=(tagsOnly?0:baseW+14)+col*(tagW+8);
      const h=(tagsOnly?Math.ceil(count/cols):Math.min(count,3))*(tagH+7)-row*(tagH+7);
      faces.push({name:tag.name,o:[x,oy,h],u:[1,0,0],v:[0,0,-1]});
    }
  }
  notes.push('For loose, dry, low-voltage data cables only. Not for mains power cables, live electrical work, insulation, clamping or strain relief.');
  notes.push('Measure the widest cable jacket (not its plug). Round over and sand the laser-cut contact edges smooth before use; leave slack and lift the cable in without force.');
  notes.push('Use loose, soft fabric ties through the tag slots (ties not included). Do not tighten tags around cable insulation.');
  if(t<3&&!tagsOnly)notes.push('For a sturdy comb, use measured 3 mm or thicker plywood or another laser-safe sheet.');
  if(wall)notes.push('Mount securely on spacers using suitable hardware and leave clearance behind for loose cords.');
  const steps=[
    'Engrave all lettering, then cut the individual parts.',
    desk?'Test-fit the comb tabs in the base and glue the joint if needed.':wall?'Mount using appropriate screws and spacers.':'Sand or round all edges of the loose tags.',
    'Attach one matching tag to each loose data cable with a soft tie.',
    ...(tagsOnly?[]:['Lay cords gently into the open slots without bending, clamping or tension.'])];
  return {parts,notes,warnings,steps,title:'Cable comb and soft-tie tag kit',
    sizeText:tagsOnly?`${count} soft-tie tags, ${tagW} × ${tagH} mm`:`${count} open cable slots, ${W} × ${H} mm comb + ${count} tags`,
    view:{kind:'iso',az:12,el:12,t,...(desk?{floor:[[0,0],[baseW,0],[baseW,baseD],[0,baseD]]}:{}),faces}};
}

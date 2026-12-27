// Original hand weaving frame + independent shuttle and spacing comb.
// Closed vector outlines in millimetres. For gently tensioned soft yarn only.
// (c) Doctor Saleem Andraws.
import { X6_HELP } from './xmas6.js';
const {poly,rrect,words}=X6_HELP;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const n=(v,f)=>v!==null&&v!==''&&Number.isFinite(+v)?+v:f;
const mm=v=>Math.round(v*100)/100;
const txt=v=>Array.from(String(v??'').trim()).slice(0,120).join('');
const part=(name,label,w,h,cut)=>({name,label,w:mm(w),h:mm(h),cut,eng:[],score:[],res:16});
const types={loomsquare:[1,3],loomportrait:[1.2,3],loomchunky:[.8,5]};

// Rounded slots open at the edge with a measured finished yarn gap. Paired
// top/bottom notches align. Minimum teeth width and frame webs depend on
// measured stock thickness, and maximum count is capped accordingly.
export function loomMetrics(W,requested,shape,t,kerf){
  const [ratio,finishedGap]=types[shape]||types.loomsquare;
  const gap=mm(finishedGap-kerf),side=mm(Math.max(19,2.5*t+8));
  const rail=mm(Math.max(28,2.8*t+12)),depth=mm(Math.max(8,Math.min(12,t+4)));
  const H=mm(Math.max(W*ratio,2*rail+45));
  const minPitch=gap+Math.max(4,0.8*t+2);
  // Keep the notch span strictly within the inner opening, so the matching
  // separate comb fits between the frame sides without scraping them.
  const span=W-2*side-16,capacity=Math.max(3,Math.floor(span/minPitch)+1);
  const count=Math.min(requested,capacity),pitch=mm(span/(count-1));
  const centres=Array.from({length:count},(_,i)=>mm(W/2+(i-(count-1)/2)*pitch));
  const combW=mm(span+12),combH=mm(Math.max(26,2*t+16));
  const combCentres=centres.map(x=>mm(x-(W-combW)/2));
  return {W,H,side,rail,gap,finishedGap,depth,count,pitch,centres,combW,combH,combCentres};
}

// Sample a semicircular end with a continuous single open U contour.
function notch(x,gap,depth){
  const r=gap/2,pts=[[x-r,0],[x-r,depth-r]];
  for(let i=1;i<20;i++){
    const a=Math.PI-i*Math.PI/20;
    pts.push([x+r*Math.cos(a),depth-r+r*Math.sin(a)]);
  }
  pts.push([x+r,depth-r],[x+r,0]);
  return pts;
}
function topEdge(W,centres,gap,depth,c){
  return [[c,0],...centres.flatMap(x=>notch(x,gap,depth)),[W-c,0]];
}
function loomOutline(m){
  const {W,H,centres,gap,depth}=m,c=5,top=topEdge(W,centres,gap,depth,c);
  return poly([...top,[W,c],[W,H-c],...top.slice().reverse().map(([x,y])=>[x,H-y]),[0,H-c],[0,c]]);
}
function combOutline(m){
  const {combW:W,combH:H,combCentres,gap}=m,c=2.5;
  return poly([...topEdge(W,combCentres,gap,Math.max(6,gap+2),c),[W,c],[W,H-c],[W-c,H],[c,H],[0,H-c],[0,c]]);
}
function shuttleOutline(W,H){
  // Rounded inward end slots for soft yarn; each finger remains broad.
  const c=4,gap=8,depth=12;
  const end=notch(H/2,gap,depth);
  // Map the notch edge to each short end; reversed left side keeps polygon
  // orientation consistent, making both fork slots part of the outer path.
  const right=end.map(([u,v])=>[W-v,u]);
  const left=end.slice().reverse().map(([u,v])=>[v,u]);
  return poly([[c,0],[W-c,0],[W,c],...right,[W,H-c],[W-c,H],[c,H],[0,H-c],...left,[0,c]]);
}
export async function handLoomParts(opts={},ctx={}){
  const t=mm(clamp(n(opts.t,3),1,10)),kerf=mm(clamp(n(opts.kerf,.1),0,.5));
  const W=mm(clamp(n(opts.size,180),120,280)),requested=clamp(Math.round(n(opts.count,18)),4,32);
  const shape=types[opts.shape]?opts.shape:'loomsquare',m=loomMetrics(W,requested,shape,t,kerf);
  const {H,side,rail,gap,depth,count,pitch,combW,combH}=m;
  const notes=[],warnings=[],name=txt(opts.line1),subtitle=txt(opts.line2),font=opts.font||'cinzel',font2=opts.font2||'poppins';
  if(n(opts.size,W)!==W)notes.push('Frame width must be between 120 and 280 mm.');
  if(n(opts.count,requested)!==requested)notes.push('Select 4–32 warp positions.');
  if(n(opts.t,t)!==t)warnings.push('Material thickness must be between 1 and 10 mm.');
  if(n(opts.kerf,kerf)!==kerf)warnings.push('Kerf must be between 0 and 0.5 mm.');
  if(count!==requested)notes.push(`Reduced to ${count} paired warp slots to preserve strong teeth for this frame width and thickness.`);
  const frame=part('loom-frame','Single-piece weaving frame',W,H,[loomOutline(m),rrect(side,rail,W-side,H-rail,6)]);
  await words(frame.eng,ctx,notes,name,font,[side,depth+3,W-side,rail-3],Math.min(16,rail-depth-6));
  await words(frame.eng,ctx,notes,subtitle,font2,[side,H-rail+3,W-side,H-depth-3],Math.min(13,rail-depth-6));
  const shuttleW=mm(Math.min(175,Math.max(40,W-2*side-6))),shuttleH=mm(Math.max(25,2*t+12));
  const shuttle=part('loom-shuttle','Rounded yarn shuttle',shuttleW,shuttleH,[shuttleOutline(shuttleW,shuttleH)]);
  const comb=part('loom-comb','Matching yarn spacing comb',combW,combH,[combOutline(m)]);
  // Lay all three parts flat in a preview, without simulating yarn or artwork.
  const maxW=Math.max(W,combW,shuttleW),base=H+12;
  const faces=[
    {name:frame.name,o:[0,0,t],u:[1,0,0],v:[0,1,0]},
    {name:comb.name,o:[(W-combW)/2,base,t],u:[1,0,0],v:[0,1,0],shade:.04},
    {name:shuttle.name,o:[(W-shuttleW)/2,base+combH+8,t],u:[1,0,0],v:[0,1,0],shade:.05}];
  notes.push('For gentle hand weaving with soft yarn only; not a tensioning or load-bearing tool.');
  notes.push('Measure the actual material thickness and kerf. Use a laser-safe smooth sheet, preferably measured 3 mm or thicker.');
  notes.push('Round and sand all contact edges thoroughly before threading. Test one slot with your yarn and never force or over-tension the threads.');
  notes.push('The frame, shuttle and comb are separate one-piece parts. Yarn and finishing supplies are not included.');
  notes.push('Use adult supervision for young makers and keep loose yarn away from very young children.');
  const steps=['Engrave the frame labels first, then cut the frame, shuttle and spacing comb.',
    'Smooth all cut edges and remove any sharp spots or splinters. Check that your yarn moves freely in the rounded slots.',
    'Tie a soft yarn end loosely to one edge and wind gently between the paired upper and lower slots. Avoid excessive tension.',
    'Wind a small amount of weft yarn on the shuttle, pass it gently over and under alternating warp threads, and use the comb lightly to guide the spacing.',
    'Release and finish the woven piece once complete; do not pull hard against the frame.'];
  return {parts:[frame,shuttle,comb],notes,warnings,steps,title:'Hand weaving frame kit',
    sizeText:`${W} × ${H} mm frame · ${count} paired warp slots · ${pitch} mm spacing · ${m.finishedGap} mm yarn gap`,
    view:{kind:'iso',az:9,el:74,t,faces}};
}

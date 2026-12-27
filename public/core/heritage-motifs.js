// Original abstract decorative geometry inspired by broad West Asian ornament
// traditions (repeated polygons, rosettes, palmettes and stepped silhouettes).
// Every path is one simple positive shape in a 100x100 design box. The negative
// space between motifs remains connected when cut inside a larger plate.
// No traced artifact, uploaded reference, text glyph or third-party art.
const TAU=2*Math.PI;
const P=(cx,cy,r,a)=>[cx+r*Math.cos(a),cy+r*Math.sin(a)];
const poly=(cx,cy,r,n,a=0)=>Array.from({length:n},(_,i)=>P(cx,cy,r,a+i*TAU/n));
const star=(cx,cy,R,r,n,a=-Math.PI/2)=>Array.from({length:n*2},(_,i)=>P(cx,cy,i%2?r:R,a+i*Math.PI/n));
const d=pts=>'M'+pts.map(([x,y])=>`${+x.toFixed(3)} ${+y.toFixed(3)}`).join('L')+'Z';
const diamond=(x,y,rx,ry)=>[[x,y-ry],[x+rx,y],[x,y+ry],[x-rx,y]];
const rect=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
const rot=(a,pts,cx=50,cy=50)=>pts.map(([x,y])=>[cx+(x-cx)*Math.cos(a)-(y-cy)*Math.sin(a),cy+(x-cx)*Math.sin(a)+(y-cy)*Math.cos(a)]);
const radial=(pts,n,phase=0)=>Array.from({length:n},(_,i)=>rot(phase+i*TAU/n,pts));
// Curved lens polygon pointed at the top/bottom with sides bulging in between.
function lens(x,y,rx,ry,n=12){
 return [...Array.from({length:n+1},(_,i)=>{const t=i/n;return[x+rx*Math.sin(Math.PI*t),y-ry+2*ry*t]}),
  ...Array.from({length:n-1},(_,i)=>{const t=(n-1-i)/n;return[x-rx*Math.sin(Math.PI*t),y-ry+2*ry*t]})];
}
const row=(label,ps)=>({label,group:'heritagegeo',d:ps.map(d)});
// Open pointed arch: a pair of tapered curved legs, joined at the apex.
// The bottom remains open to avoid isolated islands in a stencil.
function arch(w,h,yBase,thick){
 const arm=(sx,sy,ex,ey,side)=>Array.from({length:13},(_,i)=>{
  const t=i/12;return[sx+(ex-sx)*t,sy+(ey-sy)*(side?Math.pow(t,.70):Math.pow(t,1.28))]});
 const top=yBase-h,outerL=50-w/2,outerR=50+w/2;
 const outer=[...arm(outerL,yBase,50,top,false),...arm(outerR,yBase,50,top,false).reverse().slice(1)];
 const innerTop=top+thick*1.4,innerL=outerL+thick,innerR=outerR-thick;
 const inner=[...arm(innerR,yBase,50,innerTop,false),...arm(innerL,yBase,50,innerTop,false).reverse().slice(1)];
 return [...outer,...inner];
}
const H={
 'heritage-rosette':row('Radiating rosette with sixteen bead windows',[
  poly(50,50,7,8,Math.PI/8),
  ...radial(lens(50,28,4.8,8),8),
  ...Array.from({length:16},(_,i)=>{const [x,y]=P(50,50,43,(i+.5)*TAU/16);return poly(x,y,3.5,6,Math.PI/6)})
 ]),
 'heritage-octastar':row('Octagonal star and kite mosaic',[
  star(50,50,15,8,8),
  ...radial([[50,11],[56,20],[50,30],[44,20]],8,Math.PI/8),
  ...radial(diamond(12,12,4.5,4.5),4)
 ]),
 'heritage-arches':row('Nested pointed arch lattice',[
  arch(88,71,86,5.5),arch(62,49,86,5),arch(36,27,86,4.5),
  diamond(50,80,4.5,4)
 ]),
 'heritage-meander':row('Fourfold angular meander',[
  diamond(50,50,9,9),
  ...radial([[7,7],[40,7],[40,31],[31,31],[31,16],[16,16],[16,40],[7,40]],4),
  ...radial(diamond(22.5,25.5,3.5,3.5),4)
 ]),
 'heritage-triangles':row('Triangular woven tessellation',[
  ...Array.from({length:4},(_,r)=>Array.from({length:4},(_,c)=>{
   const x=14+24*c,y=14+24*r;return poly(x,y,8.8,3,(r+c)%2?Math.PI/2:-Math.PI/2)
  })).flat(),
  ...[26,50,74].flatMap(x=>[26,50,74].map(y=>diamond(x,y,3.8,3.8)))
 ]),
 'heritage-quatrefoil':row('Fourfold clover and star mosaic',[
  star(50,50,12,6.5,8,Math.PI/8),
  ...[[23,23],[77,23],[23,77],[77,77]].map(([cx,cy])=>Array.from({length:48},(_,i)=>{const a=i*TAU/48;return P(cx,cy,8.8+3*Math.cos(4*a),a)})),
  ...radial(diamond(50,13,5,4),4)
 ]),
 'heritage-palmette':row('Seven-leaf palmette fan',[
  ...Array.from({length:7},(_,i)=>{
    const a=(i-3)*Math.PI/12;return rot(a,lens(50,23,4.3,13),50,76)
  }),
  rect(47,55,53,90),diamond(33,80,5,5),diamond(67,80,5,5)
 ]),
 'heritage-ziqqurat':row('Stepped terrace silhouette',[
  rect(40,11,60,22),rect(31,29,69,39),rect(20,46,80,56),
  rect(9,63,91,73),
  ...[20,40,60,80].map(x=>diamond(x,88,5.5,5.5))
 ]),
 'heritage-ribbon':row('Interleaved diamond ribbon mosaic',[
  ...[19,50,81].map(x=>diamond(x,50,9,16)),
  ...[15,45,75].map(x=>[[x-8,15],[x+9,24],[x+3,30],[x-14,21]]),
  ...[25,55,85].map(x=>[[x-9,80],[x+8,70],[x+14,76],[x-3,86]]),
  diamond(48,6,3,2.5),diamond(52,95,3,2.5)
 ]),
 'heritage-starburst':row('Twelve-point star with almond windows',[
  star(50,50,15,8.5,12),
  ...radial(lens(50,19,4.4,11.5),12)
 ]),
};
export const HERITAGE_MOTIFS=Object.freeze(H);

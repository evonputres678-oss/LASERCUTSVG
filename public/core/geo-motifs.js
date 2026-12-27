// Original 100 x 100 geometric motifs for Saleem Studio.
// Each path is a standalone positive shape, with clear intentional spaces.
// No imported art or traced references. The open annular segments and separated
// polygons can be engraved, or serve as negative openings in a larger stencil.
const point = (cx, cy, radius, a) => [cx + radius * Math.cos(a), cy + radius * Math.sin(a)];
const path = pts => 'M' + pts.map(([x,y]) => `${+x.toFixed(3)} ${+y.toFixed(3)}`).join('L') + 'Z';
const poly = (cx, cy, r, n, phase=0) => Array.from({length:n}, (_,i)=>point(cx,cy,r,phase+i*2*Math.PI/n));
const ringSector = (cx,cy,outer,inner,a,b,n=8) => [
  ...Array.from({length:n+1},(_,i)=>point(cx,cy,outer,a+(b-a)*i/n)),
  ...Array.from({length:n+1},(_,i)=>point(cx,cy,inner,b-(b-a)*i/n)),
];
const rotate = (pts,a) => pts.map(([x,y])=>[50+(x-50)*Math.cos(a)-(y-50)*Math.sin(a),50+(x-50)*Math.sin(a)+(y-50)*Math.cos(a)]);
const radial = (pts,n,phase=0) => Array.from({length:n},(_,i)=>rotate(pts,phase+i*2*Math.PI/n));
const rect = (x0,y0,x1,y1) => [[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
const diamond = (x,y,rx,ry) => [[x,y-ry],[x+rx,y],[x,y+ry],[x-rx,y]];
const wave = (y,start,end,amp,thick) => {
  const top=Array.from({length:41},(_,i)=>{const t=i/40;return[start+(end-start)*t,y+Math.sin(t*2*Math.PI)*amp]});
  return [...top,...top.slice().reverse().map(([x,b])=>[x,b+thick])];
};
const row = (label, polys) => ({label, group:'geoart', d:polys.map(path)});
const geo = {
  'geo-pinwheel':row('Eight-blade pinwheel mosaic',[
    poly(50,50,8,8,Math.PI/8),
    ...radial([[57,27],[60,7],[77,15],[70,34],[58,43]],8).map(p=>p)
  ]),
  'geo-honey':row('Seven-cell honeycomb tile',[
    poly(50,50,12.5,6,Math.PI/6),
    ...Array.from({length:6},(_,i)=>{const [x,y]=point(50,50,31,i*Math.PI/3);return poly(x,y,12.5,6,Math.PI/6)})
  ]),
  'geo-quilt':row('Four-block geometric quilt pinwheel',radial([[8,8],[41,8],[8,41]],4).concat(radial([[45,15],[45,43],[17,43]],4))),
  'geo-mountain':row('Twin peaks and rising sun',[
    poly(67,24,13,24), [[8,81],[32,39],[57,81]], [[64,81],[78,52],[94,81]],
    rect(12,88,88,94)
  ]),
  'geo-horizon':row('Sunset over rolling water',[
    poly(50,29,18,40),wave(56,6,94,2.2,5),wave(69,6,94,2.2,5),wave(82,6,94,2.2,5)
  ]),
  'geo-fan':row('Art Deco fan arch',[
    ...Array.from({length:5},(_,i)=>ringSector(50,73,43,20,Math.PI+Math.PI*(i/5)+0.105,Math.PI+Math.PI*((i+1)/5)-0.105)),
    rect(18,81,82,91)
  ]),
  'geo-chevron':row('Stacked herringbone chevrons',[
    ...[8,32,56].map(y=>[[7,y+12],[50,y+33],[93,y+12],[93,y],[50,y+20],[7,y]])
  ]),
  'geo-leaf':row('Geometric leaf sprigs',[
    rect(48,8,52,92),
    ...[20,43,66].flatMap(y=>[
      [[7,y-8],[31,y-4],[42,y+10],[21,y+7]],
      [[93,y-8],[69,y-4],[58,y+10],[79,y+7]]
    ])
  ]),
  'geo-orbits':row('Open orbital rings',[
    poly(50,50,8,24),
    ...Array.from({length:3},(_,i)=>ringSector(50,50,26,17,i*2*Math.PI/3+0.19,(i+1)*2*Math.PI/3-0.19,12)),
    ...Array.from({length:4},(_,i)=>ringSector(50,50,44,34,i*Math.PI/2+0.14,(i+1)*Math.PI/2-0.14,14))
  ]),
  'geo-kite':row('Diamond-window compass mosaic',[
    diamond(50,50,13,13),
    ...radial([[50,5],[63,23],[50,32],[37,23]],4),
    ...radial(diamond(18,18,7,7),4)
  ]),
  'geo-butterfly':row('Faceted butterfly wings',[
    rect(47,25,53,77),[[40,47],[8,19],[8,45],[40,54]],
    [[60,47],[92,19],[92,45],[60,54]],
    [[40,60],[13,55],[20,82],[39,72]],[[60,60],[87,55],[80,82],[61,72]]
  ]),
  'geo-lotus':row('Six-petal angular lotus',[
    poly(50,50,8,6),
    ...radial([[50,5],[61,24],[56,33],[50,35],[44,33],[39,24]],6)
  ]),
};
export const GEOMETRIC_MOTIFS=Object.freeze(geo);

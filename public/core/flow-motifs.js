// Original flowing abstract ornament library for Saleem Studio.
// Inspired at concept level by botanical curves and modern geometric art.
// Separate positive shapes are spaced deliberately, for engraving or for
// cutting negative openings inside a larger connected stencil.
const PI=Math.PI, TAU=2*PI;
const P=(cx,cy,r,a)=>[cx+r*Math.cos(a),cy+r*Math.sin(a)];
const path=pts=>'M'+pts.map(([x,y])=>`${+x.toFixed(3)} ${+y.toFixed(3)}`).join('L')+'Z';
const shape=(label,ps)=>({label,group:'flowart',d:ps.map(path)});
const ellipse=(cx,cy,rx,ry,n=40,ang=0)=>Array.from({length:n},(_,i)=>{
 const a=i*TAU/n,x=rx*Math.cos(a),y=ry*Math.sin(a);return [cx+x*Math.cos(ang)-y*Math.sin(ang),cy+x*Math.sin(ang)+y*Math.cos(ang)];
});
const rect=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
const polarBand=(cx,cy,outer,inner,a,b,n=48)=>[
 ...Array.from({length:n+1},(_,i)=>P(cx,cy,outer,a+(b-a)*i/n)),
 ...Array.from({length:n+1},(_,i)=>P(cx,cy,inner,b-(b-a)*i/n))
];
const spiralBand=(phase=0)=>{
 const n=100,side=sign=>Array.from({length:n+1},(_,i)=>{
  const t=i/n,a=phase+t*1.15*TAU,r=11+31*t+sign*2.6;
  return P(50,50,r,a);
 });
 return [...side(1),...side(-1).reverse()];
};
// Ribbon curves via narrow offsets in x, retaining a single simple polygon.
const verticalRibbon=(cx,phase,amp=6,width=5)=>{
 const n=60,pts=Array.from({length:n+1},(_,i)=>{const t=i/n;return[cx+amp*Math.sin(t*TAU+phase),7+86*t]});
 return [...pts.map(([x,y])=>[x-width/2,y]),...pts.slice().reverse().map(([x,y])=>[x+width/2,y])];
};
// Pointed petal with a curved spine; independent side contours around it.
function bowedPetal(x0,y0,x1,y1,width,bow=0,n=20){
 const dx=x1-x0,dy=y1-y0,L=Math.hypot(dx,dy),nx=-dy/L,ny=dx/L;
 const edge=(sgn)=>Array.from({length:n+1},(_,i)=>{const t=i/n,u=Math.sin(PI*t),v=bow*u+sgn*width*u;
 return[x0+dx*t+nx*v,y0+dy*t+ny*v]});
 return [...edge(1),...edge(-1).reverse().slice(1,-1)];
}
const roundedBlock=(x,y,r,n=36)=>Array.from({length:n},(_,i)=>{
 const a=i*TAU/n;return[x+r*Math.sign(Math.cos(a))*Math.pow(Math.abs(Math.cos(a)),.55),y+r*Math.sign(Math.sin(a))*Math.pow(Math.abs(Math.sin(a)),.55)]
});
const rotate=(pts,a,cx=50,cy=80)=>pts.map(([x,y])=>[cx+(x-cx)*Math.cos(a)-(y-cy)*Math.sin(a),cy+(x-cx)*Math.sin(a)+(y-cy)*Math.cos(a)]);
const F={
 'flow-twinspiral':shape('Twin flowing spiral bands',[spiralBand(0),spiralBand(PI)]),
 'flow-ginkgo':shape('Curved ginkgo leaf fan',[
  ...[-2,-1,0,1,2].map(i=>rotate(bowedPetal(50,62,50,Math.abs(i)===2?30:12,4.7,i*1.5),i*PI/6)),
  bowedPetal(50,93,50,73,2.8,0)
 ]),
 'flow-dragonfly':shape('Dragonfly with sweeping wings',[
  ellipse(50,49,3.8,32,48),ellipse(50,8,4,4,24),
  bowedPetal(42,32,7,12,6,8),bowedPetal(58,32,93,12,6,-8),
  bowedPetal(40,44,8,66,7,-8),bowedPetal(60,44,92,66,7,8)
 ]),
 'flow-kelp':shape('Three swaying water ribbons',[
  verticalRibbon(21,0,7,5.5),verticalRibbon(50,PI,8,5.5),verticalRibbon(79,0,7,5.5)
 ]),
 'flow-terrace':shape('Modernist semicircle terraces',[
  polarBand(50,53,43,34,PI,TAU),polarBand(50,53,25,16,PI,TAU),
  ellipse(50,47,6,6,32),rect(8,64,92,72),rect(20,81,80,89)
 ]),
 'flow-rain':shape('Rain and segmented cloud windows',[
  polarBand(25,42,19,12,PI,TAU),polarBand(70,42,21,14,PI,TAU),
  ...[21,50,79].map((x,i)=>bowedPetal(x,57+i%2*6,x,88+i%2*3,5.5,0))
 ]),
 'flow-pebbles':shape('Asymmetric pebble mosaic',[
  ellipse(20,18,15,9,40,-.35),ellipse(52,18,10,13,40,.24),ellipse(81,19,13,8,40,-.2),
  ellipse(19,47,12,15,40,.3),ellipse(50,47,16,10,48,-.25),ellipse(80,47,10,15,40,.38),
  ellipse(22,80,14,10,40,-.45),ellipse(52,80,9,15,40,.1),ellipse(82,79,12,9,40,.4)
 ]),
 'flow-woven':shape('Alternating rounded tile mosaic',[
  ...Array.from({length:4},(_,r)=>Array.from({length:4},(_,c)=>{
    const x=14+c*24,y=14+r*24;return (r+c)%2?ellipse(x,y,9,9,32):roundedBlock(x,y,9)
  })).flat()
 ]),
};
export const FLOW_MOTIFS=Object.freeze(F);

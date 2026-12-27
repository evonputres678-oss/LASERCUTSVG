// Saleem Studio geometry collection — original compositions using editable
// project generators. [sectionId, basePresetId, id, title, overrides].
// Every preset starts from our own geometry instead of traced/reference artwork.
export const PATTERN_WAVE = [
  // Radial designs — use different repeated shapes, densities, outer rings,
  // centre compositions and machining operations, not just different words.
  ['more','mo-dove','wp3-coaster-sunburst','Sunburst star coaster',{manD:105,manCount:12,manMotif:'star',manCentre:'sun',manHow:'engrave',manRing2:'band',manHole:false}],
  ['more','mo-dove','wp3-coaster-botanical','Botanical wreath coaster',{manD:100,manCount:7,manMotif:'leafbranch',manCentre:'flower',manHow:'engrave',manRing2:'none',manHole:false}],
  ['more','mo-dove','wp3-coaster-winter','Snow crystal rosette coaster',{manD:110,manCount:6,manMotif:'snowflake',manCentre:'star',manHow:'engrave',manRing2:'small',manHole:false}],
  ['ramadan','ra-mandala','wp3-coaster-geometric','Eight-point rosette coaster',{manD:108,manCount:6,manMotif:'islamicstar',manCentre:'islamicstar',manHow:'engrave',manRing2:'band',manHole:false}],
  ['more','mo-dove','wp3-hanging-star-window','Star-window hanging medallion',{manD:185,manCount:9,manMotif:'star',manCentre:'heart',manHow:'cut',manRing2:'dots',manHole:true}],
  ['ramadan','ra-mandala','wp3-hanging-night-sky','Moon and twelve star windows',{manD:210,manCount:12,manMotif:'star',manCentre:'crescent',manHow:'cut',manRing2:'band',manHole:true}],
  ['more','mo-dove','wp3-plaque-spring','Tulip ring spring wall plaque',{manD:195,manCount:9,manMotif:'tulip',manCentre:'flower',manHow:'engrave',manRing2:'small',manHole:true}],
  ['more','mo-dove','wp3-trivet-garden','Garden rosette table mat',{manD:160,manCount:10,manMotif:'flower',manCentre:'leafbranch',manHow:'engrave',manRing2:'dots',manHole:false}],
  // Functional ornamental cut-through panels; no structural load claim.
  ['mech','mc-hex','wp3-panel-hex','Wide honeycomb decorative panel',{mcW:250,mcH:140,mcPattern:'hex',mcZone:'full',mcL:25,mcGap:4,mcPitch:5}],
  ['mech','mc-diamond','wp3-panel-diamonds','Diamond-window decorative screen',{mcW:230,mcH:165,mcPattern:'diamond',mcZone:'full',mcL:22,mcGap:6,mcPitch:8}],
  ['mech','mc-hex','wp3-panel-ovals','Staggered oval-window panel',{mcW:190,mcH:130,mcPattern:'oval',mcZone:'full',mcL:16,mcGap:7,mcPitch:6}],
  ['mech','mc-wavy','wp3-hinge-wave-spine','Wave-cut notebook cover hinge',{mcW:280,mcH:190,mcPattern:'wavy',mcZone:'band',mcBand:36,mcL:24,mcGap:6,mcPitch:6}],
  ['mech','mc-straight','wp3-hinge-bands','Slim straight-cut portfolio hinge',{mcW:245,mcH:175,mcPattern:'straight',mcZone:'band',mcBand:25,mcL:22,mcGap:5,mcPitch:3.5}],
  // Three-dimensional stacked contours and interlocking lattices.
  ['flat3d','sk-star-steps','wp3-stack-hex-steps','Stepped hexagon geometric sculpture',{stShape:'hexagon',stProfile:'steps',stLayers:12,stSize:120,stWall:7,stTop:'',stPins:false,stGuides:true,stNumbers:true}],
  ['flat3d','sk-flower-dome','wp3-stack-circle-dome','Layered circular dome paperweight',{stShape:'circle',stProfile:'dome',stLayers:12,stSize:96,stWall:8,stTop:'',stPins:false,stGuides:true,stNumbers:true}],
  ['flat3d','sk-star-steps','wp3-stack-star-cone','Tapered star layer sculpture',{stShape:'star',stProfile:'cone',stLayers:11,stSize:160,stWall:7,stTop:'',stPins:false,stGuides:true,stNumbers:true}],
  ['flat3d','sk-flower-dome','wp3-stack-flower-steps','Terraced flower layer sculpture',{stShape:'flower',stProfile:'steps',stLayers:15,stSize:135,stWall:8,stTop:'',stPins:false,stGuides:true,stNumbers:true}],
  ['flat3d','sk-vase','wp3-stack-hex-vase','Hexagonal stacked vase for dry flowers',{stShape:'hexagon',stProfile:'vase',stLayers:18,stSize:145,stWall:12,stTop:'',stPins:false,stGuides:true,stNumbers:true}],
  ['flat3d','sk-star-steps','wp3-stack-moon-block','Thick crescent moon silhouette',{stShape:'crescent',stProfile:'straight',stLayers:7,stSize:150,stWall:8,stTop:'',stPins:false,stGuides:true,stNumbers:true}],
  ['flat3d','wg-dome','wp3-waffle-low-dome','Low slotted lattice dome',{wgForm:'dome',wgSize:230,wgHeight:70,wgCount:6,wgCount2:9}],
  ['flat3d','wg-pyramid','wp3-waffle-pyramid','Fine-grid slotted pyramid sculpture',{wgForm:'pyramid',wgSize:210,wgHeight:175,wgCount:9,wgCount2:9}],
  // Geometric motifs within solid one-piece hanging silhouettes.
  ['christmas','xo-bauble','wp3-orn-hex-snow','Hexagonal snow crystal ornament',{ornShape:'hexagon',ornMotif:'snowflake',ornMotifHow:'engrave',ornW:100,ornCount:1,ornHole:true,projText1:'',projText2:''}],
  ['christmas','xo-bauble','wp3-orn-star-sun','Sun-window star ornament',{ornShape:'star',ornMotif:'sun',ornMotifHow:'cut',ornW:130,ornCount:1,ornHole:true,projText1:'',projText2:''}],
  ['more','mo-newroz','wp3-orn-round-crescent','Scalloped crescent hanging ornament',{ornShape:'scalloped',ornMotif:'crescent',ornMotifHow:'cut',ornW:115,ornCount:1,ornHole:true,projText1:'',projText2:''}],
  ['more','mo-newroz','wp3-orn-leaf-arch','Arched leafy pattern ornament',{ornShape:'arch',ornMotif:'leafbranch',ornMotifHow:'engrave',ornW:125,ornCount:1,ornHole:true,projText1:'',projText2:''}],
  // Clocks — alternate numeral geometries, face widths and clean cut-outs.
  ['pclock','pa-c-scroll','wp3-clock-scroll-roman','Scrollwork wall clock with Roman numerals',{paSize:320,paNums:'roman',paFont:'alfa',paWords:''}],
  ['pclock','pa-c-peony','wp3-clock-floral-four','Peony wall clock with four numerals',{paSize:270,paNums:'four',paFont:'alfa',paWords:''}],
  ['pclock','pa-c-tree','wp3-clock-tree-eastern','Tree of life clock with Arabic-Indic numerals',{paSize:335,paNums:'eastern',paFont:'alfa',paWords:''}],
];

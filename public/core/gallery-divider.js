// Six original measured drawer configurations; customize all five dimensions/counts.
const d=(id,title,shape,w,depth,h,cols,rows,widthNames,depthNames,font='poppins')=>({id:'wg6-'+id,title,set:{project:'workshop',wkKind:'drawerdivider',wkShape:shape,wkSize:w,wkDrawerDepth:depth,wkDrawerHeight:h,wkCount:cols,wkDrawerRows:rows,wkLine1:widthNames,wkLine2:depthNames,wkList:'',wkFont:font,wkFont2:font}});
export const DIVIDER_ITEMS=[
 d('sewing','Measured sewing notions drawer grid','dividerequal',240,200,38,5,4,'Buttons, Clips, Thread','Pins, Lace, Ribbon, Bobbins'),
 d('office','Wide-front stationery drawer divider kit','dividerwidefront',300,250,50,4,3,'Pens & paper, Desk tools','Notes, Clips, USB'),
 d('beads','Equal-cell craft beads and findings organizer','dividerequal',200,180,30,5,5,'Glass, Wood, Metal, Stone','Blue, Green, Gold, Silver'),
 d('ribbon','Drawer dividers with a wider ribbon column','dividerwideleft',270,220,55,4,4,'Ribbon, Fabric, Tags','Wide rolls, Trim, Thread'),
 d('arabic','Arabic craft drawer grid with engraved divider names','dividerwidefront',280,220,42,4,3,'هدايا، أعمال يدوية','ورق، أشرطة، خرز','naskh'),
 d('workshop','Compact workshop sample drawer dividers','dividerequal',170,150,45,3,3,'Finishes, Samples','Prototypes, Offcuts'),
];

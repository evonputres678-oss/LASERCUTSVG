// Five editable original hand-weaving project kits.
const g=(id,title,shape,size,count,line1,line2,font='cinzel',font2='poppins')=>({id:'wg7-'+id,title,set:{project:'workshop',wkKind:'handloom',wkShape:shape,wkSize:size,wkCount:count,wkLine1:line1,wkLine2:line2,wkList:'',wkFont:font,wkFont2:font2}});
export const LOOM_ITEMS=[
 g('coaster','Square hand loom for little woven coasters','loomsquare',175,16,'Little weaver','Made by hand'),
 g('bookmark','Tall hand weaving kit for bookmarks','loomportrait',145,12,'Paper & yarn','Weave a story'),
 g('chunky','Wide weaving frame for chunky yarn samples','loomchunky',220,14,'Fiber studio','Soft textures'),
 g('sampler','Fine yarn square swatch weaving kit','loomsquare',225,24,'Color study','Texture sampler'),
 g('arabic','Arabic personalized hand weaving craft kit','loomportrait',180,18,'ركن النسيج','صنع بحب','naskh','naskh'),
];

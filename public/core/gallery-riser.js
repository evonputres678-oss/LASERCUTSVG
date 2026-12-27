// Seven representative ready-to-edit original dimensional display presets.
const g=(id,title,shape,size,count,heading,detail,list,font='cinzel',font2='poppins')=>({id:'wg5-'+id,title,set:{project:'workshop',wkKind:'tierdisplay',wkShape:shape,wkSize:size,wkCount:count,wkLine1:heading,wkLine2:detail,wkList:list,wkFont:font,wkFont2:font2}});
export const RISER_ITEMS=[
 g('cards','Three-tier handmade stationery market display','risercards',230,3,'Paper & ink','Handmade cards','Postcards, Greeting cards, Art prints'),
 g('mini','Four-level miniature collection riser','risermini',205,4,'Tiny treasures','Collectibles','Series 1, Series 2, Series 3, Series 4'),
 g('soap','Two-level stand for light handmade soap packages','risergoods',250,2,'Botanical','Handmade soaps','Lavender, Citrus'),
 g('sticker','Compact two-tier sticker and pin display','risercards',155,2,'Little studio','Made by hand','Stickers, Pins'),
 g('market','Four-tier gift shop countertop display','risergoods',270,4,'Market finds','Thoughtful little gifts','Mini gifts, Key tags, Crafts, New arrivals'),
 g('arabic','Arabic craft market display with shelf labels','risercards',240,3,'ركن الحرف','صنع بحب','بطاقات، هدايا، أعمال يدوية','naskh','naskh'),
 g('desk','Three-level workshop parts and sample display','risermini',180,3,'','','Samples, Finishes, Prototypes'),
];

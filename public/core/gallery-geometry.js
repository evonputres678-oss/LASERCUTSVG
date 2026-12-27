// Original practical craft-display examples; every preset regenerates editable geometry.
const g=(id,title,kind,shape,size,count,line1,line2,list='',font='cinzel',font2='poppins')=>({id:'wg3-'+id,title,set:{project:'workshop',wkKind:kind,wkShape:shape,wkSize:size,wkCount:count,wkLine1:line1,wkLine2:line2,wkList:list,wkFont:font,wkFont2:font2}});
export const GEOMETRY_ITEMS = [
  g('peg-market','Market display pegboard with removable hooks','pegdisplay','pegwall',240,9,'Maker Market','Handmade jewelry'),
  g('peg-counter','Countertop pegboard for jewelry and key rings','pegdisplay','pegdesk',180,6,'Little Treasures','Handmade with care'),
  g('peg-craft','Desk pegboard for ribbons and light accessories','pegdisplay','pegdesk',220,8,'Craft Corner','Create something'),
  g('peg-ar','Arabic maker pegboard for handmade accessories','pegdisplay','pegwall',260,12,'ركن الحرف','إكسسوارات يدوية','','naskh','naskh'),
  g('rail-kitchen','Reusable pantry label rails with six inserts','labelrail','railwall',110,2,'Pantry','','Flour, Sugar, Rice, Salt, Tea, Coffee'),
  g('rail-cafe','Counter label holder with interchangeable menu cards','labelrail','raildesk',110,1,'Today','Freshly prepared','Coffee, Tea, Cocoa, Seasonal'),
  g('rail-shop','Workshop drawer label holders with swappable cards','labelrail','railwall',94,3,'Workshop','','Screws, Washers, Nuts, Bolts, Dowels, Hooks'),
  g('rail-ar','Arabic desk sign with interchangeable name cards','labelrail','raildesk',135,1,'مرحباً','أهلاً وسهلاً','سليم، نور، سارة','naskh','naskh'),
];

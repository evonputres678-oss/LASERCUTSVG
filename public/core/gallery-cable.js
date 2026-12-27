// Editable, original workbench cable organization kits. Labels are examples.
const g=(id,title,shape,size,count,heading,detail,list,font='poppins',font2='cinzel')=>({id:'wg4-'+id,title,set:{project:'workshop',wkKind:'cablekit',wkShape:shape,wkSize:size,wkCount:count,wkLine1:heading,wkLine2:detail,wkList:list,wkFont:font,wkFont2:font2}});
export const CABLE_ITEMS=[
  g('desk','Desktop data cable comb with personalized tags','cabledesk',6,5,'Cable station','Desk setup','USB-C, Audio, Camera, Printer, Tablet'),
  g('studio','Creative studio cable organizer with six tags','cabledesk',8,6,'Studio desk','Studio','Mic, Camera, Tablet, MIDI, USB, Audio'),
  g('wall','Wall-mounted data cable comb with eight tags','cablewall',9,8,'Workstation','','USB-C, USB-A, HDMI, Display, Camera, Audio, MIDI, Tablet'),
  g('arabic','Arabic cable comb and matching desk tags','cabledesk',6,4,'ركن المكتب','المكتب','حاسوب، كاميرا، لوح، صوت','naskh','naskh'),
  g('tags','Reusable camera and audio cable identifier tags','cabletags',6,6,'','Production kit','CAM 1, CAM 2, MIC 1, MIC 2, Audio, Monitor'),
  g('tags-color','Personalized craft desk data cable tags','cabletags',5,5,'','Craft desk','Photo, Label, Plotter, Tablet, USB'),
  g('compact','Compact three-channel data cable station','cabledesk',4,3,'Mini desk','','Mouse, Tablet, USB'),
];

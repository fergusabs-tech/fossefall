export const SEMI_PROFILE={kind:'semi',width:2.55,wheelbase:4.2,front:1.4,truckRear:1.2,hitch:0,drawbar:0,trailerWB:8.15,trailerFront:1.6,trailerRear:3.75,cabRear:2,height:4,groundClearance:.35,verticalMargin:.1,maxSteer:40,maxArticulation:70,clearance:.5};
export const VEHICLE_SOURCE='https://www.vegvesen.no/fag/publikasjoner/handboker/vegnormalene/n100/vedlegg-til-n100/';
export function roadWorkingValues(v,chosenRadius=15){
 const rad=Math.PI/180,semi=v.kind==='semi',steerRadius=v.wheelbase/Math.tan(v.maxSteer*rad);
 // Constant-turn estimates at the truck rear axle. Semi front corners
 // project f*cos(a)+w/2*sin(a) towards the cab at articulation a.
 let a=v.maxArticulation*rad,impossible=false;
 if(semi){
  const front=v.trailerFront,half=v.width/2,limit=v.cabRear+v.hitch;
  if(limit<=front)impossible=true;
  else if(limit<Math.hypot(front,half))a=Math.min(a,Math.atan2(half,front)-Math.acos(limit/Math.hypot(front,half)));
 }
 const hitchRadius=((semi?v.trailerWB:v.drawbar)+v.hitch*Math.cos(a))/Math.sin(a);
 const trailerRadius=semi?0:Math.sqrt(Math.max(0,(v.trailerWB/Math.sin(a))**2+v.drawbar**2-v.hitch**2));
 const required=Math.max(15,steerRadius+2,Math.ceil((Math.max(hitchRadius,trailerRadius)+.35)*2)/2);
 const radius=Math.max(chosenRadius,Math.min(50,required));
 const rearRadius=Math.sqrt(Math.max(0,radius*radius-v.trailerWB*v.trailerWB-(semi?0:v.drawbar*v.drawbar)+v.hitch*v.hitch));
 const inward=radius-rearRadius+v.width/2+v.clearance;
 const outer=Math.hypot(radius+v.width/2,v.wheelbase+v.front)-radius+v.clearance;
 const width=Math.ceil(Math.max(6.7,2*(Math.max(inward,outer)+.055))*2)/2;
 return {radius,width:Math.min(15,width),unresolved:impossible||required>50||width>15};
}
export function vehicleProfileControl(v){return `<label class="field">Dimensjonerende kjøretøy<select id="vehicle-profile"><option value="semi" ${v.kind==='semi'?'selected':''}>Semitrailer · 17,5 m arbeidsprofil</option><option value="vt22" ${v.kind!=='semi'?'selected':''}>Vogntog med slepvogn · 22 m</option></select></label>`;}

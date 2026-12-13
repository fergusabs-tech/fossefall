// Local building axes. The glazed entrance faces the visitor parking strip.
export function arrivalParts(a){
 if(!a?.placed)return [];
 const {w,d,levels,gap}=a,e=3.6*levels,roof=Math.atan2(2,d/2),parts=[];
 function part(name,x,y,z,b,l,h,color,tilt=0){parts.push({name,x,y,z,b,l,h,color,tilt});}
 const pine='#b78a57',slate='#384b53',glass='#759ba8',base='#bcb9ac',blue='#244a65';
 part('Granittsokkel',0,0,.18,w+.25,d+.25,.36,base);
 part('Administrasjon og besøk',0,0,e/2+.18,w,d,e-.36,pine);
 for(let j=0;j<levels;j++){
  const yy=1.9+j*3.6;
  for(const side of [-1,1]){
   part('Vindu',0,side*(d/2+.03),yy,w-.5,.09,j===0&&side===-1?2.8:1.8,glass);
   const count=Math.ceil(w/1.35);
   for(let k=0;k<=count;k++)part('Tresøyle',-w/2+.18+(w-.36)*k/count,side*(d/2+.11),yy,.14,.2,3.1,pine);
  }
 }
 for(let i=0;i<16;i++){
  const y=(i+.5)/16*d-d/2,h=2*(1-2*Math.abs(y)/d);
  part('Gavl',0,y,e+h/2,w,d/16+.01,h,pine);
 }
 for(const side of [-1,1])part('Skifertak',0,side*(d/4+.16),e+1-.16*Math.tan(roof),w+.9,(d/2+.38)/Math.cos(roof),.18,slate,side*roof);
 part('Inngangsparti',0,-d/2-.18,1.7,2.4,.14,2.85,blue);
 part('Glassdør',0,-d/2-.27,1.58,1.85,.07,2.46,glass);
 part('Inngangstak',0,-d/2-.88,3.13,4,1.8,.19,blue);
 if(a.walk){
  const dx=a.walk.x-a.x,dy=a.walk.y-a.y,c=Math.cos(a.angle),s=Math.sin(a.angle);
  part('Gangforbindelse',dx*c+dy*s,-dx*s+dy*c,.11,gap,2.4,.22,base);
  parts.at(-1).yaw=a.angle-a.walk.angle;
 }else if(gap>0)part('Gangforbindelse',0,-(d+gap)/2,.11,2.4,gap,.22,base);
 return parts;
}

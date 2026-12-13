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

// Setesdal, mesh 132, labelled "technical building" on the plan. Coordinates
// in metres after removing the site rotation and centring the footprint.
const technicalPoints=[[17.249,7.91,6.61],[-17.251,7.91,5.192],[-17.251,7.91,6.61],[-15.833,7.91,5.192],[-10.882,7.91,5.191],[-8.047,7.91,5.19],[-4.513,7.91,5.189],[-1.678,7.91,5.189],[1.676,7.91,5.196],[4.511,7.91,5.196],[8.045,7.91,5.195],[10.88,7.91,5.194],[17.249,7.91,5.192],[10.88,6.575,5.194],[17.249,4,5.192],[10.88,4,5.194],[-15.833,4,5.192],[-17.251,4,5.192],[4.511,6.575,5.196],[8.045,4,5.195],[4.511,4,5.196],[8.045,6.575,5.195],[-17.245,4,-6.615],[17.255,0,-6.615],[-17.245,0,-6.615],[17.255,4,-6.615],[8.051,6.575,-3.096],[10.887,4,-3.096],[8.051,4,-3.096],[10.887,6.575,-3.096],[1.683,6.575,-3.094],[4.518,4,-3.095],[1.683,4,-3.094],[4.518,6.575,-3.095],[1.676,4,5.196],[1.676,6.575,5.196],[-8.04,4,-3.1],[-8.047,6.575,5.19],[-8.047,4,5.19],[-8.04,6.575,-3.1],[-10.876,6.575,-3.1],[-10.876,4,-3.1],[-10.882,4,5.191],[-10.882,6.575,5.191],[-4.507,6.575,-3.101],[-1.671,4,-3.102],[-4.507,4,-3.101],[-1.671,6.575,-3.102],[-4.513,4,5.189],[-4.513,6.575,5.189],[-1.678,6.575,5.189],[-1.678,4,5.189],[17.249,0,6.61],[-17.251,0,6.61]];
const technicalIndices=[0,1,2,1,0,3,3,0,4,4,0,5,5,0,6,6,0,7,7,0,8,8,0,9,9,0,10,10,0,11,11,0,12,13,14,15,14,13,12,12,13,11,1,16,17,16,1,3,18,19,20,19,18,21,21,18,9,21,9,10,22,23,24,23,22,25,26,27,28,27,26,29,30,31,32,31,30,33,30,34,35,34,30,32,36,37,38,37,36,39,31,18,20,18,31,33,26,19,21,19,26,28,40,36,41,36,40,39,40,42,43,42,40,41,44,45,46,45,44,47,44,48,49,48,44,46,45,50,51,50,45,47,6,50,49,50,6,7,37,40,43,40,37,39,4,37,43,37,4,5,50,44,49,44,50,47,10,13,21,13,10,11,18,30,35,30,18,33,13,26,21,26,13,29,8,18,35,18,8,9,24,52,53,52,24,23,48,36,38,34,45,51,19,31,20,14,27,15,16,22,17,22,16,41,22,41,25,41,16,42,25,41,36,25,36,46,46,36,48,25,46,45,25,45,32,32,45,34,25,32,31,25,31,28,28,31,19,25,28,27,25,27,14,3,42,16,42,3,43,43,3,4,50,34,51,34,50,35,35,50,7,35,7,8,37,48,38,48,37,49,49,37,6,6,37,5,27,13,15,13,27,29,0,53,52,53,0,2,52,14,0,14,52,23,14,23,25,12,0,14,1,53,2,53,1,17,53,17,24,24,17,22];
export function driftParts(b){
 if(!b?.placed)return [];
 const parts=[{name:'Driftsbygg · Setesdal',vertices:technicalIndices.flatMap(i=>technicalPoints[i]),color:'#788d92'}];
 // Concept facade details. Local −Y faces the maintenance apron.
 const part=(name,x,y,z,w,d,h,color)=>parts.push({name,x,y,z,b:w,l:d,h,color,tilt:0});
 part('Granittsokkel',0,0,.12,34.74,13.47,.24,'#626963');
 part('Teknisk fasade',0,-6.66,2.08,34.5,.1,3.76,'#425964');
 for(let i=0;i<35;i++)part('Trespile',i-17,-6.75,2.06,.11,.16,3.7,'#c59e71');
 for(const x of [-8.9,-2.6,3.6,9.95]){
  part('Ventilasjonsfelt',x,-6.87,2.16,2.7,.1,1.9,'#243d47');
  for(let k=0;k<7;k++)part('Rist',x,-6.94,1.38+k*.26,2.68,.08,.07,'#819296');
 }
 part('Serviceport',-14.12,-6.88,1.91,4.35,.2,3.55,'#264b66');
 for(let k=0;k<7;k++)part('Portledd',-14.12,-7,.53+k*.44,4.2,.05,.035,'#7999ac');
 part('Personaldør',14.3,-6.89,1.4,1.5,.22,2.6,'#214d6c');
 part('Overdekning',14.3,-7.32,2.84,2.8,1.55,.15,'#40535a');
 return parts;
}

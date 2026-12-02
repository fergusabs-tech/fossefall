import {alongPath,pathLength,distance} from './geo.mjs';
import {platePair} from './plate-snap.mjs';
export function layoutOnGuide(points,shapes,gap=0,offset=0){
 const path=(points||[]).filter((p,i,ps)=>!i||distance(p,ps[i-1])>.001),length=path.length>1?pathLength(path):0,units=[];
 const width=u=>u.pad?.w||u.envelopeW||u.w||1,minimum=shapes.reduce((n,u)=>n+width(u),0)+Math.max(0,shapes.length-1)*gap;
 const pose=(shape,at)=>{const w=width(shape),p=alongPath(path,at),a=alongPath(path,Math.max(0,at-w/2)),b=alongPath(path,Math.min(length,at+w/2)),angle=Math.atan2(b.y-a.y,b.x-a.x),c=Math.cos(angle),sn=Math.sin(angle),pad=shape.pad||{x:0,y:0};return {...shape,x:p.x-sn*offset-(pad.x||0)*c+(pad.y||0)*sn,y:p.y+c*offset-(pad.x||0)*sn-(pad.y||0)*c,angle,level:0,guideAt:at};};
 if(path.length<2)return {units,fits:false,length,requiredLength:minimum};
 let at=0;for(let i=0;i<shapes.length;i++){const shape=shapes[i],w=width(shape);at=i?units.at(-1).guideAt+(width(shapes[i-1])+w)/2+gap:w/2;let candidate;
  for(;at+w/2<=length+1e-7;at+=.5){candidate=pose(shape,at);if(units.every(u=>{const f=platePair(candidate,u);return !f.overlap&&f.distance>=gap-1e-5;}))break;candidate=null;}
  if(!candidate||at+w/2>length+1e-7)return {units,fits:false,length,requiredLength:Math.max(minimum,at+w/2+shapes.slice(i+1).reduce((n,u)=>n+width(u)+gap,0))};units.push(candidate);
 }
 return {units,fits:true,length,requiredLength:units.at(-1)?.guideAt+width(shapes.at(-1))/2||0};
}

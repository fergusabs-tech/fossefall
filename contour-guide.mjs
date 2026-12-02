// V0.18: Føringslinje langs høydekurve. Sporer kurven gjennom et startpunkt i begge retninger
// (2 m steg, Newton-korreksjon tilbake til kotehøyden) innen terrenggrunnlag og teig.
import {elevation} from './engine.mjs';
import {inPolygons,distance,pathLength} from './geo.mjs';
const grad=(p,s,t,h=1)=>{const zx1=elevation(p.x+h,p.y,s,t),zx0=elevation(p.x-h,p.y,s,t),zy1=elevation(p.x,p.y+h,s,t),zy0=elevation(p.x,p.y-h,s,t);if([zx1,zx0,zy1,zy0].some(v=>v==null))return null;return {x:(zx1-zx0)/(2*h),y:(zy1-zy0)/(2*h)};};
function trace(start,z0,dir,s,t,inside,maxLen,step=2){
 const out=[];let p={...start},prev=null,len=0;
 for(let k=0;k<5000&&len<maxLen;k++){const g=grad(p,s,t);if(!g)break;const gl=Math.hypot(g.x,g.y);if(gl<.002)break;let d={x:-g.y/gl*dir,y:g.x/gl*dir};if(prev&&d.x*prev.x+d.y*prev.y<0)d={x:-d.x,y:-d.y};
  let q={x:p.x+d.x*step,y:p.y+d.y*step};for(let i=0;i<3;i++){const z=elevation(q.x,q.y,s,t),gq=grad(q,s,t);if(z==null||!gq)return out;const g2=gq.x*gq.x+gq.y*gq.y;if(g2<1e-6)break;q={x:q.x-(z-z0)*gq.x/g2,y:q.y-(z-z0)*gq.y/g2};}
  if(!inside(q))break;const seg=distance(p,q);if(seg<.2)break;len+=seg;prev={x:(q.x-p.x)/seg,y:(q.y-p.y)/seg};p=q;out.push(q);
  if(out.length>20&&distance(q,start)<step*1.5)break;}
 return out;
}
function resample(path,every=5){if(path.length<2)return path;const total=pathLength(path),n=Math.max(2,Math.min(200,Math.round(total/every)+1)),out=[];let i=0,acc=0;for(let k=0;k<n;k++){const target=total*k/(n-1);while(i<path.length-2&&acc+distance(path[i],path[i+1])<target){acc+=distance(path[i],path[i+1]);i++;}const seg=distance(path[i],path[i+1])||1,a=Math.min(1,Math.max(0,(target-acc)/seg));out.push({x:path[i].x+(path[i+1].x-path[i].x)*a,y:path[i].y+(path[i+1].y-path[i].y)*a});}return out;}
export function contourGuide(center,s,t,site,needLength,margin=6){
 const z0=elevation(center.x,center.y,s,t);if(z0==null)return {ok:false,reason:'Høydedata mangler i startpunktet.'};
 const g=grad(center,s,t);if(!g||Math.hypot(g.x,g.y)<.005)return {ok:false,reason:'Terrenget er nesten flatt her. Tegn linjen selv med «Plasser etter egen linje».'};
 const parcel=site?.polygons?.length?site.polygons:null,inside=p=>!parcel||inPolygons(p,parcel),want=needLength*1.12+2*margin+20;
 let a=trace(center,z0,1,s,t,inside,want/2),b=trace(center,z0,-1,s,t,inside,want/2);
 const la=a.length?pathLength([center,...a]):0,lb=b.length?pathLength([center,...b]):0;
 if(la<want/2)b=trace(center,z0,-1,s,t,inside,want-la);else if(lb<want/2)a=trace(center,z0,1,s,t,inside,want-lb);
 const raw=[...b.reverse(),center,...a];if(raw.length<3)return {ok:false,reason:'Fant ingen høydekurve innenfor tomten fra dette punktet.',z0};
 const path=resample(raw,5);return {ok:true,path,z0,length:pathLength(path)};
}

import {rect,polygonHit,rotate} from './spatial.mjs';
import {segmentDistance} from './geo.mjs';
import {padBox} from './footprint.mjs';
export const rotate15=(degrees,direction=1)=>((degrees+direction*15+180)%360+360)%360-180;
export const verticalOverlap=(a,b)=>Math.min((a.z||0)+a.h,(b.z||0)+b.h)-Math.max(a.z||0,b.z||0)>1e-6;
export function arrangeModule(m,siblings,referenceId,gap=1,stack=false){
 const ref=siblings.find(q=>q.id===referenceId)||[...siblings].sort((a,b)=>Math.hypot(m.x-a.x,m.y-a.y)-Math.hypot(m.x-b.x,m.y-b.y))[0];if(!ref)return null;
 if(stack)return {x:ref.x,y:ref.y,z:(ref.z||0)+ref.h+.3,angle:ref.angle*180/Math.PI};
 const options=[{x:(m.w+ref.w)/2+gap,y:0},{x:-(m.w+ref.w)/2-gap,y:0},{x:0,y:(m.d+ref.d)/2+gap},{x:0,y:-(m.d+ref.d)/2-gap}].map(p=>{const q=rotate(p,ref.angle);return {...m,x:ref.x+q.x,y:ref.y+q.y,z:ref.z||0,angle:ref.angle};}).filter(p=>!siblings.some(q=>verticalOverlap(p,q)&&polygonHit(rect(p,p.w,p.d),[[rect(q,q.w,q.d)]]))).sort((a,b)=>Math.hypot(m.x-a.x,m.y-a.y)-Math.hypot(m.x-b.x,m.y-b.y));
 const best=options[0];return best?{x:best.x,y:best.y,z:best.z,angle:best.angle*180/Math.PI}:null;
}
export function minimumSeparation(units){
 const rings=units.filter(u=>!u.level).map(u=>{const p=padBox(u);return rect(p,p.w,p.d);});let min=Infinity;
 for(let i=0;i<rings.length;i++)for(let j=i+1;j<rings.length;j++){const a=rings[i],b=rings[j];if(polygonHit(a,[[b]]))return 0;for(const [p,q]of [[a,b],[b,a]])for(const v of p)for(let k=0;k<q.length;k++)min=Math.min(min,segmentDistance(v,q[k],q[(k+1)%q.length]));}return Number.isFinite(min)?min:null;
}

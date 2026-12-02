import {distance,segmentDistance,localPolygons,samplePath} from './geo.mjs';
import {rect,polygonHit} from './spatial.mjs';
import {prepareRegion,containedPolygon} from './polygon-check.mjs';
import {cleanLoop,roundLoop,roundedHull} from './roads.mjs';
const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
const crosses=(a,b,c,d)=>cross(a,b,c)*cross(a,b,d)<-1e-8&&cross(c,d,a)*cross(c,d,b)<-1e-8;
export function simplifyLoop(points,tolerance=20,allowed=()=>true){
 const nodes=cleanLoop(points).slice(0,-1).map(p=>({p,after:[]}));if(tolerance<=0)return cleanLoop(points);
 let changed=true;while(changed&&nodes.length>3){changed=false;const candidates=nodes.map((n,i)=>({i,error:segmentDistance(n.p,nodes[(i+nodes.length-1)%nodes.length].p,nodes[(i+1)%nodes.length].p)})).sort((a,b)=>a.error-b.error);
  for(const {i} of candidates){const prev=(i+nodes.length-1)%nodes.length,next=(i+1)%nodes.length,a=nodes[prev],b=nodes[i],c=nodes[next],chain=[...a.after,b.p,...b.after];if(chain.some(p=>segmentDistance(p,a.p,c.p)>tolerance)||!allowed(a.p,c.p))continue;
   if(nodes.some((n,j)=>j!==prev&&j!==i&&j!==next&&(j+1)%nodes.length!==prev&&crosses(a.p,c.p,n.p,nodes[(j+1)%nodes.length].p)))continue;
   a.after=chain;nodes.splice(i,1);changed=true;break;
  }
 }
 const out=nodes.map(n=>n.p);return [...out,{...out[0]}];
}
export function simplifyAlignment(raw,baseline,units,w,d,s,site,energy){
 const tolerance=s.roadSimplify??20;if(!tolerance)return {...baseline,simplified:false};
 const buildings=(site?.buildings?.features||[]).flatMap(f=>localPolygons(f.geometry,site.origin)),obstacles=[...units.map(u=>[rect(u,w+1,d+1,Math.max(s.clearance,s.civilGrading?s.padWorkOffset??6:0))]),...buildings,...(energy?[[rect({...energy,y:energy.y+3,angle:0},14,16)]]:[])],parcel=site?prepareRegion(site.polygons):null;
 const guard=s.boundaryGuard!==false&&parcel,extra=s.securityType==='none'?0:s.securityOffset+(s.serviceBays?s.bayWidth:0)+(s.securityType.toLowerCase().includes('berm')?s.securityWidth:1);
 const allowed=(a,b)=>{const len=distance(a,b);if(len<.01)return false;const pose={x:(a.x+b.x)/2,y:(a.y+b.y)/2,angle:Math.atan2(b.y-a.y,b.x-a.x)};if(obstacles.some(poly=>polygonHit(rect(pose,len,s.roadWidth),[poly])))return false;return !guard||containedPolygon(rect(pose,len,s.roadWidth+2*extra),parcel);};
 let best=baseline,bestScore=1e6*baseline.limited.length+raw.length;
 for(const amount of [tolerance,tolerance/2]){const points=simplifyLoop(raw,amount,allowed),candidate=roundLoop(points,s.turnRadius),score=1e6*candidate.limited.length+points.length;
  if(score>=bestScore||candidate.line.some((p,i)=>i&&!allowed(candidate.line[i-1],p)))continue;
  best={...candidate,simplified:true,originalCorners:raw.length-1,alignmentCorners:points.length-1,tolerance:amount};bestScore=score;
 }
 const outline=[...units.flatMap(u=>rect(u,w+1,d+1)),...(energy?rect({...energy,y:energy.y+3,angle:0},14,16):[])],wide=roundedHull(outline,Math.max(s.turnRadius,Math.max(s.clearance,s.civilGrading?s.padWorkOffset??6:0)+s.roadWidth/2+s.roadGap+.5));
 const length=line=>line.reduce((sum,p,i)=>sum+(i?distance(line[i-1],p):0),0);
 if(wide.line.length&&wide.line.every((p,i)=>!i||allowed(wide.line[i-1],p))&&(best.limited.length>0||length(wide.line)<length(best.line)))best={...wide,simplified:true,originalCorners:raw.length-1,alignmentCorners:0,tolerance,method:'outer-envelope'};
 return best;
}

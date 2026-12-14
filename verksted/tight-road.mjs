import {hull,cleanLoop,offsetLoop} from './roads.mjs';
import {rect} from './spatial.mjs';
import {distance,inRing,pathLength} from './geo.mjs';
import {minimumRadius} from './infrastructure.mjs';
import {roadWorkingValues} from './vehicle-profiles.mjs';

const shift=(p,t,d)=>({x:p.x+d*Math.cos(t),y:p.y+d*Math.sin(t)});
const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
const turn=t=>Math.atan2(Math.sin(t),Math.cos(t));
function arc(out,c,r,t,sweep){
 const n=Math.max(2,Math.ceil(Math.abs(sweep)*r/1.1));
 for(let j=0;j<=n;j++)out.push(shift(c,t+sweep*j/n,r));
}

// Exact segment-to-box clearance in the rotated reference frame of each pad.
// Liang-Barsky rejects crossings. Otherwise a closest pair includes an endpoint.
function separation(a,b,box){
 const {x,y,cos,sin,u,v}=box;
 const ax=(a.x-x)*cos+(a.y-y)*sin,ay=(a.y-y)*cos-(a.x-x)*sin;
 const dx=(b.x-a.x)*cos+(b.y-a.y)*sin,dy=(b.y-a.y)*cos-(b.x-a.x)*sin;
 const bx=ax+dx,by=ay+dy;
 const point=(p,q)=>Math.hypot(Math.max(0,Math.abs(p)-u),Math.max(0,Math.abs(q)-v));
 let best=Math.min(point(ax,ay),point(bx,by));
 const length2=dx*dx+dy*dy;
 if(!length2||!best)return best;
 let lo=0,hi=1;
 for(const [p,d,h] of [[ax,dx,u],[ay,dy,v]]){
  if(Math.abs(d)<1e-10){if(Math.abs(p)>h)hi=-1;continue;}
  const l=(-h-p)/d,r=(h-p)/d;
  lo=Math.max(lo,Math.min(l,r));hi=Math.min(hi,Math.max(l,r));
 }
 if(lo<=hi)return 0;
 for(const x of [-u,u])for(const y of [-v,v]){
  const f=((x-ax)*dx+(y-ay)*dy)/length2;
  if(f>0&&f<1)best=Math.min(best,Math.hypot(x-ax-f*dx,y-ay-f*dy));
 }
 return best;
}

function gapToBoxes(path,boxes,stop=0){
 let min=Infinity;
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],x0=Math.min(a.x,b.x),x1=Math.max(a.x,b.x),y0=Math.min(a.y,b.y),y1=Math.max(a.y,b.y);
  for(const q of boxes){
   if(q.x+q.ext+min<x0||q.x-q.ext-min>x1||q.y+q.ext+min<y0||q.y-q.ext-min>y1)continue;
   min=Math.min(min,separation(a,b,q));
   if(min<stop)return min;
  }
 }
 return min;
}

function simple(line){
 const cross=(a,b,p)=>(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);
 for(let i=1;i<line.length;i++)for(let j=i+2;j<line.length;j++){
  if(i===1&&j===line.length-1)continue;
  const a=line[i-1],b=line[i],c=line[j-1],d=line[j];
  if(Math.max(a.x,b.x)<Math.min(c.x,d.x)||Math.min(a.x,b.x)>Math.max(c.x,d.x)||
     Math.max(a.y,b.y)<Math.min(c.y,d.y)||Math.min(a.y,b.y)>Math.max(c.y,d.y))continue;
  if(cross(a,b,c)*cross(a,b,d)<=0&&cross(c,d,a)*cross(c,d,b)<=0)return false;
 }
 return true;
}

// At a recess, two tangent lines meet a reverse arc. The two outer arcs
// are extended by the same angle. No corner is trimmed to a smaller radius.
function recess(a,b,R,reverse,boxes,clearance,tolerance){
 const len=distance(a,b),t=angle(a,b),sum=R+reverse;
 if(len<Math.max(22,R*1.45))return 0;
 const minDepth=Math.max(1.5,tolerance/6);
 for(const degrees of [55,45,35,27,20,15,10,6]){
  const theta=degrees*Math.PI/180;
  const straight=(len/2-sum*Math.sin(theta))/Math.cos(theta);
  const depth=sum*(1-Math.cos(theta))+straight*Math.sin(theta);
  if(straight<1||depth<minDepth||depth>len*.32)continue;
  const c=shift(shift(a,t,len/2),t-Math.PI/2,sum-depth);
  const path=[shift(a,t-Math.PI/2+theta,R)];
  arc(path,c,reverse,t+Math.PI/2+theta,-2*theta);
  path.push(shift(b,t-Math.PI/2-theta,R));
  if(gapToBoxes(path,boxes,clearance)>=clearance)return {theta,path};
 }
 return 0;
}

// Merge adjoining tangents on the outside of the protected hull. Never cut
// through a pad to achieve a straight line. Ignore almost-collinear vertices.
function straightCore(points,tolerance){
 const corners=hull(points);
 const cross=(u,v)=>u.x*v.y-u.y*v.x,diff=(a,b)=>({x:a.x-b.x,y:a.y-b.y});
 const limit=Math.min(4,tolerance/10);
 for(let i=corners.length-1;i>=0&&corners.length>3;i--){
  const n=corners.length,a=corners[(i+n-1)%n],b=corners[i],c=corners[(i+1)%n];
  if(Math.abs(cross(diff(c,a),diff(b,a)))<1e-7*distance(a,c))corners.splice(i,1);
 }
 while(corners.length>4&&limit>0){
  const n=corners.length;let best;
  for(let i=0;i<n;i++){
   const a=corners[(i+n-1)%n],b=corners[i],c=corners[(i+1)%n],d=corners[(i+2)%n];
   const u=diff(b,a),v=diff(d,c),den=cross(u,v);
   if(den<=1e-7)continue;
   const k=cross(diff(c,b),v)/den,p={x:b.x+k*u.x,y:b.y+k*u.y};
   const h=Math.abs(cross(diff(p,b),diff(c,b)))/distance(b,c);
   const extra=distance(b,p)+distance(c,p)-distance(b,c);
   if(k<0||h>limit||extra>1.4)continue;
   if(!best||extra+h<best.cost)best={i,p,cost:extra+h};
  }
  if(!best)break;
  corners[best.i]=best.p;corners.splice((best.i+1)%n,1);
 }
 return corners;
}

export function tightRoad(pads,energy,generators,s){
 const work=roadWorkingValues(s.vehicle,s.turnRadius);
 const half=s.roadWidth/2,band=Math.max(s.clearance,s.civilGrading&&s.foundation==='slab'?s.padWorkOffset:0);
 const boxes=[...pads.map(p=>({...p,padSize:band})),
  ...(energy?[{...energy,y:energy.y+3,w:14,d:16,angle:0,padSize:s.clearance}]:[]),
  ...generators.map(g=>({...g,w:10,d:3,padSize:s.clearance}))].map(p=>{
   const u=p.w/2+p.padSize,v=p.d/2+p.padSize;
   return {...p,u,v,cos:Math.cos(p.angle),sin:Math.sin(p.angle),ext:Math.hypot(u,v)};
  });
 // Positive shifts add space. Never reduce the specified minimum.
 const gap=s.roadGap+Math.max(0,s.driveRoadOffset||0),clearance=half+gap;
 const R=Math.max(work.radius,clearance+.025);
 const reserve=half+(s.securityType==='none'?0:s.securityOffset+(s.serviceBays?s.bayWidth:0)+(/berm/i.test(s.securityType)?s.securityWidth:1));
 const reverse=Math.max(R,reserve+3);
 // Every corner of the protected rectangle is within R-clearance of a
 // centre. Shrink by the diagonal distance, not the full turning radius.
 const inset=(R-clearance-.025)*Math.SQRT1_2;
 const points=boxes.flatMap(p=>rect(p,2*Math.max(.1,p.u-inset),2*Math.max(.1,p.v-inset)));
 const straight=s.roadStyle!=='recess';
 const core=straight?straightCore(points,s.roadSimplify):hull(points),edges=core.map((a,i)=>{
  const b=core[(i+1)%core.length];
  return {a,t:angle(a,b),bend:!straight&&recess(a,b,R,reverse,boxes,clearance,s.roadSimplify)};
 });
 function build(bends){
  const path=[];
  for(let i=0;i<edges.length;i++){
   const prev=edges[(i+edges.length-1)%edges.length],{a,t,bend}=edges[i];
   const from=bends?(prev.bend?.theta||0):0,to=bends?(bend?.theta||0):0;
   const sweep=Math.max(0,turn(t-prev.t));
   arc(path,a,R,prev.t-Math.PI/2-from,sweep+from+to);
   if(to)path.push(...bend.path);
  }
  const line=cleanLoop(path);
  const minRadius=minimumRadius(line)??0;
  const measured=gapToBoxes(line,boxes)-half;
  return {line,minRadius,measured};
 }
 const valid=q=>q.measured>=gap-1e-6&&q.minRadius>=work.radius-1e-5&&simple(q.line)
   &&simple(offsetLoop(q.line,reserve))&&simple(offsetLoop(q.line,-half))&&boxes.every(b=>inRing(b,q.line));
 let bends=edges.filter(e=>e.bend).length,curve=build(!!bends);
 if(bends&&!valid(curve)){bends=0;curve=build(false);}
 if(straight&&!valid(curve)&&s.roadSimplify>0)return tightRoad(pads,energy,generators,{...s,roadSimplify:0});
 const {line,minRadius,measured}=curve;
 return {...curve,method:'tight',straight,straights:edges.filter((e,i)=>distance(e.a,edges[(i+1)%edges.length].a)>2).length,bends,requiredRadius:work.radius,workingWidth:work.width,profileIssue:work.unresolved||s.roadWidth<work.width-1e-6,
  length:pathLength(line),gap,band,limited:minRadius+1e-5<work.radius?[{...line[0],radius:minRadius}]:[]};
}

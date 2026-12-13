import {inPolygons} from './geo.mjs';
import {roadWorkingValues} from './vehicle-profiles.mjs';
import {physicalBoundaryWorsened} from './editor-context.mjs';
import {clearanceIssue} from './plate-clearance.mjs';

const deg=Math.PI/180;
const clamp=(x,limit)=>Math.min(limit,Math.max(-limit,x));
const rotate=a=>((Math.round(a)%360)+360)%360;
const key=q=>[q.rotation,q.offsetX,q.offsetY,q.followOffset,q.setback,q.roadWidth,q.turnRadius,q.driveRoadOffset].join('/');
const move=(s,a,x,y)=>({...s,rotation:rotate(a),offsetX:clamp(s.offsetX+x,5000),offsetY:clamp(s.offsetY+y,5000)});

// Estimate relief under each rotated pad before running the full civil model.
// This prefilter never changes the state or substitutes for final checks.
function preview(s,q,base,z,site){
 const a=(q.rotation-s.rotation)*deg,c=Math.cos(a),sn=Math.sin(a);
 let relief=0,missing=0,outside=0;
 for(const p of base.footprints){
  const x=q.offsetX+c*(p.x-s.offsetX)-sn*(p.y-s.offsetY);
  const y=q.offsetY+sn*(p.x-s.offsetX)+c*(p.y-s.offsetY);
  const u=Math.cos(a+p.angle),v=Math.sin(a+p.angle);
  let lo=Infinity,hi=-Infinity;
  for(const [i,j] of [[0,0],[1,1],[1,-1],[-1,-1],[-1,1]]){
   const px=x+(i*u*p.w-j*v*p.d)/2,py=y+(i*v*p.w+j*u*p.d)/2,h=z(px,py);
   if(site&&!inPolygons({x:px,y:py},site.polygons))outside++;
   if(h==null){missing++;continue;}
   lo=Math.min(lo,h);hi=Math.max(hi,h);
  }
  if(hi>=lo)relief+=(hi-lo)*p.w*p.d;
 }
 return (missing+outside)*1e8+relief+Math.hypot(q.offsetX-s.offsetX,q.offsetY-s.offsetY)*.02;
}

function shortlist(s,base,z,site){
 const x=s.offsetX,y=s.offsetY,h=15,values=[z(x+h,y),z(x-h,y),z(x,y+h),z(x,y-h)];
 const angles=new Set([s.rotation,...Array.from({length:24},(_,i)=>i*15)]);
 if(values.every(Number.isFinite)){
  const [e,w,n,b]=values,dx=e-w,dy=n-b;
  if(Math.hypot(dx,dy)>1e-5){
   const contour=Math.atan2(dx,-dy)/deg;
   for(const extra of [0,90,180,270])angles.add(rotate(contour+extra));
  }
 }
 const candidates=[];
 for(const a of angles)for(const x of [0,-30,30])for(const y of [0,-30,30]){
  const q=move(s,a,x,y);
  candidates.push({q,cost:preview(s,q,base,z,site)});
 }
 candidates.sort((a,b)=>a.cost-b.cost);
 // Keep different orientations and different locations even on level terrain.
 const byAngle=new Map(),byLocation=new Map();
 for(const {q} of candidates){
  const pos=[q.offsetX,q.offsetY].join();
  if(!byAngle.has(q.rotation))byAngle.set(q.rotation,q);
  if(!byLocation.has(pos))byLocation.set(pos,q);
 }
 return [...byAngle.values()].slice(0,12).concat([...byLocation.values()],candidates.slice(0,6).map(o=>o.q));
}

function rank(r,q,s,site){
 const v=r.stats;
 const sum=keys=>keys.reduce((n,k)=>n+Number(v[k]||0),0);
 const danger=sum(['missing','roadMissing','turnConflicts','profileIssue','collisions','roadUnitConflicts',
  'roadEquipmentConflicts','outside','roadBuildingConflicts','energyConflicts','buildingConflicts',
  'waterConflicts','generatorAccessMissing','generatorConflicts','guideShort','valleyCrossing','buriedColumns','serviceConflicts']);
 const grade=Math.max(0,v.maxGrade-q.maxGrade);
 const unresolved=sum(['bayMissing','bayOutside','bayConflicts','securityBuildingConflicts','securityObjectConflicts',
  'utilityConflicts','driftConflicts','arrivalMissing','arrivalConflicts','parkingMissing','parkingEditConflicts','earthworkConflicts','passingConflict']);
 const mass=r.civil.active&&!r.civil.available?1e8:v.cut+v.fill+.3*Math.abs(v.cut-v.fill);
 const movement=Math.hypot(s.offsetX-q.offsetX,s.offsetY-q.offsetY)+Math.abs(q.followOffset-s.followOffset)+Math.abs(q.setback-s.setback);
 const relief=r.units.reduce((n,u)=>n+(u.support||0)**2,0);
 return [Number(!r.feasible),danger+Number(!!v.roadOutside)+Number(!!v.securityOutside)+Number(grade>.01),
  v.roadOutside+v.securityOutside+grade*10,Number(!!site&&!!v.siteAccessUnresolved),unresolved,
  mass+relief*40+Math.max(0,v.maxSupport-q.maxSupport)*500+v.maxGrade*8+v.roadLength*3+v.area*.06+movement*.25];
}
function better(a,b){
 for(let i=0;i<a.length;i++)if(Math.abs(a[i]-b[i])>1e-5)return a[i]<b[i];
 return false;
}

export async function fitTerrain(s,site,generate,z,progress,signal){
 const base=generate(s),work=roadWorkingValues(s.vehicle,s.turnRadius);
 const start=s.closeRoad===false?s:{...s,turnRadius:work.radius,roadWidth:Math.max(s.roadWidth,work.width),driveRoadOffset:0};
 const guide=s.pattern==='guide',boundary=s.pattern==='boundary',attached=guide||boundary;
 const shift=(q,d)=>guide?{...q,followOffset:clamp(q.followOffset+d,100)}:{...q,setback:Math.max(0,Math.min(100,q.setback+d))};
 const coarse=attached?[0,-5,5,-10,10,-20,20].map(d=>shift(start,d)):[start,...shortlist(start,base,z,site)];
 let best={state:s,result:base,rank:rank(base,s,s,site)},tested=0;
 const seen=new Set([key(s)]),total=coarse.length+(attached?4:10);
 async function test(q){
  if(signal?.aborted)throw new DOMException('Søk avbrutt','AbortError');
  progress(++tested,total);
  if(seen.has(key(q)))return;
  seen.add(key(q));
  await new Promise(resolve=>setTimeout(resolve,0));
  const r=generate(q),value=rank(r,q,s,site);
  if(r.stats.driftConflicts>base.stats.driftConflicts||r.stats.arrivalConflicts>base.stats.arrivalConflicts||(base.arrival?.placed&&!r.arrival?.placed)||r.stats.bayMissing+r.stats.bayConflicts>base.stats.bayMissing+base.stats.bayConflicts||!better(value,best.rank)||r.stats.missing||r.stats.roadMissing||r.stats.turnConflicts||
     r.stats.roadOutside>base.stats.roadOutside||r.stats.roadUnitConflicts>base.stats.roadUnitConflicts||
     r.stats.roadEquipmentConflicts>base.stats.roadEquipmentConflicts||r.stats.roadBuildingConflicts>base.stats.roadBuildingConflicts||
     r.stats.maxGrade>Math.max(q.maxGrade,base.stats.maxGrade)+.01||
     clearanceIssue(r.units,base.units,s.gap)||r.parking.editErrors.some(e=>!base.parking.editErrors.includes(e)))return;
  if(site&&s.boundaryGuard&&physicalBoundaryWorsened(base,r,site))return;
  best={state:q,result:r,rank:value};
 }
 for(const q of coarse)await test(q);
 const b=best.state;
 const local=attached?[-2,-1,1,2].map(d=>shift(b,d)):
  [[-10,0],[10,0],[0,-10],[0,10],[-7,-7],[7,7]].map(([x,y])=>move(b,b.rotation,x,y)).concat([-6,-2,2,6].map(d=>move(b,b.rotation+d,0,0)));
 for(const q of local)await test(q);
 return {...best,tested:seen.size,changed:best.state!==s};
}

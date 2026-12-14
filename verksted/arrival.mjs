import {rect,polygonHit} from './spatial.mjs';
import {prepareRegion,containedPolygon} from './polygon-check.mjs';
import {operationsEstimate} from './operations.mjs';
import {accessAreas} from './parking-edit.mjs';
import {localPolygons,distance,segmentDistance,inRing} from './geo.mjs';

// The technical building is a site facility, not an additional IT unit.
export const driftSize={w:34.51,d:13.23,h:7.91};
export function planDrift(s,pads,gens,shared,base,site,elev){
 if(!s.driftEnabled)return null;
 const {w,d,h}=driftSize,margin=Math.max(1.5,s.clearance);
 const parcel=site?prepareRegion(site.polygons):null;
 const buildings=(site?.buildings?.features||[]).flatMap(f=>localPolygons(f.geometry,site.origin));
 const equipment=[...pads,...gens.map(g=>({...g,w:10,d:3})),...(shared?[{...shared,angle:0,w:14,d:16}]:[])];
 const blocks=equipment.map(p=>[rect(p,p.w,p.d,margin)]);
 const fixed=[];
 if(s.arrivalEdit)fixed.push([rect({...s.arrivalEdit,angle:s.arrivalEdit.angle*Math.PI/180},16,s.arrivalEdit.depth,1.2)]);
 for(const b of Object.values(s.parkingEdits||{}))fixed.push([rect({...b,angle:b.angle*Math.PI/180},22,16)]);
 const options=[];
 const project=(p,t,n)=>({x:p.x+n*Math.sin(t),y:p.y-n*Math.cos(t),angle:t});
 const front=d/2+4;
 const inspect=(p,manual,added=0)=>{
  const polygon=rect(p,w,d),envelope=rect(p,w,d,margin),issues=[];
  if(parcel&&!containedPolygon(envelope,parcel))issues.push('Driftsbygget krysser tomtegrensen.');
  if(polygonHit(envelope,blocks))issues.push('Driftsbygget treffer et servicebelte eller teknisk utstyr.');
  if(polygonHit(envelope,buildings))issues.push('Driftsbygget treffer et kartlagt bygg.');
  const samples=[p,...polygon].map(q=>elev(q.x,q.y)).filter(Number.isFinite);
  if(samples.length!==5)issues.push('Terrengdata mangler ved driftsbygget.');
  const relief=samples.length?Math.max(...samples)-Math.min(...samples):0;
  const cost=issues.length*1e6+Number(polygonHit(envelope,fixed))*20000+added*1.8+relief*5;
  options.push({...p,w,d,h,polygon,manual,placed:true,issues,cost,relief,z:samples.length?samples.reduce((x,y)=>x+y,0)/samples.length:0});
 };
 if(s.driftEdit){
  const {x,y,angle}=s.driftEdit;inspect({x,y,angle:angle*Math.PI/180},true);
 }else{
  const spans=base.slice(1).map((b,i)=>({a:base[i],b,len:distance(base[i],b)})).sort((a,b)=>b.len-a.len);
  // Try space inside existing tangents before extending the perimeter.
  for(const {a,b,len} of spans.slice(0,10)){
   if(len<4)continue;
   const t=Math.atan2(b.y-a.y,b.x-a.x);
   for(const f of len>55?[.5,.25,.75]:[.5]){
    const q={x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f};
    for(const push of [0,4,8,12,16,20,24,30,36]){
     const p=project(q,t,push-front-s.roadWidth/2);
     if(polygonHit(rect(p,w,d,margin),blocks))continue;
     const end=Math.max(0,w/2-len*Math.min(f,1-f));
     inspect(p,false,push+end*.5);break;
    }
   }
  }
  if(!options.length){
   const x=Math.max(...equipment.flatMap(p=>rect(p,p.w,p.d).map(q=>q.x)))+d/2+2*margin+1;
   inspect({x,y:pads[0].y,angle:Math.PI/2},false);
  }
 }
 return options.sort((a,b)=>a.cost-b.cost)[0];
}

export function checkDrift(r,s){
 const b=r.drift;if(!b)return;
 const band=rect(b,b.w,b.d,1);
 if(r.arrival?.placed&&polygonHit(band,[[r.arrival.polygon],...(r.arrival.path.length?[[r.arrival.path]]:[])]))b.issues.push('Driftsbygget treffer administrasjon eller gangforbindelse.');
 if(polygonHit(band,r.parking.banks.flatMap(p=>[[p.polygon],...accessAreas(p).map(a=>[a])])))b.issues.push('Driftsbygget treffer parkering eller adkomst.');
 if(polygonHit(band,r.logistics.bays.map(p=>[p.polygon])))b.issues.push('Driftsbygget treffer en vedlikeholdslomme.');
 const security=r.logistics.securityInner;
 if(security.length&&!band.every(p=>inRing(p,security)))b.issues.push('Driftsbygget ligger utenfor sikringen.');
 const port={x:b.x-14.12*Math.cos(b.angle)+7*Math.sin(b.angle),y:b.y-14.12*Math.sin(b.angle)-7*Math.cos(b.angle)};
 let gap=Infinity,conflict=false;
 for(const route of r.roads)for(let i=1;i<route.length;i++){
  const p=route[i-1],q=route[i],len=distance(p,q);
  if(len<.01)continue;
  gap=Math.min(gap,segmentDistance(port,p,q)-s.roadWidth/2);
  if(segmentDistance(b,p,q)>b.w+s.roadWidth)continue;
  const road=rect({x:(p.x+q.x)/2,y:(p.y+q.y)/2,angle:Math.atan2(q.y-p.y,q.x-p.x)},len,s.roadWidth);
  if(polygonHit(band,[[road]]))conflict=true;
 }
 if(conflict)b.issues.push('Driftsbygget er i konflikt med kjørebanen.');
 b.portGap=gap;
 if(gap>12)b.issues.push('Kontroller forbindelsen fra serviceporten til veien.');
}

export function planArrival(r,s,site,elev){
 const op=operationsEstimate(r.stats.itMW,s);
 const banks=r.parking.banks.filter(b=>b.external).sort((a,b)=>Number(b.id===r.siteAccess.bankId)-Number(a.id===r.siteAccess.bankId));
 const fail=reason=>({placed:false,reason,...op});
 if(!banks.length&&!s.arrivalEdit)return fail('Mangler parkering utenfor sikringen.');
 const region=site?prepareRegion(site.polygons):null;
 const obstacles=[...(r.logistics.securityOuter.length?[[r.logistics.securityOuter]]:[]),
  ...(r.drift?[[r.drift.polygon]]:[]),
  ...r.parking.banks.flatMap(b=>[[b.polygon],...accessAreas(b).map(p=>[p])]),
  ...r.parking.gates.map(g=>[g.opening]),...r.logistics.bays.map(b=>[b.polygon]),
  ...r.units.map(u=>[rect(u,r.w+1,r.d+1,s.clearance)]),
  ...r.generators.map(g=>[rect(g,10,3,s.clearance)]),
  ...(site?.buildings?.features||[]).flatMap(f=>localPolygons(f.geometry,site.origin)),
  ...(site?.buildings?.exclusions||[]).filter(f=>f.properties?.category==='water').flatMap(f=>localPolygons(f.geometry,site.origin))
 ];
 for(const route of r.roads)for(let i=1;i<route.length;i++){
  const a=route[i-1],b=route[i],len=distance(a,b);
  if(len>.001)obstacles.push([rect({x:(a.x+b.x)/2,y:(a.y+b.y)/2,angle:Math.atan2(b.y-a.y,b.x-a.x)},len+.1,s.roadWidth+.5)]);
 }
 const blocked=poly=>(region&&!containedPolygon(poly,region))||polygonHit(poly,obstacles);
 const levels=Math.min(3,Math.ceil(op.adminArea/420)),area=op.adminArea/levels;
 if(s.arrivalEdit){
  const {x,y,angle:deg,depth:d,bankId}=s.arrivalEdit,angle=deg*Math.PI/180;
  const w=Math.max(10,area/d),p={x,y,angle},polygon=rect(p,w,d),envelope=rect(p,w,d,1.2);
  const hs=[...polygon,p].map(q=>elev(q.x,q.y)),known=hs.filter(Number.isFinite),issues=[];
  if(known.length<hs.length)issues.push('Terrengdata mangler ved bygget.');
  if(region&&!containedPolygon(envelope,region))issues.push('Administrasjonsbygget krysser tomtegrensen.');
  if(polygonHit(envelope,obstacles))issues.push('Sjekk avstanden fra bygget til parkering, sikring, vei og andre bygg.');
  // A straight path starts at the entrance and terminates on the parking edge.
  const door={x:x+Math.sin(angle)*d/2,y:y-Math.cos(angle)*d/2};
  const b=banks.find(b=>b.id===bankId)||banks[0];
  let path=[],gap=0,walk=null;
  if(b){
   const end=b.polygon.map((a,i)=>{
    const c=b.polygon[(i+1)%b.polygon.length],dx=c.x-a.x,dy=c.y-a.y;
    const k=Math.max(0,Math.min(1,((door.x-a.x)*dx+(door.y-a.y)*dy)/(dx*dx+dy*dy||1)));
    return {x:a.x+dx*k,y:a.y+dy*k};
   }).sort((u,v)=>distance(u,door)-distance(v,door))[0];
   const dx=end.x-door.x,dy=end.y-door.y,len=distance(door,end);
   const mid={x:(door.x+end.x)/2,y:(door.y+end.y)/2,angle:Math.atan2(dy,dx)};
   if(len>.2&&dx*Math.sin(angle)-dy*Math.cos(angle)>.25*len){
    const corridor=rect(mid,len-.04,2.4);
    if((!region||containedPolygon(corridor,region))&&!polygonHit(corridor,obstacles.filter(o=>o[0]!==b.polygon))){
     path=corridor;gap=len;walk=mid;
    }
   }
  }
  if(!walk)issues.push('Gangforbindelse til parkeringen må løses.');
  return {...op,...p,manual:true,placed:true,bankId:b?.id||bankId,polygon,path,walk,issues,
    relief:known.length?Math.max(...known)-Math.min(...known):0,levels,gap,w,d,h:levels*3.6+2,
    z:known.length?known.reduce((a,b)=>a+b,0)/known.length:0};
 }
 const choices=[];
 for(const b of banks){
  const t={x:Math.cos(b.angle),y:Math.sin(b.angle)};
  const sign=(b.x-b.entry.x)*(-t.y)+(b.y-b.entry.y)*t.x>=0?1:-1;
  const n={x:-t.y*sign,y:t.x*sign};
  for(const d of new Set([Math.max(8,Math.min(16,Math.sqrt(area/1.55))),10,8])){
   const w=Math.max(10,area/d);
   for(const side of [0,-1,1])for(const along of [0,-.32,.32]){
    const dir=side?{x:t.x*side,y:t.y*side}:n,across=side?n:t;
    const angle=Math.atan2(-dir.x,dir.y),gap=3;
    const run=(side?b.length:b.depth)/2+gap+d/2,front=along*(side?b.depth:b.length);
    const p={x:b.x+dir.x*run+across.x*front,y:b.y+dir.y*run+across.y*front,angle};
    if(blocked(rect(p,w,d,1.2)))continue;
    const apron={x:p.x-dir.x*(d/2+gap/2),y:p.y-dir.y*(d/2+gap/2),angle};
    const path=rect(apron,2.4,gap-.02);
    if(blocked(path))continue;
    const polygon=rect(p,w,d),hs=[...polygon,p].map(q=>elev(q.x,q.y));
    if(!hs.every(Number.isFinite))continue;
    const relief=Math.max(...hs)-Math.min(...hs);
    const score=relief*4+Math.abs(front)+Number(side!==0)*3+Number(d===8)*.2;
    choices.push({...op,...p,placed:true,bankId:b.id,polygon,path,relief,levels,gap,w,d,
     h:levels*3.6+2,score,z:hs.reduce((a,b)=>a+b)/hs.length});
   }
  }
  if(choices.length)break;
 }
 return choices.sort((a,b)=>a.score-b.score)[0]||fail('Fant ingen ledig plass ved inngangsparkeringen med kjent terreng. Sjekk tomtegrense, adkomst og parkering.');
}

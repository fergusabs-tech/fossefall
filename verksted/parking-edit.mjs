import {rect,polygonHit} from './spatial.mjs';
import {localPolygons,inPolygons,distance} from './geo.mjs';
import {prepareRegion,containedPolygon} from './polygon-check.mjs';

export const parkingEditDefaults={parkingEdits:{},gateEdits:{},arrivalEdit:null,driftEdit:null};
export const accessAreas=b=>b.accessPolys||[b.accessPoly];
export function validateParkingEdits(s){
 if(s.driftEnabled!=null&&typeof s.driftEnabled!=='boolean')throw Error('Ugyldig valg av driftsbygg.');
 const b=s.driftEdit;
 if(b!=null&&(!['x','y','angle'].every(k=>Number.isFinite(b[k]))||Math.abs(b.x)>10000||Math.abs(b.y)>10000||Math.abs(b.angle)>360))throw Error('Ugyldig plassering av driftsbygget.');
 const a=s.arrivalEdit;
 if(a!=null&&(!['x','y','angle','depth'].every(k=>Number.isFinite(a[k]))||Math.abs(a.x)>10000||Math.abs(a.y)>10000||Math.abs(a.angle)>360||a.depth<6||a.depth>30||typeof a.bankId!=='string'||!/^E[1-9]\d?$/.test(a.bankId)))throw Error('Ugyldig plassering av administrasjonsbygget.');
 for(const key of ['parkingEdits','gateEdits']){const edits=s[key]??={};if(typeof edits!=='object'||Array.isArray(edits)||Object.keys(edits).length>30)throw Error('Ugyldige parkerings-/portvalg.');for(const[id,e]of Object.entries(edits)){if(!(key==='gateEdits'?/^E\d+$/:/^[EI]\d+$/).test(id)||!e||!['x','y','angle'].every(k=>Number.isFinite(e[k]))||Math.abs(e.x)>10000||Math.abs(e.y)>10000||Math.abs(e.angle)>360)throw Error('Parkeringsfelt/port krever gyldig X, Y og vinkel.');}}}
function closest(p,path){let best={distance:Infinity};for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1))),q={x:a.x+dx*t,y:a.y+dy*t},d=distance(p,q);if(d<best.distance)best={...q,distance:d,angle:Math.atan2(dy,dx)};}return best;}
export function gateAt(p,r,angle){const q=closest(p,r.logistics.security),a=angle??q.angle;return {x:q.x,y:q.y,angle:a,tangent:q.angle,width:7};}
export function gateOpening(g){return g.opening||rect(g,g.width+2,12);}
export function gateClear(p,g){return inPolygons(p,[[gateOpening(g)]]);}
function corridor(path){const polys=[];for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],len=distance(a,b);if(len>.001)polys.push(rect({x:(a.x+b.x)/2,y:(a.y+b.y)/2,angle:Math.atan2(b.y-a.y,b.x-a.x)},len,6));}for(const p of path.slice(1,-1))polys.push(Array.from({length:16},(_,i)=>({x:p.x+3/Math.cos(Math.PI/16)*Math.cos(i*Math.PI/8),y:p.y+3/Math.cos(Math.PI/16)*Math.sin(i*Math.PI/8)})));return polys;}
const coords=poly=>poly.map(r=>r.map(p=>[p.x,p.y]));
const area=multi=>multi.reduce((n,p)=>n+p.reduce((m,r,i)=>m+(i?-1:1)*Math.abs(r.slice(1).reduce((v,q,j)=>v+r[j][0]*q[1]-q[0]*r[j][1],0))/2,0),0);
export function applyParkingEdits(r,s,site){const parking=r.parking;parking.editErrors=[];let ext=0,int=0;
 for(const b of parking.banks){b.id=b.external?'E'+(++ext):'I'+(++int);b.manual=!!s.parkingEdits?.[b.id];const old={x:b.x,y:b.y,angle:b.angle},edit=s.parkingEdits?.[b.id],delta=edit?edit.angle*Math.PI/180-old.angle:0,point=p=>edit?{...p,x:edit.x+(p.x-old.x)*Math.cos(delta)-(p.y-old.y)*Math.sin(delta),y:edit.y+(p.x-old.x)*Math.sin(delta)+(p.y-old.y)*Math.cos(delta)}:{...p};
  if(edit){b.polygon=b.polygon.map(point);b.slots=b.slots.map(p=>({...point(p),angle:p.angle+delta,polygon:p.polygon.map(point)}));b.x=edit.x;b.y=edit.y;b.angle=edit.angle*Math.PI/180;}
  b.entry=point(b.access.at(-1));b.accessPolys=[b.accessPoly];
 }
 const originalGates=parking.gates;parking.gates=[];
 for(const b of parking.banks){const ge=s.gateEdits?.[b.id],changed=b.manual||!!ge;let gate=null;
  if(b.external){const original=originalGates[Number(b.id.slice(1))-1],pos=ge||(!changed&&original?original:b.entry);gate={...gateAt(pos,r,ge?ge.angle*Math.PI/180:undefined),id:b.id,manual:!!ge};const band=s.securityType.toLowerCase().includes('berm')?s.securityWidth:1;gate.opening=rect(gate,gate.width,band+12);parking.gates.push(gate);}
  if(!changed)continue;
  if(gate){if(Math.abs(Math.cos(gate.angle-gate.tangent))*gate.width<6.5)parking.editErrors.push(`Port ${gate.id}: vinkelen gir for smal åpning gjennom sikringen. Roter nærmere gjerdets retning.`);
   let normal={x:-Math.sin(gate.angle),y:Math.cos(gate.angle)},len=(s.securityType.toLowerCase().includes('berm')?s.securityWidth/2:.5)+4;
   if(inPolygons({x:gate.x+normal.x*len,y:gate.y+normal.y*len},[[r.logistics.security]]))normal={x:-normal.x,y:-normal.y};
   const inner={x:gate.x-normal.x*len,y:gate.y-normal.y*len},outer={x:gate.x+normal.x*len,y:gate.y+normal.y*len},road=closest(inner,r.road);b.access=[{x:road.x,y:road.y},inner,outer,b.entry];
  }else{const road=closest(b.entry,r.road);b.access=[{x:road.x,y:road.y},b.entry];}
  b.access=b.access.filter((p,i,ps)=>!i||distance(p,ps[i-1])>.001);b.accessPolys=corridor(b.access);b.accessPoly=b.accessPolys[0];
 }
 parking.external=parking.banks.filter(b=>b.external).flatMap(b=>b.slots);parking.internal=parking.banks.filter(b=>!b.external).flatMap(b=>b.slots);
 const edited=Object.keys(s.parkingEdits||{}).length+Object.keys(s.gateEdits||{}).length;
 if(!edited)return parking;
 for(const id of new Set([...Object.keys(s.parkingEdits||{}),...Object.keys(s.gateEdits||{})]))if(!parking.banks.some(b=>b.id===id))parking.editErrors.push(`${id}: manuelt felt finnes ikke i ny organisering. Nullstill overstyringen eller behold forrige struktur.`);
 if(!r.logistics.securityInner.length){parking.editErrors.push('Manuell parkering krever en sikringssone. Tilbakestill parkeringsvalg før sikringen fjernes.');return parking;}
 const parcel=site?prepareRegion(site.polygons):null,inner=prepareRegion([[r.logistics.securityInner]]),outer=[[r.logistics.securityOuter]],obstacles=[...(r.drift?[[rect(r.drift,r.drift.w,r.drift.d,1.2)]]:[]),...r.units.map(u=>[rect(u,r.w+1,r.d+1,s.clearance)]),...(r.energy.anchorOnly?[]:[[rect({...r.energy,angle:0},16,20)]]),...r.generators.map(g=>[rect(g,10,3,s.clearance)]),...(site?.buildings?.features||[]).flatMap(f=>localPolygons(f.geometry,site.origin)),...r.logistics.bays.map(b=>[b.polygon])],clip=globalThis.polygonClipping;
 for(const b of parking.banks){const all=[b.polygon,...accessAreas(b)];if(parcel&&all.some(p=>!containedPolygon(p,parcel)))parking.editErrors.push(`${b.id}: parkeringsfelt eller hele adkomstbredden krysser eiendomsgrensen / et hull i teigen.`);
  if(b.external?polygonHit(b.polygon,outer):!containedPolygon(b.polygon,inner))parking.editErrors.push(`${b.id}: feltet må ligge ${b.external?'utenfor':'innenfor'} sikringssonen.`);
  if(all.some(poly=>obstacles.some(o=>polygonHit(poly,[o]))))parking.editErrors.push(`${b.id}: parkeringsfelt eller adkomst treffer bygg, teknisk utstyr eller betjeningslomme.`);
  if(accessAreas(b).some(poly=>b.slots.some(p=>polygonHit(poly,[[p.polygon]]))))parking.editErrors.push(`${b.id}: adkomsten går gjennom bilplassene; roter feltet mot innkjøringen.`);
  for(const q of parking.banks.filter(q=>q.id!==b.id))if(polygonHit(b.polygon,[[q.polygon],...accessAreas(q).map(p=>[p])])||accessAreas(b).some(poly=>polygonHit(poly,[[q.polygon]])))parking.editErrors.push(`${b.id}: konflikt med parkeringsfelt ${q.id}.`);
  for(const route of r.roads)for(let i=1;i<route.length;i++){const a=route[i-1],q=route[i];if(polygonHit(b.polygon,[[rect({x:(a.x+q.x)/2,y:(a.y+q.y)/2,angle:Math.atan2(q.y-a.y,q.x-a.x)},distance(a,q),s.roadWidth)]])){parking.editErrors.push(`${b.id}: feltet treffer kjørebanen.`);break;}}
  if(b.manual||s.gateEdits?.[b.id]){const gate=parking.gates.find(g=>g.id===b.id),band=coords([r.logistics.securityOuter,r.logistics.securityInner]);for(const poly of accessAreas(b)){let hit=clip.intersection(coords([poly]),band);if(gate&&hit.length)hit=clip.difference(hit,coords([gate.opening]));if(area(hit)>.01){parking.editErrors.push(`${b.id}: adkomsten krysser sikringen utenfor portåpningen.`);break;}}}
 }
 for(const g of parking.gates)if(parcel&&!containedPolygon(rect(g,g.width,.5),parcel))parking.editErrors.push(`Port ${g.id} krysser eiendomsgrensen.`);
 parking.editErrors=[...new Set(parking.editErrors)];return parking;
}

const degrees=r=>r*180/Math.PI;
const wrap=a=>((a+180)%360+360)%360-180;
export function entranceObject(r,kind,id){
 if(kind==='drift')return r.drift||null;
 if(kind==='arrival')return r.arrival?.placed?r.arrival:null;
 return (kind==='parking'?r.parking.banks:r.parking.gates).find(b=>b.id===id);
}
export function pairedEntrance(r,kind,id){
 const a=r.arrival;
 if(!a?.placed)return null;
 if(kind==='arrival')return r.parking.banks.find(b=>b.id===a.bankId);
 if(kind==='parking'&&id===a.bankId)return a;
 return null;
}
// Store site coordinates in metres and angles in degrees, just like parking edits.
export function entranceChange(s,r,kind,id,pose,together=false){
 const next=structuredClone(s),q=entranceObject(r,kind,id);
 if(!q||!['x','y','angle'].every(k=>Number.isFinite(pose[k])))throw Error('Oppgi gyldig X, Y og vinkel.');
 const target={x:pose.x,y:pose.y,angle:wrap(pose.angle)};
 const write=(type,key,p)=>{
  if(type==='drift')next.driftEdit={...p};
  else if(type==='arrival')next.arrivalEdit={...p,depth:r.arrival.d,bankId:r.arrival.bankId||'E1'};
  else if(type==='gate'){
   const snap=gateAt(p,r,p.angle*Math.PI/180);
   next.gateEdits[key]={...p,x:snap.x,y:snap.y};
  }else next.parkingEdits[key]=p;
 };
 write(kind,id,target);
 const partner=pairedEntrance(r,kind,id);
 if(together&&partner){
  const delta=target.angle*Math.PI/180-q.angle,dx=partner.x-q.x,dy=partner.y-q.y;
  write(kind==='arrival'?'parking':'arrival',partner.id,{
   x:target.x+dx*Math.cos(delta)-dy*Math.sin(delta),
   y:target.y+dx*Math.sin(delta)+dy*Math.cos(delta),
   angle:wrap(degrees(partner.angle)+degrees(delta))
  });
 }else if(kind==='parking'&&r.arrival?.placed&&!s.arrivalEdit){
  const a=r.arrival;
  write('arrival',null,{x:a.x,y:a.y,angle:degrees(a.angle)});
 }
 validateParkingEdits(next);
 return next;
}

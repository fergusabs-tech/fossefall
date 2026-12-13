import {mappedRoads,nearestMappedRoad} from './site-access.mjs';
import {operationsEstimate,operationsDefaults} from './operations.mjs';
import {rect,polygonHit} from './spatial.mjs';
import {prepareRegion,containedPolygon} from './polygon-check.mjs';
import {samplePath,segmentDistance,inPolygons,localPolygons,distance} from './geo.mjs';

// Space dimensions and the 6 m aisle are concept assumptions, not a municipal norm.
export function planParking(r,s,site){
 s={...operationsDefaults,...s};
 const op=operationsEstimate(r.units.length*r.itPerUnit,s),employee=Math.ceil((op.operationsPresent+op.adminPresent)*s.driverShare),visitor=Math.ceil(op.visitors*s.driverShare),wanted=employee+visitor;
 const out={external:[],internal:[],banks:[],gates:[],employee,visitor,wantedExternal:wanted,wantedInternal:3,missingExternal:wanted,missingInternal:3,accessible:Math.min(wanted,Math.ceil(s.accessibleSpaces??2)),note:'2,5 × 5 m bilplass, tilgjengelig plass 4,5 × 6 m, 6 m manøvreringsareal. Arbeidsantakelser; adkomst fra offentlig vei og lokale krav er ikke løst.'};
 if(!r.logistics.securityOuter.length){out.note='Velg gjerde eller voll før parkering kan skilles i innenfor/utenfor sikringssonen.';return out;}
 const parcel=site?prepareRegion(site.polygons):null,inside=prepareRegion([[r.logistics.securityInner]]),outside=prepareRegion([[r.logistics.securityOuter]]),obstacles=[...(r.drift?[[rect(r.drift,r.drift.w,r.drift.d,1.2)]]:[]),...r.units.map(u=>[rect(u,r.w+1,r.d+1,s.clearance)]),...(r.energy.anchorOnly?[]:[[rect({...r.energy,angle:0},16,20)]]),...r.generators.map(g=>[rect(g,10,3,s.clearance)]),...(site?.buildings?.features||[]).flatMap(f=>localPolygons(f.geometry,site.origin)),...r.logistics.bays.map(b=>[b.polygon])];
 const mapped=mappedRoads(site),roadPoints=samplePath(r.road,5),securityGap=s.roadWidth/2+(s.serviceBays?s.bayWidth:0)+s.securityOffset+(s.securityType.toLowerCase().includes('berm')?s.securityWidth:1);
 const roadHit=poly=>r.roads.some(line=>line.some((q,i)=>i&&polygonHit(poly,[[rect({x:(q.x+line[i-1].x)/2,y:(q.y+line[i-1].y)/2,angle:Math.atan2(q.y-line[i-1].y,q.x-line[i-1].x)},distance(q,line[i-1]),s.roadWidth+.2)]])));
 const choose=(count,external,start)=>{
  const accessible=external?Math.max(0,Math.min(count,out.accessible-start)):0,widths=Array.from({length:count},(_,i)=>i<accessible?4.5:2.5),length=widths.reduce((a,b)=>a+b,0)+2,depth=12;
  const candidateIndices=Array.from({length:roadPoints.length-1},(_,i)=>i);if(external&&mapped.length)candidateIndices.sort((a,b)=>nearestMappedRoad(roadPoints[a],mapped).distance-nearestMappedRoad(roadPoints[b],mapped).distance);for(const i of candidateIndices){
   const a=roadPoints[i],b=roadPoints[i+1],angle=Math.atan2(b.y-a.y,b.x-a.x);if(distance(a,b)<.01)continue;
   for(const side of [1,-1]){const normal={x:-Math.sin(angle)*side,y:Math.cos(angle)*side},offset=(external?securityGap+2:s.roadWidth/2+1)+depth/2,center={x:a.x+normal.x*offset,y:a.y+normal.y*offset,angle},polygon=rect(center,length,depth);
    if(parcel&&!containedPolygon(polygon,parcel))continue;
    if(external?polygonHit(polygon,outside.local):!containedPolygon(polygon,inside))continue;
    if(obstacles.some(poly=>polygonHit(polygon,[poly]))||roadHit(polygon))continue;
    const aisle={x:center.x-normal.x*3,y:center.y-normal.y*3},access=[a,aisle],al=distance(a,aisle),accessPoly=rect({x:(a.x+aisle.x)/2,y:(a.y+aisle.y)/2,angle:Math.atan2(aisle.y-a.y,aisle.x-a.x)},al,6);
    if(parcel&&!containedPolygon(accessPoly,parcel)||obstacles.some(poly=>polygonHit(accessPoly,[poly])))continue;
    // Do not run a driveway across a different part of the loop.
    if(r.road.some((q,j)=>j&&segmentDistance(aisle,r.road[j-1],q)<s.roadWidth/2+.1))continue;
    let at=-length/2+1;const slots=widths.map((width,k)=>{const x=at+width/2;at+=width;const p={x:center.x+Math.cos(angle)*x+normal.x*3,y:center.y+Math.sin(angle)*x+normal.y*3,angle};return {...p,id:(external?'P':'I')+(start+k+1),kind:external?(start+k<employee?'Ansatt':'Besøk'):'Intern service',accessible:k<accessible,polygon:rect(p,width,k<accessible?6:5),width,depth:k<accessible?6:5};});
    const bank={...center,polygon,slots,access,accessPoly,external,length,depth};out.banks.push(bank);(external?out.external:out.internal).push(...slots);obstacles.push([polygon],[accessPoly]);
    if(external){const g=samplePath(r.logistics.security,2).reduce((best,p)=>segmentDistance(p,a,aisle)<segmentDistance(best,a,aisle)?p:best,r.logistics.security[0]);out.gates.push({...g,width:7});}return true;
   }
  }return false;
 };
 choose(3,false,0);
 for(let start=0;start<Math.min(100,wanted);){const count=Math.min(10,wanted-start);if(!choose(count,true,start))break;start+=count;}
 out.missingExternal=wanted-out.external.length;out.missingInternal=3-out.internal.length;return out;
}

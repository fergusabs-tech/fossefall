import {distance,segmentDistance,samplePath,inPolygons,localPolygons} from './geo.mjs';
import {rect,insideFootprint,polygonHit,ringsIntersect} from './spatial.mjs';
// V0.18: veistandard etter Statens vegvesens N100 Veg- og gateutforming (tidligfaseverdier).
export const ROAD_STANDARDS={A2:{label:'N100 A2 · atkomstveg til industriområde',grade:6,crossFall:3,note:'Maks stigning 6 %. Tverrfall 3 % på rettstrekning (takfall).'},A1:{label:'N100 A1 · atkomstveg',grade:8,crossFall:3,note:'Maks stigning 8 %. Tverrfall 3 % på rettstrekning.'},custom:{label:'Egen verdi',note:'Egen største stigning og eget tverrfall.'}};
export const roadDefaults={closeRoad:true,roadGap:1,roadSimplify:30,turnRadius:15,serviceBays:true,bayLength:8,bayWidth:3,bayTaper:4,securityType:'fence',securityOffset:3,securityWidth:5,bermHeight:1.5,fenceHeight:2.4,guidePath:[]};
export const ROAD_SOURCES={current:'https://store.vegnorm.vegvesen.no/n100',junction:'https://store.vegnorm.vegvesen.no/n-v121',templates:'https://www.vegvesen.no/fag/publikasjoner/handboker/vegnormalene/n100/vedlegg-til-n100/',dwg:'https://www.vegvesen.no/globalassets/fag/handboker/vedlegg-til-hb-n100/sporingsfigurer.dwg?v=49dd67',historical:'https://www.vegvesen.no/globalassets/fag/handboker/n100-veg-og-gateutforming-041219.pdf?v=49944d'};
export function validateRoads(s){if(s.closeRoad!=null&&typeof s.closeRoad!=='boolean')throw Error('Ugyldig veivalg.');for(const [k,a,b] of [['roadSimplify',0,60],['roadGap',0,30],['turnRadius',5,50],['bayLength',6,20],['bayWidth',2.5,6],['bayTaper',2,12],['securityOffset',1,30],['securityWidth',2,20],['bermHeight',.5,4],['fenceHeight',1,4]])if(!Number.isFinite(s[k])||s[k]<a||s[k]>b)throw Error('Ugyldig logistikkverdi: '+k);if(!['none','fence','berm','bermFence'].includes(s.securityType)||typeof s.serviceBays!=='boolean')throw Error('Ugyldig sikring/lommevalg.');if(!Array.isArray(s.guidePath)||s.guidePath.length>200||s.guidePath.some(p=>![p.x,p.y].every(Number.isFinite)||Math.abs(p.x)>10000||Math.abs(p.y)>10000))throw Error('Ugyldig føringslinje.');}
const dot=(a,b)=>a.x*b.x+a.y*b.y,unit=(a,b)=>{const d=distance(a,b)||1;return {x:(b.x-a.x)/d,y:(b.y-a.y)/d};},add=(a,b,k=1)=>({x:a.x+b.x*k,y:a.y+b.y*k});
export function hull(points){const p=[...points].sort((a,b)=>a.x-b.x||a.y-b.y),cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x),lo=[],hi=[];for(const q of p){while(lo.length>1&&cross(lo.at(-2),lo.at(-1),q)<=0)lo.pop();lo.push(q);}for(const q of p.toReversed()){while(hi.length>1&&cross(hi.at(-2),hi.at(-1),q)<=0)hi.pop();hi.push(q);}return [...lo.slice(0,-1),...hi.slice(0,-1)];}
export function roundedHull(points,radius){const p=hull(points),line=[];for(let i=0;i<p.length;i++){const a=unit(p[(i+p.length-1)%p.length],p[i]),b=unit(p[i],p[(i+1)%p.length]),start=Math.atan2(-a.x,a.y),end=Math.atan2(-b.x,b.y);let sweep=(end-start+Math.PI*2)%(Math.PI*2);const n=Math.max(2,Math.ceil(sweep*radius/1.5));for(let j=0;j<=n;j++){const t=start+sweep*j/n;line.push({x:p[i].x+radius*Math.cos(t),y:p[i].y+radius*Math.sin(t)});}}line.push({...line[0]});return {line,limited:[],minRadius:radius,expanded:true};}
export const signedArea=p=>p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a.x*b.y-b.x*a.y;},0)/2;
export function cleanLoop(points){const p=points.filter((q,i)=>!i||distance(q,points[i-1])>1e-6);if(p.length>1&&distance(p[0],p.at(-1))<1e-6)p.pop();return [...p,{...p[0]}];}
export function offsetLoop(points,offset){const p=cleanLoop(points).slice(0,-1),sign=signedArea(p)>0?1:-1;const out=p.map((v,i)=>{const a=unit(p[(i+p.length-1)%p.length],v),b=unit(v,p[(i+1)%p.length]),n={x:sign*(a.y+b.y),y:-sign*(a.x+b.x)},den=1+dot(a,b);return den>.05?add(v,n,offset/den):add(v,{x:sign*b.y,y:-sign*b.x},offset);});return [...out,{...out[0]}];}
// Tangent circular fillets. Short edges reduce the achievable radius and are reported.
export function roundLoop(points,radius){let p=points.slice();if(distance(p[0],p.at(-1))<.01)p.pop();let changed=true;while(changed&&p.length>4){changed=false;for(let i=0;i<p.length;i++){const a=p[(i+p.length-1)%p.length],b=p[i],c=p[(i+1)%p.length];if(segmentDistance(b,a,c)<1.2){p.splice(i,1);changed=true;break;}}}
 const corners=p.map((v,i)=>{const prev=p[(i+p.length-1)%p.length],next=p[(i+1)%p.length],a=unit(prev,v),b=unit(v,next),theta=Math.acos(Math.max(-1,Math.min(1,dot(a,b)))),t=Math.tan(theta/2),trim=t<.001?0:Math.min(radius*t,distance(prev,v)*.48,distance(v,next)*.48),r=t?trim/t:radius,sign=a.x*b.y-a.y*b.x>0?1:-1,start=add(v,a,-trim),end=add(v,b,trim),center=add(start,{x:-a.y*sign,y:a.x*sign},r);return {start,end,center,r,theta,sign};});
 const line=[],limited=[];for(const c of corners){if(c.theta<.01){line.push(c.start);continue;}const start=Math.atan2(c.start.y-c.center.y,c.start.x-c.center.x),steps=Math.max(2,Math.ceil(c.theta*c.r/1.5));for(let j=0;j<=steps;j++){const a=start+c.sign*c.theta*j/steps;line.push({x:c.center.x+c.r*Math.cos(a),y:c.center.y+c.r*Math.sin(a)});}if(c.r<radius-.15)limited.push({...c.center,radius:c.r});}line.push({...line[0]});return {line,limited,minRadius:Math.min(...corners.filter(c=>c.theta>.02).map(c=>c.r))};
}
// Reserve full straight lengths including tapers. Try other stations when the
// closest one intersects an existing building, another bay or the parcel edge.
function reserveBays(road,units,s,site,buildings){
 const bays=[],span=s.bayLength+2*s.bayTaper,sign=signedArea(road)>0?1:-1;
 const candidates=[];
 for(let i=1;i<road.length;i++){
  const a=road[i-1],b=road[i],length=distance(a,b),t=unit(a,b),n={x:sign*t.y,y:-sign*t.x};
  const count=Math.floor(length/(span+1));
  if(count<1)continue;
  for(let j=0;j<count;j++){
   const p=add(a,t,length*(j+.5)/count),edge=add(p,n,s.roadWidth/2);
   const polygon=[add(edge,t,-span/2),add(add(edge,t,-s.bayLength/2),n,s.bayWidth),
    add(add(edge,t,s.bayLength/2),n,s.bayWidth),add(edge,t,span/2)];
   if(!insideFootprint(polygon,site)||polygonHit(polygon,buildings))continue;
   const overlaps=road.some((q,k)=>k&&k!==i&&distance(q,road[k-1])>.01&&
    segmentDistance(p,road[k-1],q)<span/2+s.bayWidth+s.roadWidth&&
    ringsIntersect(polygon,rect({x:(q.x+road[k-1].x)/2,y:(q.y+road[k-1].y)/2,angle:Math.atan2(q.y-road[k-1].y,q.x-road[k-1].x)},distance(q,road[k-1]),s.roadWidth-.02)));
   if(!overlaps)candidates.push({...add(edge,n,s.bayWidth/2),angle:Math.atan2(t.y,t.x),width:s.bayWidth,length:s.bayLength,freeWidth:s.roadWidth,polygon});
  }
 }
 for(const u of units){
  const pick=candidates.filter(p=>!p.unitId&&!bays.some(b=>ringsIntersect(p.polygon,b.polygon))).sort((a,b)=>distance(a,u)-distance(b,u))[0];
  if(pick)bays.push(Object.assign(pick,{unitId:u.id,id:'L'+u.id.slice(1)}));
 }
 return bays;
}
export function roadLogistics(road,units,w,d,s,site,curve){
 const buildings=(site?.buildings?.features||[]).flatMap(f=>localPolygons(f.geometry,site.origin));
 const bays=s.serviceBays?reserveBays(road,units,s,site,buildings):[];
 const active=s.securityType!=='none',berm=s.securityType.includes('erm'),reserve=berm?s.securityWidth:1,offset=s.roadWidth/2+(s.serviceBays?s.bayWidth:0)+s.securityOffset+reserve/2,security=active?offsetLoop(road,offset):[],securityInner=active?offsetLoop(road,offset-reserve/2):[],securityOuter=active?offsetLoop(road,offset+reserve/2):[];
 let securityOutside=0,securityBuildingConflicts=0,bayOutside=0,bayConflicts=0;
 if(site&&active){for(const path of [securityInner,securityOuter])securityOutside+=samplePath(path,1).filter(p=>!inPolygons(p,site.polygons)).length;for(let i=1;i<security.length;i++){const band=[securityInner[i-1],securityOuter[i-1],securityOuter[i],securityInner[i]];if(!insideFootprint(band,site))securityOutside++;if(polygonHit(band,buildings))securityBuildingConflicts++;}}
 for(const bay of bays){bay.outside=!insideFootprint(bay.polygon,site);bay.conflict=polygonHit(bay.polygon,buildings)||units.some(u=>ringsIntersect(bay.polygon,rect(u,w+1,d+1,s.clearance)))||bays.some(b=>b!==bay&&ringsIntersect(bay.polygon,b.polygon));if(bay.outside)bayOutside++;if(bay.conflict)bayConflicts++;}
 // User-selected straight-road space: two 2.6 m vehicles and 0.5 m between + 0.5 m each edge.
 const passingRequired=6.7,passingOK=s.roadWidth>=passingRequired,stats={profileIssue:Number(!!curve.profileIssue),securityOutside,securityBuildingConflicts,bayOutside,bayConflicts,bayMissing:s.serviceBays?units.length-bays.length:0,turnConflicts:curve.limited.length,passingConflict:passingOK?0:1};
 return {bays,security,securityInner,securityOuter,reserve,curve,passingOK,passingRequired,stats,notice:'Senterlinjeradius og plassreservasjon er egen modell. Kjørespor med aksler, overheng og tilhenger er ikke verifisert mot SVV-mal.'};
}
export function equipmentRoadChecks(l,roads,generators,energy,units,w,d,s){const equipment=[...generators.map(g=>rect(g,10,3,s.clearance)),...(energy?[rect({...energy,angle:0},7,4,s.clearance)]:[])],structures=[...equipment,...units.map(u=>rect(u,w+1,d+1,s.clearance))];
 for(const bay of l.bays)if(equipment.some(r=>ringsIntersect(bay.polygon,r))&&!bay.conflict){bay.conflict=true;l.stats.bayConflicts++;}
 l.stats.securityObjectConflicts=0;l.stats.roadEquipmentConflicts=0;
 for(let i=1;i<l.security.length;i++){const band=[l.securityInner[i-1],l.securityOuter[i-1],l.securityOuter[i],l.securityInner[i]];if(structures.some(r=>ringsIntersect(band,r)))l.stats.securityObjectConflicts++;}
 for(const road of roads)for(let i=1;i<road.length;i++){const a=road[i-1],b=road[i],length=distance(a,b);if(length<.01)continue;const center={x:(a.x+b.x)/2,y:(a.y+b.y)/2,angle:Math.atan2(b.y-a.y,b.x-a.x)},band=rect(center,length,s.roadWidth);if(equipment.some(r=>ringsIntersect(band,r)))l.stats.roadEquipmentConflicts++;const inset=rect(center,length,s.roadWidth-.02);for(const bay of l.bays)if(!bay.conflict&&ringsIntersect(bay.polygon,inset)){bay.conflict=true;l.stats.bayConflicts++;}}
}
export function generatorAccess(road,generators,energy,units,w,d,s,drift=null){const routes=[road],samples=samplePath(road,3),stop=Math.hypot(5+s.clearance,1.5+s.clearance)+s.roadWidth/2+1;for(const gen of generators){let best=null;const obstacles=[...(drift?[rect(drift,drift.w,drift.d,s.clearance)]:[]),...(energy?[rect({...energy,angle:0},7,4,s.clearance)]:[]),...units.map(u=>rect(u,w+1,d+1,s.clearance)),...generators.filter(g=>g!==gen).map(g=>rect(g,10,3,s.clearance))];for(const {p,length} of samples.map(p=>({p,length:distance(p,gen)})).sort((a,b)=>a.length-b.length)){if(length<=stop+2){best={length,route:null};break;}const t=unit(p,gen),end=add(gen,t,-stop),band=rect({x:(p.x+end.x)/2,y:(p.y+end.y)/2,angle:Math.atan2(t.y,t.x)},length-stop,s.roadWidth),candidate={length,route:[p,end]};if(!obstacles.some(r=>ringsIntersect(band,r))){best=candidate;break;}}if(!best){gen.accessMissing=true;continue;}if(best.route)routes.push(best.route);}return routes;}

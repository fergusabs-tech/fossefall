import {toLocal,localPolygons,distance} from './geo.mjs';
import {rect,polygonHit} from './spatial.mjs';
import {prepareRegion,containedPolygon} from './polygon-check.mjs';
export function mappedRoads(site){
 if(!site?.origin)return [];const features=[...(site.context?.features?.features||[]),...(site.buildings?.exclusions||[])];const paths=[];
 for(const f of features){const p=f.properties||{},t=p.tags||p;if(!['road','landscape-road'].includes(p.category)&&!t.highway)continue;if(t.highway&&(!/^(primary|secondary|tertiary|unclassified|residential|service|living_street|road)$/.test(t.highway)))continue;if(['private','no'].includes(t.motor_vehicle)||t.motor_vehicle==='no'||['private','no'].includes(t.access))continue;const g=f.geometry,lines=g?.type==='LineString'?[g.coordinates]:g?.type==='MultiLineString'?g.coordinates:[];for(const line of lines)if(line.length>1)paths.push({name:p.name||t.name||'Kartlagt vei',points:line.map(c=>toLocal(c,site.origin))});}
 return paths;
}
export function nearestMappedRoad(p,roads){let best=null;for(const road of roads)for(let i=1;i<road.points.length;i++){const a=road.points[i-1],b=road.points[i],dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1))),q={x:a.x+t*dx,y:a.y+t*dy},d=distance(p,q);if(!best||d<best.distance)best={...q,distance:d,name:road.name};}return best;}
const bands=(path,width)=>{const out=[];for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],len=distance(a,b);if(len<.001)continue;out.push(rect({x:(a.x+b.x)/2,y:(a.y+b.y)/2,angle:Math.atan2(b.y-a.y,b.x-a.x)},len,width));}for(const p of path.slice(1,-1))out.push(Array.from({length:16},(_,i)=>({x:p.x+width/2/Math.cos(Math.PI/16)*Math.cos(i*Math.PI/8),y:p.y+width/2/Math.cos(Math.PI/16)*Math.sin(i*Math.PI/8)})));return out;};
export function planSiteAccess(r,s,site){
 const roads=mappedRoads(site),out={status:'missing',routes:[],suggestion:null,distance:null,name:'',note:'Ingen kjørbar kartlagt vei i innhentet utsnitt.'};if(!roads.length)return out;
 const banks=r.parking.banks.filter(b=>b.external);if(!banks.length){out.status='unresolved';out.note='Mangler ytre parkeringsfelt; forbindelsen til kartlagt vei er uløst.';return out;}
 const region=site?prepareRegion(site.polygons):null,width=s.roadWidth,protectedPolys=[...(site.buildings?.features||[]),...(site.buildings?.exclusions||[]).filter(f=>/water/.test(f.properties?.category||''))].flatMap(f=>localPolygons(f.geometry,site.origin));
 for(const f of [...(site.buildings?.exclusions||[]),...(site.context?.features?.features||[])].filter(f=>/water/.test(f.properties?.category||''))){const lines=f.geometry?.type==='LineString'?[f.geometry.coordinates]:f.geometry?.type==='MultiLineString'?f.geometry.coordinates:[];for(const line of lines)protectedPolys.push(...bands(line.map(p=>toLocal(p,site.origin)),Math.max(4,2*(s.waterBuffer||0))).map(p=>[p]));}
 let best=null,nearest=null;
 for(const bank of banks){const t={x:Math.cos(bank.angle),y:Math.sin(bank.angle)},along=Math.max(0,bank.length/2-width/2),away={x:bank.entry.x-bank.x,y:bank.entry.y-bank.y},n=Math.hypot(away.x,away.y)||1,entry={x:bank.entry.x+away.x/n*.25,y:bank.entry.y+away.y/n*.25},starts=[-1,1].map(sign=>({x:entry.x+sign*t.x*along,y:entry.y+sign*t.y*along,sign}));
  for(const start of starts){const target=nearestMappedRoad(start,roads);if(!target)continue;if(!nearest||target.distance<nearest.distance)nearest={start,target,distance:target.distance};
   const obstacles=[...protectedPolys,...(r.drift?[[r.drift.polygon]]:[]),...(r.logistics.bays||[]).map(b=>[b.polygon]),...(r.units||[]).map(u=>[rect(u,r.w+1,r.d+1)]),...(r.generators||[]).map(g=>[rect(g,10,3)]),...(r.energy&&!r.energy.anchorOnly?[[rect({...r.energy,angle:0},9,6)]]:[]),...(r.logistics.securityOuter.length?[[r.logistics.securityOuter]]:[]),...r.parking.banks.filter(b=>b!==bank).map(b=>[b.polygon]),...bank.slots.map(p=>[p.polygon])];
   const valid=path=>bands(path,width).every(poly=>(!region||containedPolygon(poly,region))&&!obstacles.some(p=>polygonHit(poly,[p])));
   const exit={x:entry.x+start.sign*t.x*(bank.length/2+width/2+1),y:entry.y+start.sign*t.y*(bank.length/2+width/2+1)};const exitTarget=nearestMappedRoad(exit,roads);const candidates=[[start,target],[start,exit,exitTarget],[start,exit,{x:exit.x,y:exitTarget.y},exitTarget],[start,exit,{x:exitTarget.x,y:exit.y},exitTarget]];
   for(const candidate of candidates){const path=candidate.filter((p,i,ps)=>!i||distance(p,ps[i-1])>.01),length=path.slice(1).reduce((n,p,i)=>n+distance(p,path[i]),0);if(path.length<2||!valid(path))continue;if(!best||length<best.length)best={path,length,bankId:bank.id,target:path.at(-1)};}
  }
 }
 if(best){out.status='connected';out.routes=[best.path];out.bankId=best.bankId;out.distance=best.length;out.name=best.target.name;out.note='Konseptadkomst til nærmeste kartlagte kjørbare vei, via ytre parkeringsareal og port. Full bredde kontrollert mot eiendomsgrense og kartlagte hindre; avkjørsel, sikt og kjørespor er ikke godkjent.';}
 else {out.status='unresolved';out.suggestion=nearest?[nearest.start,nearest.target]:null;out.distance=nearest?.distance??null;out.name=nearest?.target.name||'';out.note='Ingen fri forbindelse funnet innen eiendomsgrensen i det avgrensede søket. Stiplet linje viser retning til kartlagt vei, ikke en bygget adkomst. Flytt port/parkering eller avklar tilkomstareal.';}
 return out;
}

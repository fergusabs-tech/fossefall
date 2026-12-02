/** Public source adapters. All coordinates are GeoJSON longitude/latitude (EPSG:4326).
 * Distances are approximate horizontal metres from the selected site anchor, not the parcel boundary.
 */
import {recordedTrees} from './trees.mjs';
const NVE='https://kart.nve.no/enterprise/rest/services';
export const WMS_LAYERS=[
 {id:'nature',name:'Naturvern · Miljødirektoratet',url:'https://kart3.miljodirektoratet.no/arcgis/services/vern/MapServer/WMSServer',layers:'naturvern_omraade',attribution:'© Miljødirektoratet / Naturbase'},
 {id:'naturetypes',name:'Naturtyper · Miljødirektoratet',url:'https://kart.miljodirektoratet.no/arcgis/services/naturtyper_nin/MapServer/WMSServer',layers:'naturtyper_nin_alle',attribution:'© Miljødirektoratet / Naturbase'}
];
export const CONTEXT_CATEGORIES={water:'Vassdrag',residential:'Boligområde',settlement:'Tettsted / bosetting',plant:'Vannkraftverk i drift',wind:'Vindkraftanlegg',solar:'Solkraft / søknader',heat:'Fjernvarmekonsesjonsområde',infrastructure:'Kraftinfrastruktur',road:'Vei',industrial:'Industriområde',nature:'Naturvernområde'};
const SOURCES=[
 {id:'heat',name:'NVE · Fjernvarmekonsesjoner',category:'heat',url:`${NVE}/Mapservices/Varme/MapServer/4`,fields:['anlegg','selskap'],note:'Konsesjonsområder, ikke rørnett eller ledig varmeavtak. Registrert selskapsnavn kan være historisk.'},
 {id:'wind',name:'NVE · Vindkraft',category:'wind',url:`${NVE}/Vindkraft2/MapServer/0`,fields:['anleggnavn'],note:'Registrerte vindkraftanlegg. Se anleggsstatus; nærhet dokumenterer ikke lokal krafttilgang eller avtale.'},
 {id:'solar',name:'NVE · Solkraft / søknader',category:'solar',url:`${NVE}/Solkraft/MapServer/2`,fields:['anleggnavn'],note:'Inkluderer søknader og planer. Ikke en oversikt over bare anlegg i drift. Planlagt effekt er ikke tilgjengelig produksjon.'},
 {id:'nature',name:'Miljødirektoratet · Naturbase',category:'nature',url:'https://kart3.miljodirektoratet.no/arcgis/rest/services/vern/MapServer/0',fields:['navn','offisielt_navn'],note:'Registrerte naturvernområder. Ikke fullstendig kartlegging av all verdifull natur.'},
 {id:'plant',name:'NVE · Vannkraftverk',category:'plant',url:`${NVE}/Vannkraft1/MapServer/0`,where:"status = 'D'",fields:['vannkraftverknavn'],note:'Registrerte vannkraftverk. Avstand sier ikke noe om tilgjengelig nettkapasitet.'},
 {id:'water',name:'NVE · Elvenett',category:'water',url:`${NVE}/Elvenett1/FeatureServer/2`,fields:['elvenavn','elvenavnhierarki'],note:'Avstand til kartlagt elv/bekk-midtlinje, ikke elvebredd, flomsone eller byggegrense.'},
 {id:'infrastructure',name:'NVE · Transformatorstasjoner',category:'infrastructure',url:`${NVE}/Nettanlegg5/FeatureServer/4`,fields:['navn'],note:'Kartlagte transformatorstasjoner. Tilknytningsmulighet og kapasitet er ikke undersøkt.'}
];
function checkOrigin(origin){if(!origin||!Number.isFinite(origin.lat)||!Number.isFinite(origin.lon)||origin.lat<57||origin.lat>72||origin.lon<3||origin.lon>33)throw Error('Velg et sted i Fastlands-Norge.');}
function local(p,origin){return{x:(p[0]-origin.lon)*111320*Math.cos(origin.lat*Math.PI/180),y:-(p[1]-origin.lat)*111320};}
function segment(p,a,b){let dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);}
function inside(p,ring){let yes=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){let a=ring[i],b=ring[j];if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)yes=!yes;}return yes;}
export function geometryDistance(geometry,origin){
 if(!geometry)return Infinity;const p={x:0,y:0},line=c=>{let closest=Infinity;for(let i=1;i<c.length;i++)closest=Math.min(closest,segment(p,local(c[i-1],origin),local(c[i],origin)));return closest;},poly=c=>{const rings=c.map(r=>r.map(v=>local(v,origin)));return rings.length&&inside(p,rings[0])&&!rings.slice(1).some(r=>inside(p,r))?0:c.reduce((min,r)=>Math.min(min,line(r)),Infinity);};
 switch(geometry.type){case'Point':{const q=local(geometry.coordinates,origin);return Math.hypot(q.x,q.y);}case'MultiPoint':return Math.min(...geometry.coordinates.map(c=>geometryDistance({type:'Point',coordinates:c},origin)));case'LineString':return line(geometry.coordinates);case'MultiLineString':return Math.min(...geometry.coordinates.map(line));case'Polygon':return poly(geometry.coordinates);case'MultiPolygon':return Math.min(...geometry.coordinates.map(poly));case'GeometryCollection':return Math.min(...geometry.geometries.map(g=>geometryDistance(g,origin)));default:return Infinity;}
}
const fc=(features=[],meta={})=>({type:'FeatureCollection',features,...meta});
function box(origin,radiusM){let dy=radiusM/111320,dx=dy/Math.cos(origin.lat*Math.PI/180);return{west:origin.lon-dx,south:origin.lat-dy,east:origin.lon+dx,north:origin.lat+dy};}
async function json(url,signal,timeout=18000){const signals=[AbortSignal.timeout(timeout),...(signal?[signal]:[])];const response=await fetch(url,{signal:AbortSignal.any(signals),headers:{Accept:'application/json'}});if(!response.ok)throw Error(`HTTP ${response.status}`);const d=await response.json();if(d.error)throw Error(d.error.message||'Datakilden avviste forespørselen.');return d;}
function arcgisParams(origin,radiusM){const b=box(origin,radiusM);return new URLSearchParams({f:'geojson',where:'1=1',geometry:JSON.stringify({xmin:b.west,ymin:b.south,xmax:b.east,ymax:b.north,spatialReference:{wkid:4326}}),geometryType:'esriGeometryEnvelope',inSR:'4326',outSR:'4326',spatialRel:'esriSpatialRelIntersects',outFields:'*',returnGeometry:'true',resultRecordCount:'1000'});}
async function arcgis(source,origin,radiusM,signal){
 const params=arcgisParams(origin,radiusM);if(source.where)params.set('where',source.where);const url=source.url+'/query?'+params;
 try{const d=await json(url,signal);if(!Array.isArray(d.features))throw Error('Svaret mangler kartobjekter.');
  const countParams=new URLSearchParams(params);countParams.set('f','json');countParams.set('returnCountOnly','true');countParams.delete('resultRecordCount');
  let count;try{count=(await json(source.url+'/query?'+countParams,signal)).count;}catch{}
  const complete=d.exceededTransferLimit!==true&&Number.isInteger(count)&&count===d.features.length;
  const features=d.features.filter(f=>f.geometry).map(f=>({...f,properties:{...f.properties,category:source.category,name:source.fields.map(k=>f.properties?.[k]).find(Boolean)||CONTEXT_CATEGORIES[source.category],source:source.name,sourceUrl:source.url}}));
  return{features,source:{...source,status:complete?'ok':'partial',count:features.length,note:source.note+(!complete?' Ufullstendig svar eller objektantall kunne ikke bekreftes.':'')}};
 }catch(e){return{features:[],source:{...source,status:'error',count:0,note:`Oppslag mislyktes: ${e.message}`}};}
}
function joinWays(segments){const work=segments.filter(x=>x?.length>1).map(x=>x.slice()),rings=[];const eq=(a,b)=>a[0]===b[0]&&a[1]===b[1];while(work.length){let ring=work.shift(),changed=true;while(!eq(ring[0],ring.at(-1))&&changed){changed=false;for(let i=0;i<work.length;i++){let s=work[i];if(eq(ring.at(-1),s[0])){ring.push(...s.slice(1));work.splice(i,1);changed=true;break;}if(eq(ring.at(-1),s.at(-1))){s=s.toReversed();ring.push(...s.slice(1));work.splice(i,1);changed=true;break;}}}if(ring.length>=4&&eq(ring[0],ring.at(-1)))rings.push(ring);}return rings;}
export function osmFeatures(elements,buildingsOnly=false){
 const nodes=new Map(elements.filter(e=>e.type==='node').map(e=>[e.id,[e.lon,e.lat]])),ways=new Map(elements.filter(e=>e.type==='way').map(e=>[e.id,e.geometry?.map(p=>[p.lon,p.lat])||e.nodes?.map(id=>nodes.get(id))]));let skipped=0;const features=[];
 for(const e of elements){const t=e.tags||{};let category=buildingsOnly?(t.building?'building':t.landuse==='forest'||t.natural==='wood'?'forest':t.highway?'landscape-road':t.power==='line'||t.power==='minor_line'?'landscape-power':t.waterway?'landscape-waterway':t.natural==='water'||t.natural==='wetland'||['reservoir','basin'].includes(t.landuse)?'landscape-water':['industrial','commercial','retail','residential','construction','railway','farmland','farmyard'].includes(t.landuse)||t.amenity==='parking'||t.building?'landscape-built':t.railway?'landscape-rail':null):t.landuse==='residential'?'residential':t.landuse==='industrial'||t.man_made==='works'?'industrial':t.place&&['city','town','village','hamlet'].includes(t.place)?'settlement':t.highway&&['motorway','trunk','primary','secondary','tertiary','unclassified','residential','service'].includes(t.highway)?'road':null;if(!category)continue;
  let geometry;
  if(e.type==='node'&&Number.isFinite(e.lon)&&Number.isFinite(e.lat))geometry={type:'Point',coordinates:[e.lon,e.lat]};
  if(e.type==='way'){const coords=e.geometry?.map(p=>[p.lon,p.lat])||e.nodes?.map(id=>nodes.get(id));if(coords?.length>1&&coords.every(p=>p?.every(Number.isFinite))){const closed=coords.length>3&&coords[0][0]===coords.at(-1)[0]&&coords[0][1]===coords.at(-1)[1];geometry={type:closed&&!['road','landscape-road','landscape-power','landscape-waterway','landscape-rail'].includes(category)?'Polygon':'LineString',coordinates:closed&&!['road','landscape-road','landscape-power','landscape-waterway','landscape-rail'].includes(category)?[coords]:coords};}}
  if(e.type==='relation'){
   const members=(e.members||[]).filter(m=>m.type==='way').map(m=>({...m,coords:m.geometry?.map(p=>[p.lon,p.lat])||ways.get(m.ref)}));
   if(members.some(m=>!m.coords||m.coords.some(p=>!p))){skipped++;continue;}
   const outer=joinWays(members.filter(m=>m.role!=='inner').map(m=>m.coords)),inner=joinWays(members.filter(m=>m.role==='inner').map(m=>m.coords));
   if(outer.length){const polygons=outer.map(r=>[r,...inner.filter(h=>inside({x:h[0][0],y:h[0][1]},r.map(p=>({x:p[0],y:p[1]}))))]);geometry=polygons.length===1?{type:'Polygon',coordinates:polygons[0]}:{type:'MultiPolygon',coordinates:polygons};}
  }
  if(!geometry){skipped++;continue;}
  features.push({type:'Feature',id:`osm-${e.type}-${e.id}`,geometry,properties:{...t,category,name:t.name||t.ref||(category==='building'?'Bygning':CONTEXT_CATEGORIES[category]),source:'OpenStreetMap',sourceUrl:`https://www.openstreetmap.org/${e.type}/${e.id}`,heightM:Number.isFinite(Number(t.height))&&Number(t.height)>0?Number(t.height):null}});
 }return{features,skipped};
}
async function osmContext(origin,radiusM,signal){const source={id:'osm',name:'OpenStreetMap',url:'https://www.openstreetmap.org/copyright',categories:['residential','industrial','settlement','road'],note:'Frivillig kartlegging; ufullstendig dekning. Bosettingsnavn er ikke SSBs tettstedsavgrensning.'};
 const a=`(around:${Math.round(radiusM)},${origin.lat},${origin.lon})`,query=`[out:json][timeout:15];(nwr[landuse~"^(residential|industrial)$"]${a};nwr[man_made=works]${a};nwr[place~"^(city|town|village|hamlet)$"]${a};way[highway~"^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|service)$"]${a};);out tags geom;`;
 const failures=[];for(const endpoint of ['https://overpass-api.de/api/interpreter','https://overpass.private.coffee/api/interpreter']){if(signal?.aborted)break;try{const url=new URL(endpoint);url.searchParams.set('data',query);const d=await json(url,signal,20000);if(!Array.isArray(d.elements)||d.remark)throw Error(d.remark||'Mangler kartobjekter');const parsed=osmFeatures(d.elements);return{features:parsed.features,source:{...source,status:parsed.skipped?'partial':'ok',count:parsed.features.length,note:source.note+(parsed.skipped?` ${parsed.skipped} objekter uten komplett geometri ble utelatt.`:'')}};}catch(e){failures.push(e.message);}}
 if(!signal?.aborted){try{const coveredRadius=Math.min(radiusM,750),b=box(origin,coveredRadius),u=new URL('https://www.openstreetmap.org/api/0.6/map.json');u.searchParams.set('bbox',`${b.west},${b.south},${b.east},${b.north}`);const d=await json(u,signal,18000);if(!Array.isArray(d.elements))throw Error('Mangler kartobjekter');const parsed=osmFeatures(d.elements),complete=coveredRadius===radiusM&&!parsed.skipped;return{features:parsed.features,source:{...source,status:complete?'ok':'partial',count:parsed.features.length,note:source.note+` Overpass var utilgjengelig. Reservekilden dekker kun et kartutsnitt ${Math.round(coveredRadius*2)} × ${Math.round(coveredRadius*2)} m rundt valgt punkt; fjernere objekter er ikke undersøkt.`}};}catch(e){failures.push(e.message);}}
 return{features:[],source:{...source,status:'error',count:0,note:'Oppslag mislyktes: '+failures.join('; ')}};
}
export async function fetchContext(origin,radiusM=3000,signal){
 checkOrigin(origin);if(!Number.isFinite(radiusM)||radiusM<100||radiusM>10000)throw Error('Søkeradius må være 100–10 000 m.');
 const result=await Promise.all([...SOURCES.map(s=>arcgis(s,origin,radiusM,signal)),osmContext(origin,radiusM,signal)]);if(signal?.aborted)throw signal.reason;
 const features=result.flatMap(r=>r.features).map(f=>({...f,properties:{...f.properties,distanceM:geometryDistance(f.geometry,origin)}})).filter(f=>Number.isFinite(f.properties.distanceM)&&f.properties.distanceM<=radiusM);
 const sources=result.map(r=>r.source),rows=Object.entries(CONTEXT_CATEGORIES).map(([category,label])=>{const source=sources.find(s=>s.category===category||s.categories?.includes(category)),found=features.filter(f=>f.properties.category===category).sort((a,b)=>a.properties.distanceM-b.properties.distanceM)[0];return{category,label,name:found?.properties.name||null,distanceM:found?.properties.distanceM??null,status:source?.status==='error'?'error':source?.status==='partial'?'partial':found?'found':'none',source:source?.name,url:found?.properties.sourceUrl||source?.url,note:source?.note};});
 return{features:fc(features),rows,sources,radiusM,at:new Date().toISOString(),origin:{...origin},distanceBasis:'Omtrentlig horisontal avstand fra stedets valgte punkt til nærmeste registrerte geometri innen søkeradius. Ingen tilgjengelighets- eller kapasitetsvurdering.'};
}
export async function fetchBuildings(origin,extentM=500,signal){
 checkOrigin(origin);if(!Number.isFinite(extentM)||extentM<50||extentM>1500)throw Error('Bygningsutsnitt må være 50–1 500 m.');const b=box(origin,extentM/2),u=new URL('https://www.openstreetmap.org/api/0.6/map.json');u.searchParams.set('bbox',`${b.west},${b.south},${b.east},${b.north}`);
 const d=await json(u,signal,25000);if(!Array.isArray(d.elements))throw Error('Bygningskilden returnerte ikke kartobjekter.');const parsed=osmFeatures(d.elements,true);
 return fc(parsed.features.filter(f=>f.properties.category==='building'),{exclusions:parsed.features.filter(f=>f.properties.category.startsWith('landscape-')),forests:parsed.features.filter(f=>f.properties.category==='forest'),trees:recordedTrees(d.elements,origin),source:'OpenStreetMap',sourceUrl:u.href,at:new Date().toISOString(),status:parsed.skipped?'partial':'ok',note:'Bygningsomriss og registrerte enkelttrær fra OSM, ikke komplett matrikkel- eller treregister. Manglende høyder kan forekomme.',skipped:parsed.skipped});
}

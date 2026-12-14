import {toGeo,toLocal,localPolygons,ringArea,inPolygons,validateSite} from './geo.mjs';
export async function jsonFetch(url,signal){const r=await fetch(url,{signal:signal?AbortSignal.any([signal,AbortSignal.timeout(30000)]):AbortSignal.timeout(30000)});if(!r.ok)throw Error(`Datakilden svarte ${r.status}. Prøv igjen senere.`);const j=await r.json();if(j.error)throw Error(j.error.message||'Feil fra datakilden.');return j;}
const propertyBase='https://api.kartverket.no/eiendom/v1/';
export async function searchPlace(q,signal){
 q=q.trim();const match=q.match(/^(\d{4})[\s-]+(\d+)\/(\d+)(?:\/(\d+))?(?:\/(\d+))?$/);
 if(match){const id=`${match[1]}-${match[2]}/${match[3]}/${match[4]||0}/${match[5]||0}`,url=propertyBase+'geokoding?'+new URLSearchParams({matrikkelnummer:id,omrade:true,utkoordsys:4258});const data=await jsonFetch(url,signal);return (data.features||[]).filter(f=>['Polygon','MultiPolygon'].includes(f.geometry?.type)).map((feature,i)=>({label:`${id} · teig ${i+1}`,feature,sourceUrl:url}));}
 if(/^\d+\/\d+$/.test(q))throw Error('Gårds-/bruksnummer trenger kommunenummer. Bruk for eksempel 0301-131/26.');
 const data=await jsonFetch('https://ws.geonorge.no/adresser/v1/sok?'+new URLSearchParams({sok:q,treffPerSide:8,fuzzy:true}),signal);
 return (data.adresser||[]).map(a=>({label:`${a.adressetekst}, ${a.postnummer} ${a.poststed}`,lat:a.representasjonspunkt.lat,lon:a.representasjonspunkt.lon,propertyId:`${a.kommunenummer}-${a.gardsnummer}/${a.bruksnummer}/${a.festenummer||0}`}));
}
export async function parcelsAt(lat,lon,signal){const url=propertyBase+'punkt/omrader?'+new URLSearchParams({nord:lat,ost:lon,koordsys:4258,utkoordsys:4258,radius:80,maksTreff:100});return {data:await jsonFetch(url,signal),sourceUrl:url};}
export function featureSite(feature,sourceUrl,label,anchor){
 const coords=feature.geometry.type==='Polygon'?feature.geometry.coordinates[0]:feature.geometry.coordinates.flatMap(p=>p[0]);const lon=(Math.min(...coords.map(p=>p[0]))+Math.max(...coords.map(p=>p[0])))/2,lat=(Math.min(...coords.map(p=>p[1]))+Math.max(...coords.map(p=>p[1])))/2,origin=anchor||{lat,lon},polygons=localPolygons(feature.geometry,origin);
 return validateSite({schema:'modulverksted.site.v1',label:label||`Eiendom ${feature.properties?.kommunenummer||''}-${feature.properties?.matrikkelnummertekst||''}`,origin,feature,polygons,areaM2:polygons.reduce((a,p)=>a+ringArea(p[0])-p.slice(1).reduce((v,r)=>v+ringArea(r),0),0),source:'Kartverket · åpent eiendoms-API',sourceUrl,fetchedAt:new Date().toISOString(),guide:[],buildings:{type:'FeatureCollection',features:[]},context:null,crs:'EPSG:4258 til lokal tilnærmet meterprojeksjon; x øst, y sør',boundaryNote:'Publisert teigområde; kan inneholde hjelpelinjer. Ikke oppmålt byggegrense eller offisielt matrikkelareal.'});
}
export async function fetchTerrain(site,extent=600,progress=()=>{},signal){
 const n=25,spacing=extent/(n-1),half=extent/2,points=Array.from({length:n*n},(_,i)=>toGeo({x:-half+(i%n)*spacing,y:-half+Math.floor(i/n)*spacing},site.origin)),heights=Array(n*n).fill(null),datasets=new Set();
 for(let start=0;start<points.length;start+=50){
  const data=await jsonFetch('https://ws.geonorge.no/hoydedata/v1/punkt?'+new URLSearchParams({koordsys:4258,punkter:JSON.stringify(points.slice(start,start+50))}),signal);
  // Match by coordinates: API order is not a contract. Missing cells stay null.
  for(const p of data.punkter||[]){if(![p.x,p.y,p.z].every(Number.isFinite))continue;const q=toLocal([p.x,p.y],site.origin),col=Math.round((q.x+half)/spacing),row=Math.round((q.y+half)/spacing);if(col<0||row<0||col>=n||row>=n||Math.hypot(q.x-(-half+col*spacing),q.y-(-half+row*spacing))>.1)continue;heights[row*n+col]=p.z;datasets.add(p.datakilde);}
  progress(Math.min(points.length,start+50),points.length);
 }
 const zs=heights.filter(Number.isFinite);if(!zs.length)throw Error('Ingen terrenghøyder i utsnittet.');const datumM=Math.min(...zs);
 return {schema:'modulverksted.terrain.v1',origin:[-half,-half],nx:n,ny:n,spacing,heights:heights.map(z=>z==null?null:z-datumM),datumM,geographicOrigin:site.origin,source:`Kartverket høydedata · ${[...datasets].join(', ')} · ${spacing.toFixed(1)} m prøverutenett`,sourceUrl:'https://ws.geonorge.no/hoydedata/v1/',crs:site.crs,fetchedAt:new Date().toISOString(),coverage:zs.length/points.length};
}

import {planDrift,checkDrift,planArrival} from './arrival.mjs';
import {fitTerrain} from './terrain-fit.mjs';
import {tightRoad} from './tight-road.mjs';
import {MAX_UNITS} from './capacity.mjs';
import {layoutOnGuide} from './guide-layout.mjs';
import {infrastructureQuantities,minimumRadius} from './infrastructure.mjs';
import {planSiteAccess} from './site-access.mjs';
import {spacePattern,clearanceIssue} from './plate-clearance.mjs';
import {applyPlateGroups,validatePlateGroups} from './plate-groups.mjs';
import {verticalOverlap} from './module-tools.mjs';
import {simplifyAlignment} from './alignment.mjs';
import {moduleBounds,padBox,resolveRect} from './footprint.mjs';
import {parkingEditDefaults,validateParkingEdits,applyParkingEdits} from './parking-edit.mjs';
import {civilDefaults,validateCivil,designCivil,groundAt} from './civil.mjs';
import {planParking} from './parking.mjs';
import {validateSketches} from './editor.mjs';
import {driveDefaults,validateDrive} from './tracking.mjs';
import {roadDefaults,validateRoads,roundLoop,roadLogistics,roundedHull,hull,signedArea,equipmentRoadChecks,generatorAccess,offsetLoop,cleanLoop} from './roads.mjs';
import {rotate,spatialDefaults,hierarchy,generatorPositions,generatorConflict,validateSpatial} from './spatial.mjs';
import {alongPath,pathLength,inPolygons,ringArea,localPolygons,samplePath,segmentDistance,inRing} from './geo.mjs';
import {armadaGensets,armadaTrafo,moduleLayout,roadContour,siteChecks} from './layout.mjs';
export const PATTERNS={courtyard:'Tun',spine:'Ryggrad',row:'Rekke',circle:'Sirkel',arc:'Bue',snake:'Slange',cluster:'Klynge',campus:'Campus',stack:'Stabel',angled:'Vinklet',herringbone:'Fiskeben',cross:'Kryss',boundary:'Langs eiendomsgrense',guide:'Langs føringslinje'};
export const TERRAIN={flat:'Flatt',slope:'Dalside',valley:'Dalbunn',ridge:'Rygg',terrace:'Terrasser',import:'Importert terreng'};
export const defaults={...parkingEditDefaults,...civilDefaults,sketchPolygons:[],plateGroups:[],...driveDefaults,...spatialDefaults,...roadDefaults,pattern:'spine',count:4,targetMW:7,pue:1.2,gap:12,angle:30,rotation:0,offsetX:0,offsetY:0,followOffset:15,setback:10,waterBuffer:20,innerPattern:'parallel',innerAngle:20,moduleEdits:{},unitCompositions:{},terrain:'flat',slope:8,foundation:'slab',clearance:3,roadWidth:9,maxGrade:10,maxSupport:4,view:'3d',layers:{technical:true,structure:true,roads:true,architecture:false}};
const fact=(value,status,source='')=>({value,status,source});
export function seedCatalog(){return {schema:'modulverksted.catalog.v1',revision:'2026-11-29',source:'https://www.armada.ai/product/leviathan',unit:{id:'leviathan-reference',name:'Leviathan · referanse',length:fact(36.3,'published'),width:fact(13.6,'published'),height:fact(null,'missing'),illustrationHeight:4.5,itMW:1.77,gpuRacks:8,networkRacks:4,stackable:fact(null,'missing'),reconfigurable:fact(null,'missing')},modules:[
 {id:'C',name:'Compute',illustration:[13.72,2.44,2.9]}, {id:'P',name:'Kraft / UPS',illustration:[13.72,2.44,2.9]}, {id:'B',name:'Batterier',illustration:null}, {id:'K',name:'CDU / mekanisk',illustration:[6.06,2.44,2.9]}, {id:'H',name:'Utvendige kjølere',illustration:[8,2.05,1.9]}, {id:'T',name:'Transformator',illustration:null},{id:'G',name:'Reservekraft',illustration:null},{id:'N',name:'Nettverk / fiber',illustration:null}
 ].map(m=>({...m,dimensions:fact(null,'missing'),operatingMassKg:fact(null,'missing'),supportPoints:fact(null,'missing'),serviceEnvelope:fact(null,'missing'),connectionPorts:fact(null,'missing'),capacity:fact(null,'missing'),documentRevision:fact(null,'missing')}))};}
export function validateCatalog(c){
 if(!c||c.schema!=='modulverksted.catalog.v1'||!c.unit||!Array.isArray(c.modules))throw Error('Ukjent katalogformat. Bruk katalogmalen.');
 for(const k of ['length','width'])if(!Number.isFinite(c.unit[k]?.value)||c.unit[k].value<=0||c.unit[k].value>200)throw Error('Enhetsmål må være positive og under 200 m.');
 if(!Number.isFinite(c.unit.itMW)||c.unit.itMW<=0||c.unit.itMW>1000)throw Error('Ugyldig IT-effekt.');
 if(c.unit.height?.value!=null&&(!Number.isFinite(c.unit.height.value)||c.unit.height.value<=0||c.unit.height.value>100))throw Error('Ugyldig høyde.');
 if(c.unit.illustrationHeight!=null&&(!Number.isFinite(c.unit.illustrationHeight)||c.unit.illustrationHeight<=0||c.unit.illustrationHeight>100))throw Error('Ugyldig illustrasjonshøyde.');
 const ids=['C','P','B','K','H','T','G','N'];if(ids.some(id=>!c.modules.some(m=>m.id===id)))throw Error('Katalogen mangler nødvendige modul-ID-er.');
 for(const m of c.modules){
  if(m.illustration!=null&&(!Array.isArray(m.illustration)||m.illustration.length!==3||!m.illustration.every(x=>Number.isFinite(x)&&x>0&&x<200)))throw Error('Ugyldige illustrasjonsmål.');
  for(const field of ['dimensions','operatingMassKg','supportPoints','serviceEnvelope','connectionPorts','capacity','documentRevision']){
   const f=m[field];if(!f||!['missing','published','supplier','assumed'].includes(f.status))throw Error('Ugyldig datastatus i '+m.id);
   if(f.status==='supplier'&&(!f.source||f.value==null))throw Error('Leverandørdata trenger verdi og kildehenvisning.');
  }
  if(m.dimensions.value!=null&&(!Array.isArray(m.dimensions.value)||m.dimensions.value.length!==3||!m.dimensions.value.every(x=>Number.isFinite(x)&&x>0&&x<200)))throw Error('Mål må være [lengde, bredde, høyde] i meter.');
 }
 return c;
}
export function validateTerrain(t){
 if(!t||t.schema!=='modulverksted.terrain.v1'||!Array.isArray(t.origin)||t.origin.length!==2||!t.origin.every(Number.isFinite)||!Number.isInteger(t.nx)||!Number.isInteger(t.ny)||t.nx<2||t.ny<2||t.nx*t.ny>40000||!Number.isFinite(t.spacing)||t.spacing<=0||!Array.isArray(t.heights)||t.heights.length!==t.nx*t.ny||!t.heights.every(v=>v===null||Number.isFinite(v))||!t.heights.some(Number.isFinite)||typeof t.source!=='string'||!t.source.trim())throw Error('Terreng: krev regelmessig rutenett, gyldige høyder og kilde. Maks. 40 000 punkter.');
 return t;
}
export function elevation(x,y,s,t){
 if(s.terrain==='import'){
  if(!t)return null;const fx=(x-t.origin[0])/t.spacing,fy=(y-t.origin[1])/t.spacing;
  if(fx<0||fy<0||fx>t.nx-1||fy>t.ny-1)return null;
  const ix=Math.min(t.nx-2,Math.floor(fx)),iy=Math.min(t.ny-2,Math.floor(fy)),a=fx-ix,b=fy-iy,h=(i,j)=>t.heights[j*t.nx+i];
  if([h(ix,iy),h(ix+1,iy),h(ix,iy+1),h(ix+1,iy+1)].some(v=>v==null))return null;
  return h(ix,iy)*(1-a)*(1-b)+h(ix+1,iy)*a*(1-b)+h(ix,iy+1)*(1-a)*b+h(ix+1,iy+1)*a*b;
 }
 const g=s.slope/100;
 return s.terrain==='slope'?x*g:s.terrain==='valley'?Math.abs(x)*g:s.terrain==='ridge'?-Math.abs(x)*g:s.terrain==='terrace'?Math.floor(x/35)*35*g:0;
}
export function finishedElevation(x,y,s,t,result){return groundAt(result?.civil,{x,y},p=>elevation(p.x,p.y,s,t));}
export function transform(p,u){const c=Math.cos(u.angle),s=Math.sin(u.angle);return {x:u.x+p.x*c-p.y*s,y:u.y+p.x*s+p.y*c};}
export function corners(u,w,d,pad=0){const resolved=resolveRect(u,w,d);u=resolved.pose;w=resolved.w;d=resolved.d;return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>transform({x:a*(w/2+pad),y:b*(d/2+pad)},u));}
export function overlap(a,b){
 for(const poly of [a,b])for(let i=0;i<4;i++){
  const p=poly[i],q=poly[(i+1)%4],axis={x:p.y-q.y,y:q.x-p.x},pa=a.map(v=>v.x*axis.x+v.y*axis.y),pb=b.map(v=>v.x*axis.x+v.y*axis.y);
  if(Math.max(...pa)<=Math.min(...pb)+1e-7||Math.max(...pb)<=Math.min(...pa)+1e-7)return false;
 }return true;
}
export function valleyNormal(s,t,cx=0,cy=0){
 if(s.terrain==='valley')return {x:1,y:0,origin:0};if(s.terrain!=='import'||!t)return null;
 const r=Math.max(30,Math.min(80,t.spacing*3)),z=elevation(cx,cy,s,t),xp=elevation(cx+r,cy,s,t),xm=elevation(cx-r,cy,s,t),yp=elevation(cx,cy+r,s,t),ym=elevation(cx,cy-r,s,t),pp=elevation(cx+r,cy+r,s,t),pm=elevation(cx+r,cy-r,s,t),mp=elevation(cx-r,cy+r,s,t),mm=elevation(cx-r,cy-r,s,t);
 if([z,xp,xm,yp,ym,pp,pm,mp,mm].some(v=>v==null))return null;
 const xx=(xp+xm-2*z)/(r*r),yy=(yp+ym-2*z)/(r*r),xy=(pp-pm-mp+mm)/(4*r*r),root=Math.hypot(xx-yy,2*xy),major=(xx+yy+root)/2,minor=(xx+yy-root)/2;
 if(major<.0002||major<3*Math.abs(minor))return null;const a=.5*Math.atan2(2*xy,xx-yy),normal={x:Math.cos(a),y:Math.sin(a)},left=elevation(cx-r*normal.x,cy-r*normal.y,s,t),right=elevation(cx+r*normal.x,cy+r*normal.y,s,t);
 if(left==null||right==null||left<z+.5||right<z+.5)return null;return {...normal,origin:cx*normal.x+cy*normal.y};
}
export function generate(s,catalog=seedCatalog(),terrain=null,site=null){
 s={...defaults,...s};validateRoads(s);
 if(s.armada){
  s.armada={...s.armada,designPue:s.pue};
  if(s.genAuto!==false)s.generatorCount=s.count*armadaGensets(s.armada);
 }const n=s.count,components=Array.from({length:n},(_,i)=>moduleLayout(s,catalog,`U${i+1}`)),componentCorners=components.flatMap(ms=>ms.flatMap(m=>corners(m,m.w,m.d)));
 const w=catalog.unit.length.value,d=catalog.unit.width.value,h=catalog.unit.height.value||catalog.unit.illustrationHeight||4.5,dx=w+s.gap,dy=d+s.gap,us=[];
 let moduleConflicts=0;for(const ms of components)for(let i=0;i<ms.length;i++)for(let j=i+1;j<ms.length;j++)if(verticalOverlap(ms[i],ms[j])&&overlap(corners(ms[i],ms[i].w,ms[i].d),corners(ms[j],ms[j].w,ms[j].d)))moduleConflicts++;
 const add=(x,y,a=0,level=0)=>us.push({id:`U${us.length+1}`,x,y,angle:a,level,pad:moduleBounds(components[us.length].map(m=>m.id.startsWith('H')&&s.coolingMode==='canopy'?{...m,w:m.w+2,d:m.d+2}:m.id.startsWith('H')&&s.coolingMode==='deck'?{...m,w:m.w+1,d:m.d+1}:m)),envelopeW:w,envelopeD:d});
 const rad=s.angle*Math.PI/180;
 let guide=null,guideShort=false;
 if(s.pattern==='boundary'&&site){guide=[...site.polygons].sort((a,b)=>ringArea(b[0])-ringArea(a[0]))[0]?.[0];}
 if(s.pattern==='guide')guide=s.guidePath?.length?s.guidePath:site?.guide;
 for(let i=0;i<n;i++){
  if(s.pattern==='boundary'||s.pattern==='guide'){
   if(!guide||guide.length<2){add((i-(n-1)/2)*dx,0);guideShort=true;continue;}
   const length=pathLength(guide),spacing=s.pattern==='boundary'?length/n:dx,at=s.pattern==='boundary'?(i+.5)*spacing:w/2+i*spacing;guideShort ||= s.pattern==='boundary'?spacing<dx:at+w/2>length;
   const p=alongPath(guide,at),nx=-Math.sin(p.angle),ny=Math.cos(p.angle);let offset=s.pattern==='boundary'?d/2+s.clearance+s.setback:s.followOffset;
   if(s.pattern==='boundary'&&!inPolygons({x:p.x+nx*offset,y:p.y+ny*offset},site.polygons))offset=-offset;
   add(p.x+nx*offset,p.y+ny*offset,p.angle);
  }else if(s.pattern==='courtyard'){const back=Math.max(1,Math.round(n/3)),sideCount=Math.ceil((n-back)/2),courtW=Math.max(2*dx,back*dx),courtD=Math.max(2*dy,sideCount*dx);if(i<back)add((i-(back-1)/2)*dx,-courtD/2);else {const k=i-back,side=k%2?1:-1,j=Math.floor(k/2);add(side*courtW/2,-courtD/2+dx*(j+1),Math.PI/2);}}else if(s.pattern==='row')add((i-(n-1)/2)*dx,0);
  else if(s.pattern==='spine')add((i%2?1:-1)*(w/2+s.gap/2),Math.floor(i/2)*dy,i%2?Math.PI:0);
  else if(s.pattern==='circle'||s.pattern==='arc'){
   const full=s.pattern==='circle',step=full?2*Math.PI/n:Math.PI/Math.max(1,n-1),a=full?i*step:-Math.PI/2+i*step,R=Math.max(dx, n*(Math.hypot(w,d)+s.gap)/(full?2*Math.PI:Math.PI));
   add(Math.cos(a)*R,Math.sin(a)*R,a+Math.PI/2);
  }else if(s.pattern==='snake'){const y=(i-(n-1)/2)*dy,x=Math.sin(i*.85)*dx*.65;add(x,y,Math.atan2(1,.65*dx*.85/dy*Math.cos(i*.85))-Math.PI/2);}
  else if(s.pattern==='cluster'){const cols=Math.ceil(Math.sqrt(n));add((i%cols)*dx,Math.floor(i/cols)*dy,(i%2)*Math.PI);}
  else if(s.pattern==='campus'){const g=Math.floor(i/4),q=i%4;add((g%2)*(2*dx+20)+(q%2)*dx,Math.floor(g/2)*(2*dy+20)+Math.floor(q/2)*dy);}
  else if(s.pattern==='stack'){const k=Math.floor(i/2);add(k*dx,0,0,i%2);}
  else if(s.pattern==='angled')add(i*dx*.95,i*dy*.4,(i%2?rad:-rad));
  else if(s.pattern==='herringbone'){
   const side=i%2?1:-1;
   if(s.fishCompact){
    // A row advances parallel to the spine. The transverse clear distance
    // between neighbours is pitch*cos(angle). Account for both service belts.
    const band=Math.max(s.gap,2*s.clearance)+.35,cs=Math.cos(rad),sn=Math.sin(rad);
    const span=(w+1+band)*cs+(d+1+band)*sn;
    const pitch=Math.min((d+1+band)/Math.max(.01,cs),(w+1+band)/Math.max(.01,sn));
    add(side*span/2,Math.floor(i/2)*pitch,side*rad+(side>0?Math.PI:0));
   }else add(side*(w/2+s.gap),Math.floor(i/2)*(w*Math.sin(rad)+d+s.gap),side*rad);
  }
  else if(s.pattern==='cross'){const arm=i%4,k=Math.floor(i/4),a=arm*Math.PI/2;add(Math.cos(a)*(dx*(k+1)),Math.sin(a)*(dx*(k+1)),a);}
 }
 let guideLayout=null;if(s.pattern==='guide'&&guide?.length>1){guideLayout=layoutOnGuide(guide,us,s.gap,s.followOffset);guideShort=!guideLayout.fits;for(let i=0;i<guideLayout.units.length;i++)Object.assign(us[i],guideLayout.units[i]);if(!guideLayout.fits){const end=alongPath(guide,pathLength(guide));for(let i=guideLayout.units.length;i<us.length;i++){const at=(i-guideLayout.units.length+1)*dx;Object.assign(us[i],{x:end.x+Math.cos(end.angle)*at,y:end.y+Math.sin(end.angle)*at,angle:end.angle});}}}
 const attached=['boundary','guide'].includes(s.pattern);if(!attached)spacePattern(us,s.gap);const center=attached?{x:0,y:0}:{x:us.reduce((v,u)=>v+u.x,0)/n,y:us.reduce((v,u)=>v+u.y,0)/n};
 const rotation=attached?0:s.rotation*Math.PI/180;
 const slots=s.pattern==='herringbone'?us.map(u=>({...u})):[];
 if(slots.length)hierarchy(slots,{...s,fieldEdits:{},unitEdits:{}},center,rotation,w,d);
 const fields=hierarchy(us,s,center,rotation,w,d);const ungroupedUnits=us.map(u=>({...u}));const plateGroups=applyPlateGroups(us,s.plateGroups);for(const f of fields){const members=us.filter(u=>u.fieldId===f.id);if(!members.some(u=>u.plateGroup))continue;f.x=members.reduce((a,u)=>a+u.x,0)/members.length;f.y=members.reduce((a,u)=>a+u.y,0)/members.length;}
 let cut=0,fill=0,maxSupport=0,missing=0;
 for(const u of us){
  const box=padBox(u),sample=[];for(let a=0;a<5;a++)for(let b=0;b<5;b++){const p=transform({x:(a/4-.5)*box.w,y:(b/4-.5)*box.d},box);sample.push(elevation(p.x,p.y,s,terrain));}
  if(sample.some(v=>v==null)){missing++;u.z=0;u.terrainMissing=true;continue;}
  const mn=Math.min(...sample),mx=Math.max(...sample),base=s.foundation==='columns'?mx+.25:s.padMode==='cut'?mn:s.padMode==='top'?mx:sample.reduce((a,b)=>a+b,0)/sample.length;
  u.rawBase=base;u.rawMax=mx;u.padShift=s.foundation==='slab'?base-sample.reduce((a,b)=>a+b,0)/sample.length:0;u.base=!s.padTerrainFit&&Number.isFinite(s.fixedPadBases?.[u.id])?s.fixedPadBases[u.id]:base+s.padOffset+(s.padLevels?.[u.id]||0);u.z=u.base+u.level*(h+2);u.support=mx-mn+.25;maxSupport=Math.max(maxSupport,u.support);
  if(!u.level&&s.foundation==='slab')for(const z of sample){const delta=base-z;if(delta>0)fill+=delta*box.w*box.d/25;else cut-=delta*box.w*box.d/25;}
 }
 const all=us.flatMap(u=>corners(u,w+1,d+1));const bounds={minX:Math.min(...all.map(p=>p.x)),maxX:Math.max(...all.map(p=>p.x)),minY:Math.min(...all.map(p=>p.y)),maxY:Math.max(...all.map(p=>p.y))};
 let collisions=0,serviceConflicts=0;
 for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
  const a=us[i],b=us[j];if(a.level!==b.level)continue;
  if(overlap(corners(a,w+1,d+1),corners(b,w+1,d+1)))collisions++;
  else if(overlap(corners(a,w+1,d+1,s.clearance),corners(b,w+1,d+1,s.clearance)))serviceConflicts++;
 }
 const footprints=us.map(padBox);const margin=Math.max(s.clearance,s.civilGrading&&s.foundation==='slab'?s.padWorkOffset:0)+s.roadWidth/2+s.roadGap+.5+s.turnRadius*(1-Math.SQRT1_2),B=bounds;
 const central=s.pattern==='circle'&&n>=3,energy=central?{x:s.offsetX,y:s.offsetY}:transform({x:0,y:-d/2-18-s.clearance},us[0]);
 // Keep the old coordinate only as a reference for saved generator edits.
 energy.anchorOnly=!!s.armada;
 const shared=energy.anchorOnly?null:energy;
 const transformers=us.flatMap((u,i)=>components[i].filter(m=>/^T\d*$/.test(m.id)).map(m=>({
  ...transform(m,u),id:u.id+'-'+m.id,unitId:u.id,w:m.w,d:m.d,angle:u.angle+m.angle,mva:armadaTrafo(s.armada).mva
 })));
 const generators=generatorPositions({energy,fields,units:us},s);
 let road,curve,drift=null;
 if(s.closeRoad!==false){
  curve=tightRoad(footprints,shared,generators,s);road=curve.line;
  if(s.driftEnabled){
   drift=planDrift(s,footprints,generators,shared,road,site,(x,y)=>elevation(x,y,s,terrain));
   const near=drift.polygon.every(p=>p.x>B.minX-120&&p.x<B.maxX+120&&p.y>B.minY-120&&p.y<B.maxY+120);
   if(near){
    curve=tightRoad([...footprints,drift],shared,generators,s);road=curve.line;
   }
  }
 }else{
 if(central&&!plateGroups.length&&!Object.keys(s.fieldEdits||{}).length&&!Object.keys(s.unitEdits||{}).length){const cx=s.offsetX,cy=s.offsetY,R=Math.max(s.turnRadius,Math.max(...us.flatMap(u=>corners(u,w+1,d+1)).map(p=>Math.hypot(p.x-cx,p.y-cy)))+margin);road=Array.from({length:97},(_,i)=>({x:cx+R*Math.cos(i*Math.PI/48),y:cy+R*Math.sin(i*Math.PI/48)}));}else road=roadContour([...footprints,...(s.pattern==='cross'?[{x:s.offsetX,y:s.offsetY,w:2,d:2,angle:0}]:[]),...(shared?[{...energy,y:energy.y+3,w:14,d:16,angle:0}]:generators)],w+1,d+1,margin,true);
 const platePoints=[...us.flatMap(u=>corners(u,w+1,d+1)),...(shared?corners({...energy,y:energy.y+3,angle:0},14,16):generators.flatMap(g=>corners(g,10,3)))],compact=['row','spine','cluster','campus','courtyard'].includes(s.pattern)&&(!Object.keys(s.fieldEdits||{}).length&&!Object.keys(s.unitEdits||{}).length||Math.abs(signedArea(hull(road)))/Math.abs(signedArea(road))<1.5);
 const pureCircle=central&&!plateGroups.length&&!Object.keys(s.fieldEdits||{}).length&&!Object.keys(s.unitEdits||{}).length;
 curve=pureCircle?{line:road,limited:[],minRadius:Math.hypot(road[0].x-s.offsetX,road[0].y-s.offsetY)}:compact?roundedHull(platePoints,Math.max(margin,s.turnRadius)):roundLoop(road,s.turnRadius);if(!pureCircle&&!compact)curve=simplifyAlignment(road,curve,us,w,d,s,site,shared);road=cleanLoop(curve.line);if(s.driveRoadOffset)road=offsetLoop(road,s.driveRoadOffset);const actualRadius=minimumRadius(road);curve={...curve,line:road,minRadius:actualRadius??Infinity};if(actualRadius==null||actualRadius>=s.turnRadius-.15)curve.limited=[];else if(!curve.limited.length)curve.limited=[{...road[0],radius:actualRadius}];
 }
 if(s.driftEnabled&&!drift)drift=planDrift(s,footprints,generators,shared,road,site,(x,y)=>elevation(x,y,s,terrain));
 const logistics=roadLogistics(road,us,w,d,s,site,curve);
 const roads=generatorAccess(road,generators,shared,us,w,d,s,drift);if(central&&shared){const a=Math.PI/n,from=road.reduce((best,p)=>Math.abs(Math.atan2(p.y-s.offsetY,p.x-s.offsetX)-a)<Math.abs(Math.atan2(best.y-s.offsetY,best.x-s.offsetX)-a)?p:best);roads.push([from,{x:s.offsetX+14*Math.cos(a),y:s.offsetY+14*Math.sin(a)}]);}
 equipmentRoadChecks(logistics,roads,generators,shared,us,w,d,s);
 logistics.stats.generatorAccessMissing=generators.filter(g=>g.accessMissing).length;
 let roadLength=0,maxGrade=0,roadMissing=false;
 for(const route of roads)for(let i=1;i<route.length;i++){
  const a=route[i-1],b=route[i],len=Math.hypot(a.x-b.x,a.y-b.y),steps=Math.ceil(len/2);roadLength+=len;
  let prev=null;for(let j=0;j<=steps;j++){const x=a.x+(b.x-a.x)*j/steps,y=a.y+(b.y-a.y)*j/steps,z=elevation(x,y,s,terrain);if(z==null)roadMissing=true;if(z!=null&&prev!=null)maxGrade=Math.max(maxGrade,Math.abs(z-prev)/(len/steps)*100);prev=z;}
 }
 const area=ringArea(road)+roadLength*s.roadWidth/2,checks=siteChecks(site,us,w,d,road,s,corners,shared,roads);
 const valley=valleyNormal(s,terrain,s.offsetX,s.offsetY),across=valley?us.map(u=>u.x*valley.x+u.y*valley.y-valley.origin):[],valleyCrossing=!!valley&&['row','snake','angled','guide'].includes(s.pattern)&&Math.min(...across)<-w/2&&Math.max(...across)>w/2;
 const valleyDeviation=valley&&n>1&&['row','snake','angled','guide'].includes(s.pattern)?Math.abs((us.at(-1).x-us[0].x)*valley.x+(us.at(-1).y-us[0].y)*valley.y)/(Math.hypot(us.at(-1).x-us[0].x,us.at(-1).y-us[0].y)||1):0;
 const roofConflicts=s.coolingMode==='canopy'?components.flat().filter(m=>m.id.startsWith('H')&&s.coolingHeight<=m.h+.05).length:0;const unresolved=['Leverandørens modultegninger og koblingsregler','Laster, fundamentreaksjoner og bæresystem','Hydraulikk, elkraft, vern og reservekapasitet','Kjølernes luftstrøm, støy og varmeavgivelse','Kjørespor, kranløft, brann og rømningsstrategi'];
 const moduleStacked=components.flat().filter(m=>(m.z||0)>0&&!(m.id.startsWith('H')&&s.coolingMode==='deck')).length;if(moduleStacked)unresolved.unshift('Hevede/stablede moduler er kun skisse; bæring, luftstrøm, service og grensesnitt er ikke verifisert');
 if(s.pattern==='stack')unresolved.unshift('Stabling er ikke bekreftet av leverandør; krever også egen konstruksjon og logistikk');
 const generatorConflicts=generators.filter(g=>generatorConflict(g,{units:us,w,d,generators},s,site)).length;
 const roadUnitConflicts=roads.filter(route=>route.some((p,i)=>i&&us.some(u=>{const a=route[i-1],len=Math.hypot(p.x-a.x,p.y-a.y);return len>.01&&overlap(corners({x:(p.x+a.x)/2,y:(p.y+a.y)/2,angle:Math.atan2(p.y-a.y,p.x-a.x)},len,s.roadWidth),corners(u,w+1,d+1,s.clearance));}))).length;
 const elevatedGenerators=generators.filter(g=>g.lift>0).length;if(elevatedGenerators)unresolved.unshift('Aggregater på øvre nivå / stablet: bæresystem, avkast, vibrasjoner og service er uavklart');
 const buriedColumns=s.foundation==='columns'?us.filter(u=>!u.terrainMissing&&u.base<u.rawMax+.25-1e-6).length:0;const plateClearanceIssue=clearanceIssue(us,[],s.gap);const feasible=buriedColumns===0&&!plateClearanceIssue&&elevatedGenerators===0&&!Object.values(logistics.stats).some(v=>v>0)&&roadUnitConflicts===0&&generatorConflicts===0&&s.coolingMode==='ground'&&collisions===0&&moduleStacked===0&&moduleConflicts===0&&serviceConflicts===0&&!missing&&!roadMissing&&!guideShort&&!valleyCrossing&&!Object.values(checks).some(v=>v>0)&&(s.civilGrading||maxGrade<=s.maxGrade)&&(s.foundation==='slab'&&s.civilGrading||maxSupport<=s.maxSupport)&&s.pattern!=='stack'&&n*catalog.unit.itMW>=s.targetMW;
 const result={drift,slots,guideLayout,plateClearanceIssue,itPerUnit:catalog.unit.itMW,units:us,ungroupedUnits,fields,plateGroups,generators,transformers,components,footprints,w,d,h,bounds,road,roads,energy,logistics,stats:{...logistics.stats,buriedColumns,elevatedGenerators,roofConflicts,roadUnitConflicts,generatorConflicts,area,cut,fill,maxSupport,roadLength,maxGrade,collisions,moduleConflicts,moduleStacked,serviceConflicts,missing,roadMissing,guideShort,valleyCrossing,valleyDeviation,...checks,itMW:n*catalog.unit.itMW,estimatedMW:n*catalog.unit.itMW*s.pue,shortfall:Math.max(0,s.targetMW-n*catalog.unit.itMW)},unresolved,feasible,technicalStatus:'unresolved',assumptions:['Servicebelte, veibredde og grenser er brukerantakelser','Masser er grove rutenettoverslag for planering, ellers 5×5-punktsoverslag per enhet; ikke mengdegrunnlag','Veg følger plateomriss; senterlinjeradius kontrolleres, men SVV-kjørespor er ikke verifisert','Intern flytting og vinkling er konseptuell inntil OEM-grensesnitt er dokumentert']};
 result.parking=planParking(result,s,site);applyParkingEdits(result,s,site);result.siteAccess=planSiteAccess(result,s,site);result.roads.push(...result.siteAccess.routes);result.stats.siteAccessUnresolved=Number(result.siteAccess.status!=='connected');for(const path of result.siteAccess.routes)for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],len=Math.hypot(b.x-a.x,b.y-a.y);result.stats.roadLength+=len;const steps=Math.max(1,Math.ceil(len/2));let previous=null;for(let k=0;k<=steps;k++){const z=elevation(a.x+(b.x-a.x)*k/steps,a.y+(b.y-a.y)*k/steps,s,terrain);if(z==null)result.stats.roadMissing=true;else if(previous!=null&&len>.01)result.stats.maxGrade=Math.max(result.stats.maxGrade,Math.abs(z-previous)/(len/steps)*100);previous=z;}}result.arrival=planArrival(result,s,site,(x,y)=>elevation(x,y,s,terrain));
 checkDrift(result,s);
 result.stats.driftConflicts=drift?.issues.length||0;
 result.feasible&&=!result.stats.driftConflicts;
 result.stats.arrivalMissing=Number(!result.arrival.placed);
 result.stats.arrivalConflicts=result.arrival.issues?.length||0;
 result.feasible&&=result.arrival.placed&&!result.stats.arrivalConflicts;
 result.civil=designCivil(result,s,site,p=>elevation(p.x,p.y,s,terrain));const civil=result.civil;result.stats.roadMissing ||= civil.roadSurfaceMissing;result.stats.maxGrade=civil.maxGrade;if(civil.active&&civil.available){result.stats.maxGrade=civil.maxGrade;result.stats.cut=civil.cut;result.stats.fill=civil.fill;}result.stats.parkingEditConflicts=result.parking.editErrors.length;result.stats.parkingMissing=result.parking.missingExternal+result.parking.missingInternal;result.stats.earthworkConflicts=civil.edgeConflicts+civil.accessConflicts+civil.benchConflicts+Number(civil.maxDepth>s.earthworkLimit);result.stats.utilityConflicts=civil.utility.conflicts;result.feasible=result.feasible&&!result.stats.roadMissing&&(!site||result.siteAccess.status==='connected')&&result.stats.parkingEditConflicts===0&&result.stats.parkingMissing===0&&result.stats.earthworkConflicts===0&&civil.utility.conflicts===0&&result.stats.maxGrade<=s.maxGrade&&(!civil.active||civil.available);if(drift)drift.z=finishedElevation(drift.x,drift.y,s,terrain,result)??drift.z;
 if(result.arrival.placed)result.arrival.z=finishedElevation(result.arrival.x,result.arrival.y,s,terrain,result)??result.arrival.z;
 result.quantities=infrastructureQuantities(result,s);return result;
}
export function score(r){const z=r.stats;return 1e11*(z.valleyDeviation||0)+1e12*Number(z.valleyCrossing)+1e7*((z.driftConflicts||0)+(z.arrivalMissing||0)+(z.arrivalConflicts||0)+z.parkingMissing+z.parkingEditConflicts+z.earthworkConflicts+z.utilityConflicts)+z.cut+z.fill+z.area*.1+z.roadLength*2+1e7*(z.securityOutside+z.securityBuildingConflicts+z.securityObjectConflicts+z.roadEquipmentConflicts+z.bayOutside+z.bayConflicts+z.bayMissing+(z.profileIssue||0)+z.turnConflicts+z.passingConflict+z.generatorConflicts+z.roadUnitConflicts+z.outside+Number(z.roadOutside>0)+z.buildingConflicts+z.roadBuildingConflicts+z.energyConflicts+z.waterConflicts+z.moduleConflicts+Number(z.valleyCrossing)+Number(z.guideShort)+z.collisions+z.serviceConflicts+z.missing+Number(z.roadMissing))+1e5*Math.max(0,z.maxSupport-4);}
// Infer displaced units from the original row positions before field edits.
// Move only the affected units. Check the complete proposal, including all
// generated service equipment, before presenting it to the user.
export function fishboneOptions(s,r){
 if(s.pattern!=='herringbone'||r.slots?.length<3)return [];
 const rad=Math.PI/180,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const median=v=>v.sort((a,b)=>a-b)[Math.floor(v.length/2)];
 const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
 const dx=median(r.units.map((u,i)=>u.x-r.slots[i].x)),dy=median(r.units.map((u,i)=>u.y-r.slots[i].y));
 const targets=r.slots.map(p=>({...p,x:p.x+dx,y:p.y+dy}));
 const moved=r.units.flatMap((u,i)=>{
  const p=targets[i],distance=dist(p,u);
  return !u.plateGroup&&distance>Math.max(1,r.d*.1)?[{i,u,p,distance}]:[];
 }).sort((a,b)=>b.distance-a.distance);
 const options=[];
 // A compact layout is a separate, opt-in variant. No existing locked
 // plate group may be dissolved. Keep site-specific parking and buildings.
 if(!s.fishCompact&&!r.units.some(u=>u.plateGroup)&&r.units.length>=4){
  const fieldEdits={...s.fieldEdits},unitEdits={...s.unitEdits};
  for(const u of r.units){delete unitEdits[u.id];delete fieldEdits[u.fieldId];}
  const state={...s,fieldEdits,unitEdits,fishCompact:true,roadStyle:'straight',closeRoad:true,serviceBays:true};
  options.push({compact:true,state,ids:r.units.map(u=>u.id),outliers:moved.map(v=>v.u.id)});
 }
 if(!moved.length)return options;
 function add(changes){
  const unitEdits={...s.unitEdits};
  for(const {u,p} of changes){
   const f=r.fields.find(f=>f.id===u.fieldId);
   const delta=rotate({x:p.x-u.x,y:p.y-u.y},-f.angle),old=unitEdits[u.id]||{};
   const edit={...old,x:(old.x||0)+delta.x,y:(old.y||0)+delta.y,angle:angle((old.angle||0)*rad+p.angle-u.angle)/rad};
   if(Math.max(Math.abs(edit.x),Math.abs(edit.y))>1000)return;
   if(Math.max(Math.abs(edit.x),Math.abs(edit.y),Math.abs(edit.angle))<1e-6)delete unitEdits[u.id];
   else unitEdits[u.id]=edit;
  }
  const preview=r.units.map(u=>{const change=changes.find(v=>v.u===u);return change?{...u,x:change.p.x,y:change.p.y,angle:change.p.angle}:u;});
  if(clearanceIssue(preview,r.units,s.gap))return;
  options.push({state:{...s,unitEdits,roadStyle:'straight',closeRoad:true,serviceBays:true},ids:changes.map(v=>v.u.id)});
 }
 add(moved);
 if(moved.length>1)add([moved[0]]);
 // Try a small lateral allowance if the opposing service belt is tight.
 if(moved.length===1){
  const v=moved[0],side=v.i%2?1:-1;
  for(const gap of [s.clearance+1,2*s.clearance+2]){
   const offset=rotate({x:side*gap,y:0},s.rotation*rad);
   const p={...v.p,x:v.p.x+offset.x,y:v.p.y+offset.y};
   add([{...v,p}]);
  }
 }
 // Also test the open ends of each row. Keep the other row and all
 // manually adjusted neighbours in place when the original slot is full.
 const first=moved[0];
 for(const side of [0,1]){
  const row=targets.filter((p,i)=>i%2===side);
  if(row.length<2)continue;
  for(const end of [0,row.length-1]){
   const p=row[end],q=row[end?end-1:1];
   const extra={...p,x:2*p.x-q.x,y:2*p.y-q.y};
   if(dist(first.u,extra)>1)add([{...first,p:extra}]);
  }
 }
 return options;
}

// Coarse translation search with stationary obstacles. Rebuild the full
// site, road, access and grading model for every shortlisted proposal.
export function compactOffsets(option,next,site,terrain){
 if(!site)return [];
 const s=option.state,roads=samplePath(next.road,3);
 const rings=(site.buildings?.features||[]).flatMap(f=>localPolygons(f.geometry,site.origin).map(p=>p[0]));
 if(next.drift?.manual)rings.push(next.drift.polygon);
 if(next.arrival?.placed&&next.arrival.manual)rings.push(next.arrival.polygon);
 for(const b of next.parking.banks)if(b.manual)rings.push(b.polygon);
 const obstacles=rings.filter(r=>r?.length).map(r=>{
  const xs=r.map(p=>p.x),ys=r.map(p=>p.y);
  return {r,left:Math.min(...xs),right:Math.max(...xs),top:Math.min(...ys),bottom:Math.max(...ys)};
 });
 const edge=s.roadWidth/2+1;
 const equipment=[...next.generators,...next.footprints];
 const candidates=[];
 for(let x=-32;x<=32;x+=4)for(let y=-32;y<=32;y+=4){
  if((x===0&&y===0)||Math.hypot(x,y)>34||Math.abs(s.offsetX+x)>5000||Math.abs(s.offsetY+y)>5000)continue;
  let bad=0,grade=0,last=null;
  for(const [points,margin] of [[roads,edge],[equipment,6]]){
   for(const p of points){
    const q={x:p.x+x,y:p.y+y};
    if(!inPolygons(q,site.polygons))bad+=5;
    for(const b of obstacles){
     if(q.x<b.left-margin||q.x>b.right+margin||q.y<b.top-margin||q.y>b.bottom+margin)continue;
     if(inRing(q,b.r)||b.r.some((a,i)=>segmentDistance(q,a,b.r[(i+1)%b.r.length])<margin))bad++;
    }
    if(points===roads){
     const z=elevation(q.x,q.y,s,terrain);
     if(z==null)bad+=5;
     else if(last)grade=Math.max(grade,Math.abs(z-last.z)/Math.max(.1,Math.hypot(p.x-last.x,p.y-last.y)));
     last=z==null?null:{x:p.x,y:p.y,z};
    }
   }
  }
  candidates.push({x,y,score:bad*1e4+Math.hypot(x,y)+Math.max(0,grade-s.maxGrade/100)*35});
 }
 const keep=[];
 for(const q of candidates.sort((a,b)=>a.score-b.score)){
  if(!keep.some(v=>Math.hypot(q.x-v.x,q.y-v.y)<7))keep.push(q);
  if(keep.length>=6)break;
 }
 return keep.map(q=>({...option,shifted:true,state:{...s,offsetX:s.offsetX+q.x,offsetY:s.offsetY+q.y}}));
}

export function assessFishbone(s,r,option,next,site){
 if(!next||next.stats.missing>r.stats.missing||next.stats.roadMissing&&!r.stats.roadMissing||
    clearanceIssue(next.units,r.units,s.gap)||next.stats.turnConflicts||next.stats.profileIssue)return null;
 const limit=['collisions','outside','buildingConflicts','waterConflicts','serviceConflicts',
  'roadUnitConflicts','roadEquipmentConflicts','roadBuildingConflicts','generatorConflicts','parkingEditConflicts',
  'bayMissing','bayConflicts','bayOutside','driftConflicts','arrivalConflicts','arrivalMissing'];
 const worsened=limit.filter(k=>(next.stats[k]||0)>(r.stats[k]||0));
 const hard=worsened.some(k=>['collisions','outside','buildingConflicts','roadUnitConflicts','roadEquipmentConflicts','roadBuildingConflicts','waterConflicts'].includes(k));
 if(hard||next.parking.editErrors.some(e=>!r.parking.editErrors.includes(e)))return null;
 const saved=pathLength(r.road)-pathLength(next.road);
 if(next.stats.roadOutside>r.stats.roadOutside||next.stats.securityOutside>r.stats.securityOutside)worsened.push('boundary');
 if(next.stats.maxGrade>Math.max(s.maxGrade,r.stats.maxGrade)+.05)worsened.push('grade');
 if(next.stats.generatorAccessMissing>r.stats.generatorAccessMissing)worsened.push('access');
 const z=next.stats;
 const cost=worsened.length*1e5+(z.driftConflicts||0)*5000+(z.arrivalConflicts||0)*5000+(z.parkingEditConflicts||0)*3000+
  Math.max(0,z.maxGrade-s.maxGrade)*50+Math.hypot(option.state.offsetX-s.offsetX,option.state.offsetY-s.offsetY)*.5-saved;
 if(option.compact&&(saved<.5||next.stats.generatorConflicts>r.stats.generatorConflicts||next.stats.serviceConflicts>r.stats.serviceConflicts))return null;
 if(saved<-.1&&worsened.length)return null;
 return {...option,result:next,saved,cost,worsened};
}

export function compare(s,c,t,site){return Object.keys(PATTERNS).map(pattern=>{const r=generate({...s,pattern},c,t,site);return {pattern,...r.stats,quantities:r.quantities,feasible:r.feasible,score:score(r)};}).sort((a,b)=>Number(b.feasible)-Number(a.feasible)||a.score-b.score);}
export async function optimize(s,c,t,site,progress=()=>{},signal){
 const state={...defaults,...s};
 const best=await fitTerrain(state,site,q=>generate(q,c,t,site),(x,y)=>elevation(x,y,state,t),progress,signal);
 return {...best,score:score(best.result)};
}
export function gridExample(){const nx=61,ny=61,spacing=10,origin=[-300,-300];return {schema:'modulverksted.terrain.v1',source:'SYNTETISK EKSEMPEL – erstatt med georeferert terreng',crs:'lokalt metrisk',origin,nx,ny,spacing,heights:Array.from({length:nx*ny},(_,i)=>(i%nx-30)*.5)};}
export function catalogGaps(c){return c.modules.flatMap(m=>['dimensions','operatingMassKg','supportPoints','serviceEnvelope','connectionPorts','capacity','documentRevision'].filter(k=>m[k]?.value==null).map(k=>`${m.id}: ${k}`));}
export function validateState(s){validatePlateGroups(s.plateGroups);validateParkingEdits(s);validateCivil({...civilDefaults,...s});validateSketches(s);
 validateDrive({...driveDefaults,...s});
 validateRoads({...roadDefaults,...s});
 if(s.fishCompact!=null&&typeof s.fishCompact!=='boolean')throw Error('Ugyldig fiskebeinsvalg.');
 if(!s||!PATTERNS[s.pattern]||!TERRAIN[s.terrain])throw Error('Ukjent organisering eller terreng.');
 for(const [key,min,max] of [['count',1,MAX_UNITS],['gap',0,60],['angle',0,80],['slope',0,30],['clearance',0,15],['roadWidth',3,15],['maxGrade',1,30],['maxSupport',.5,20]])if(!Number.isFinite(s[key])||s[key]<min||s[key]>max)throw Error('Ugyldig verdi: '+key);
 if(s.crossFall!=null&&(!Number.isFinite(s.crossFall)||s.crossFall<0||s.crossFall>8))throw Error('Ugyldig tverrfall.');if(s.roadStandard!=null&&!['A2','A1','custom'].includes(s.roadStandard))throw Error('Ukjent veistandard.');
 if(!Number.isInteger(s.count)||!['slab','columns'].includes(s.foundation)||s.padMode!=null&&!['balance','cut','top'].includes(s.padMode))throw Error('Ugyldig strukturvalg.');
 if(s.armada!=null){const a=s.armada;for(const [k,mn,mx] of [['nIT',1,4],['nPW',1,4],['nCO',1,4],['nDC',1,12],['cGap',0,6],['platH',.2,3],['coolGap',0,8],['slabM',0,6],['slabT',.1,1.5],['chD',1,60],['chR',1,12],['coolerLw',50,115]])if(a[k]!=null&&(!Number.isFinite(a[k])||a[k]<mn||a[k]>mx))throw Error('Ugyldig Armada-sammensetning: '+k);for(const k of ['nIT','nPW','nCO','nDC','chR'])if(a[k]!=null&&!Number.isInteger(a[k]))throw Error('Ugyldig Armada-sammensetning: '+k);}
 for(const [key,min,max] of [['targetMW',.000001,24000],['pue',1,2],['rotation',0,359],['offsetX',-5000,5000],['offsetY',-5000,5000],['followOffset',-100,100],['setback',0,100],['waterBuffer',0,200],['innerAngle',0,80]])if(s[key]!=null&&(!Number.isFinite(s[key])||s[key]<min||s[key]>max))throw Error('Ugyldig verdi: '+key);
 if(s.innerPattern&&!['parallel','angled','split'].includes(s.innerPattern))throw Error('Ukjent moduloppsett.');
 for(const edits of [s.moduleEdits,...Object.values(s.unitCompositions||{}).map(c=>c.modules)])for(const m of Object.values(edits||{}))for(const key of ['x','y','z','angle'])if(m[key]!=null&&((key==='z'&&m[key]<0)||!Number.isFinite(m[key])||Math.abs(m[key])>(key==='angle'?180:key==='z'?20:60)))throw Error('Ugyldig modulposisjon.');
 validateSpatial({...spatialDefaults,...s});return s;
}

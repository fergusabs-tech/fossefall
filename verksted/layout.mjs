import {padBox} from './footprint.mjs';
import {distance,segmentDistance,ringArea,inPolygons,samplePath,toLocal} from './geo.mjs';
export const INNER={parallel:'Parallelle moduler',angled:'Vinklede teknikkmoduler',split:'Delt teknisk side'};
// V0.18: Armada-sammensetning i skala 1:1 (samme geometri som 1:1-visningen datasenter-1til1.html).
export const ARMADA_PRESETS={armada:{nIT:2,nPW:2,nCO:2,nDC:4,cGap:0},simple:{nIT:1,nPW:1,nCO:1,nDC:2,cGap:1.2}};
export const armadaDefaults={...ARMADA_PRESETS.armada,lock:true,found:'pier',platH:1,coolPos:'end',coolGap:0,slabM:1,slabT:.3,chD:3,chR:2,coolerLw:88};
const ISO={W:2.438,f20:6.058,f45:13.716,HC:2.896};
export const armadaIT=a=>1.77*(a?.nIT??2)/2;
// Fast forhold i en Leviathan: 1 GPU : 1 kraft : 1 kjølecontainer : 2 tørrkjølere : ½ trafo (3,15 MVA per 2 GPU).
export const armadaLinked=nIT=>({nIT,nPW:nIT,nCO:nIT,nDC:2*nIT});
// Trafo og aggregat dimensjoneres av det største av GPU- og kraftdelen (1,77 MW IT per 2 containere, PUE-tillegg 1,22).
export const armadaLoad=a=>1.77*Math.max(a?.nIT??2,a?.nPW??2)/2*(a?.designPue??1.22);
export function armadaTrafo(a){const n=Math.max(a?.nIT??2,a?.nPW??2),mva=n<=2?3.15*n/2:3.15;return {count:Math.ceil(armadaLoad(a)/.92/mva-1e-9),mva:Math.round(mva*100)/100};}
export const armadaGensets=a=>Math.ceil(armadaLoad(a)/2.4-1e-9);
export function armadaGeometry(a0){
 const a={...armadaDefaults,...a0},tr=armadaTrafo(a),tk=Math.sqrt(tr.mva/3.15),tw=2.6*tk,tl=3.6*tk,W=ISO.W,L=ISO.f45,ox=1.2,cg=a.coolGap||0,par=a.coolPos==='par';
 const order=[...Array(Math.ceil(a.nPW/2)).fill('P'),...Array(a.nIT).fill('C'),...Array(Math.floor(a.nPW/2)).fill('P')],nB=order.length,blockW=nB*W+(nB-1)*a.cGap;
 const FZ=Math.max(13.6,blockW+3.8),cz=FZ/2,zB0=cz-blockW/2,zB1=cz+blockW/2,coolTot=a.nCO*ISO.f20+(a.nCO-1)*.3,cx=ox+L+1.25+cg+W/2,cEnd=par?ox+L:cx+W/2;
 const out=[],cnt={C:0,P:0};
 order.forEach((k,i)=>{cnt[k]++;out.push([k+(cnt[k]>1?cnt[k]:''),k==='C'?'GPU-container '+cnt.C+' (IT, 45 fot)':'Kraftcontainer '+cnt.P+' (45 fot)',ox+L/2,zB0+W/2+i*(W+a.cGap),L,W,ISO.HC,k==='C'?'#647e90':'#d4a340']);});
 for(let j=0;j<a.nCO;j++)out.push(['K'+(j?j+1:''),'Kjølecontainer '+(j+1)+' (20 fot)',par?ox+ISO.f20/2:cx,par?zB1+cg+W/2+j*(W+.3):cz-coolTot/2+ISO.f20/2+j*(ISO.f20+.3),par?ISO.f20:W,par?W:ISO.f20,ISO.HC,'#289b99']);
 const N=a.nDC,cols=Math.max(1,Math.min(N,a.chR)),rows=Math.ceil(N/cols),YW=cols*6+(cols-1)*1.2,YD=rows*2.3+(rows-1)*.8,x0=cEnd+a.chD,z0=cz-YD/2;
 for(let i=0;i<N;i++){const r=Math.floor(i/cols),c=i%cols;out.push(['H'+(i+1),'Tørrkjøler '+(i+1),x0+c*7.2+3,z0+r*3.1+1.15,6,2.3,2.5,'#9bb7b9']);}
 // trafo ved siden av containerblokken i fronten, slik at alle containerendene (GPU og kraft) er fri for utbytting med vogntog
 const tz=i=>i%2?FZ+.9+tw/2+Math.floor(i/2)*(tw+1.2):-.9-tw/2-Math.floor(i/2)*(tw+1.2);for(let i=0;i<tr.count;i++)out.push(['T'+(i?i+1:''),'Trafo '+(i+1)+' · '+String(tr.mva).replace('.',',')+' MVA',ox+tl/2,tz(i),tl,tw,2.7,'#c9a227']);
 const zLo=Math.min(0,...out.map(m=>m[3]-m[5]/2-.5)),zHi=Math.max(FZ,...out.map(m=>m[3]+m[5]/2+.5)),czC=(zLo+zHi)/2,length=x0+YW+1.2,width=Math.max(zHi-zLo,YD+2);
 return {length,width,ox0:length/2,oz0:czC,itMW:armadaIT(a),trafo:tr,gensets:armadaGensets(a),blockW,yard:{n:N,cols,rows,w:YW,d:YD},modules:out.map(([id,name,x,y,w,d,h,color])=>[id,name,x-length/2,y-czC,w,d,h,color])};
}
export function applyArmadaCatalog(c,a){if(!a)return c;const g=armadaGeometry(a);c.unit.itMW=Math.round(g.itMW*1e6)/1e6;c.unit.length={value:Math.round(g.length*100)/100,status:'assumed',source:'Armada-sammensetning i Modulverksted 1:1 (skissemål)'};c.unit.width={value:Math.round(g.width*100)/100,status:'assumed',source:'Armada-sammensetning i Modulverksted 1:1 (skissemål)'};c.unit.name='Leviathan · '+a.nIT+' GPU + '+a.nPW+' kraft + '+a.nCO+' kjøle + '+a.nDC+' tørrkjølere';return c;}
export function moduleLayout(s,c,id){
 const base=s.armada?armadaGeometry(s.armada).modules:[['C','Compute',-8.14,1.72,13.72,2.44,2.9,'#647e90'],['P','Kraft / UPS / batterier',-8.14,-3.78,13.72,2.44,2.9,'#d4a340'],['K','CDU',4.03,1.72,6.06,2.44,2.9,'#289b99'],...Array.from({length:3},(_,j)=>['H'+(j+1),'Kjøler '+(j+1),-9+j*10,5.15,8,2.05,1.9,'#9bb7b9'])];
 const config=s.unitCompositions?.[id]||{},style=config.pattern||s.innerPattern||'parallel',rot=(config.angle??s.innerAngle??20)*Math.PI/180;
 return base.map(([key,name,x,y,w,d,h,color])=>{const dims=s.armada?null:c.modules.find(m=>m.id===key[0])?.dimensions?.value;if(dims)[w,d,h]=dims;let angle=0;if(style==='angled'&&['P','K'].includes(key)){angle=key==='P'?-rot:rot;y+=key==='P'?-2:2;}if(style==='split'&&key==='P'){x=8;y=-3.5;angle=Math.PI/2;}
 const edit={...s.moduleEdits?.[key],...config.modules?.[key]};return {id:key,name,z:edit.z??(key.startsWith('H')&&s.coolingMode==='deck'?(s.coolingHeight||5):0),x:edit.x??x,y:edit.y??y,w,d,h,color,angle:edit.angle!=null?edit.angle*Math.PI/180:angle};});
}
// Exterior road follows the buffered assembly and connecting corridors, not its bounding box.
// A coarse union raster yields a single external contour. Swept vehicle paths are a later discipline.
export function roadContour(units,w,d,margin,raw=false){
 const all=units.map(u=>({x:u.x,y:u.y})),edges=[],reached=new Set([0]);
 while(reached.size<all.length){let best=null;for(const i of reached)for(let j=0;j<all.length;j++)if(!reached.has(j)){const len=distance(all[i],all[j]);if(!best||len<best.len)best={i,j,len};}edges.push([all[best.i],all[best.j]]);reached.add(best.j);}
 const radius=Math.max(...units.map(u=>Math.hypot(u.w||w,u.d||d)))/2+margin+8,minX=Math.min(...all.map(p=>p.x))-radius,maxX=Math.max(...all.map(p=>p.x))+radius,minY=Math.min(...all.map(p=>p.y))-radius,maxY=Math.max(...all.map(p=>p.y))+radius;
 const cell=Math.max(1,Math.max(maxX-minX,maxY-minY)/220),nx=Math.ceil((maxX-minX)/cell),ny=Math.ceil((maxY-minY)/cell),cells=new Uint8Array(nx*ny);
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const p={x:minX+(i+.5)*cell,y:minY+(j+.5)*cell};let inside=false;for(const u of units){const dx=p.x-u.x,dy=p.y-u.y,x=dx*Math.cos(u.angle)+dy*Math.sin(u.angle),y=-dx*Math.sin(u.angle)+dy*Math.cos(u.angle);if(Math.hypot(Math.max(0,Math.abs(x)-(u.w||w)/2),Math.max(0,Math.abs(y)-(u.d||d)/2))<=margin){inside=true;break;}}if(!inside)inside=edges.some(([a,b])=>segmentDistance(p,a,b)<Math.max(margin,6));if(inside)cells[j*nx+i]=1;}
 const next=new Map(),has=(i,j)=>i>=0&&j>=0&&i<nx&&j<ny&&cells[j*nx+i],edge=(a,b)=>next.set(a.join(','),b);
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)if(has(i,j)){if(!has(i,j-1))edge([i,j],[i+1,j]);if(!has(i+1,j))edge([i+1,j],[i+1,j+1]);if(!has(i,j+1))edge([i+1,j+1],[i,j+1]);if(!has(i-1,j))edge([i,j+1],[i,j]);}
 const loops=[];while(next.size){const first=next.keys().next().value;let key=first,poly=[],budget=next.size+1;while(next.has(key)&&budget--){const [i,j]=key.split(',').map(Number);poly.push({x:minX+i*cell,y:minY+j*cell});const b=next.get(key);next.delete(key);key=b.join(',');if(key===first)break;}if(poly.length>3)loops.push(poly);}
 const contour=loops.sort((a,b)=>ringArea(b)-ringArea(a))[0]||[];
 // Remove collinear raster vertices, then soften each corner with corner cutting.
 function simplify(points){if(points.length<3)return points;let max=0,at=0;for(let i=1;i<points.length-1;i++){const value=segmentDistance(points[i],points[0],points.at(-1));if(value>max){max=value;at=i;}}if(max<cell*1.15)return [points[0],points.at(-1)];return [...simplify(points.slice(0,at+1)).slice(0,-1),...simplify(points.slice(at))];}
 let p=simplify([...contour,contour[0]]).slice(0,-1);
 if(raw)return [...p,p[0]];
 const smooth=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];smooth.push({x:.8*a.x+.2*b.x,y:.8*a.y+.2*b.y},{x:.2*a.x+.8*b.x,y:.2*a.y+.8*b.y});}if(smooth.length)smooth.push({...smooth[0]});return smooth;
}
export function siteChecks(site,units,w,d,road,s,corners,energy,roads=[road]){
 if(!site)return {outside:0,roadOutside:0,buildingConflicts:0,waterConflicts:0,roadBuildingConflicts:0,energyConflicts:0};
 let outside=0,roadOutside=0,buildingConflicts=0,waterConflicts=0,roadBuildingConflicts=0,energyConflicts=0;
 const buildingPolys=(site.buildings?.features||[]).filter(f=>f.geometry?.type==='Polygon').map(f=>f.geometry.coordinates[0].map(p=>toLocal(p,site.origin)));
 const waters=(site.context?.features?.features||[]).filter(f=>f.properties?.category==='water').flatMap(f=>f.geometry?.type==='LineString'?[f.geometry.coordinates]:f.geometry?.type==='MultiLineString'?f.geometry.coordinates:[]).map(r=>r.map(p=>toLocal(p,site.origin)));
 for(const u of units){const ring=corners(u,w+1,d+1,s.clearance);ring.push(ring[0]);const points=samplePath(ring,1);points.push(padBox(u));if(points.some(p=>!inPolygons(p,site.polygons))||site.polygons.some(poly=>poly.slice(1).some(h=>h.some(p=>inPolygons(p,[[ring]])))))outside++;
 if(buildingPolys.some(b=>points.some(p=>inPolygons(p,[[b]]))||b.some(p=>inPolygons(p,[[ring]]))))buildingConflicts++;
 if(waters.some(path=>path.some((p,i)=>i&&points.some(q=>segmentDistance(q,path[i-1],p)<s.waterBuffer))))waterConflicts++;
 }
 const roadSamples=roads.flatMap(r=>samplePath(r,2));for(const p of roadSamples)if([{x:p.x,y:p.y},{x:p.x-s.roadWidth/2,y:p.y},{x:p.x+s.roadWidth/2,y:p.y},{x:p.x,y:p.y-s.roadWidth/2},{x:p.x,y:p.y+s.roadWidth/2}].some(q=>!inPolygons(q,site.polygons)))roadOutside++;
 roadBuildingConflicts=buildingPolys.filter(b=>roadSamples.some(p=>inPolygons(p,[[b]])||b.some((q,i)=>i&&segmentDistance(p,b[i-1],q)<s.roadWidth/2))).length;
 if(energy){const er=corners({...energy,y:energy.y+3,angle:0},14,16,s.clearance);er.push(er[0]);const ep=samplePath(er,1);if(ep.some(p=>!inPolygons(p,site.polygons))||buildingPolys.some(b=>ep.some(p=>inPolygons(p,[[b]]))||b.some(p=>inPolygons(p,[[er]]))))energyConflicts++;}
 return {outside,roadOutside,buildingConflicts,waterConflicts,roadBuildingConflicts,energyConflicts};
}

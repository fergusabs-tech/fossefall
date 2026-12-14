import {resolveRect} from './footprint.mjs';
import {inPolygons,samplePath,localPolygons,segmentDistance,toLocal} from './geo.mjs';
export const UNIT_EDIT_LIMIT=1000;
export const spatialDefaults={generatorCount:1,fieldSize:1,fieldEdits:{},unitEdits:{},generatorEdits:{},receptors:[],boundaryGuard:true,coolingMode:'ground',coolingHeight:5};
export const rotate=(p,a)=>({x:p.x*Math.cos(a)-p.y*Math.sin(a),y:p.x*Math.sin(a)+p.y*Math.cos(a)});
export function hierarchy(units,s,center,rotation,w=36.3,d=13.6){
 const fields=[];const size=s.fieldSize||1;
 for(let i=0;i<units.length;i+=size){const members=units.slice(i,i+size),id='F'+(fields.length+1),edit=s.fieldEdits?.[id]||{},base={x:members.reduce((a,u)=>a+u.x,0)/members.length-center.x,y:members.reduce((a,u)=>a+u.y,0)/members.length-center.y},a=(edit.angle||0)*Math.PI/180,fp={x:base.x+(edit.x||0),y:base.y+(edit.y||0)},world=rotate(fp,rotation),field={id,x:world.x+s.offsetX,y:world.y+s.offsetY,angle:a+rotation,base,local:fp,members:members.map(u=>u.id),overridden:!!Object.keys(edit).length};
  fields.push(field);for(const [index,u] of members.entries()){const ue=s.unitEdits?.[u.id]||{};let baseX=u.x-center.x-base.x,baseY=u.y-center.y-base.y,baseAngle=u.angle;const n=members.length,dx=Math.max(w,...members.map(q=>q.pad?.w||w))+s.gap,dy=Math.max(d,...members.map(q=>q.pad?.d||d))+s.gap;if(edit.pattern==='row'){baseX=(index-(n-1)/2)*dx;baseY=0;baseAngle=0;}if(edit.pattern==='cluster'){const cols=Math.ceil(Math.sqrt(n)),rows=Math.ceil(n/cols);baseX=(index%cols-(cols-1)/2)*dx;baseY=(Math.floor(index/cols)-(rows-1)/2)*dy;baseAngle=0;}if(edit.pattern==='circle'){const a=index*2*Math.PI/n,r=n===1?0:Math.max(dx,n*Math.hypot(dx,dy)/(2*Math.PI));baseX=Math.cos(a)*r;baseY=Math.sin(a)*r;baseAngle=a+Math.PI/2;}const local={x:baseX+(ue.x||0),y:baseY+(ue.y||0)},p=rotate(local,field.angle);Object.assign(u,{x:field.x+p.x,y:field.y+p.y,angle:baseAngle+field.angle+(ue.angle||0)*Math.PI/180,fieldId:id,local,overridden:!!Object.keys(ue).length});}
 }return fields;
}
export function generatorPositions(result,s){
 const occupied=[],units=result.units||[],localPlant=s.armada&&units.length;
 const avoid=localPlant?units.map(u=>rect(u,u.envelopeW+1,u.envelopeD+1,s.clearance)):[];
 const per=Math.max(1,Math.ceil(s.generatorCount/units.length));
 return Array.from({length:s.generatorCount??s.noiseCount??1},(_,i)=>{const id='G'+(i+1),e=s.generatorEdits?.[id]||{},owner=localPlant?units[Math.min(units.length-1,Math.floor(i/per))]:null;
 if(owner&&!Object.keys(e).length){
  const p=owner.pad||{x:0,y:0,w:owner.envelopeW,d:owner.envelopeD};
  const past=p.w/2+2*s.clearance+5.5,side=p.d/2+2*s.clearance+2;
  const options=[[p.w*.23,-side],[p.w*.23,side],[-p.w*.23,-side],[-p.w*.23,side],[-past,-side],[-past,side],[past,-side],[past,side],[past,0],[past+11+2*s.clearance,0],[-past-11-2*s.clearance,-side],[-past-11-2*s.clearance,side]];
  let choice;
  for(const [dx,dy] of options){
   const local={x:p.x+dx,y:p.y+dy},q=rotate(local,owner.angle);
   const g={id,x:owner.x+q.x,y:owner.y+q.y,angle:owner.angle,unitId:owner.id,anchor:owner.id,local,lift:0,h:3.2,w:10,d:3,overridden:false};
   const ring=rect(g,10,3,s.clearance);
   if(!choice)choice=g;
   if(!avoid.some(r=>ringsIntersect(ring,r))&&!occupied.some(r=>ringsIntersect(ring,r))){choice=g;break;}
  }
  occupied.push(rect(choice,10,3,s.clearance));return choice;
 }
 const anchor=e.anchor||'plant';let parent=anchor==='site'?{x:0,y:0,angle:0}:anchor==='plant'?{...result.energy,angle:(s.rotation||0)*Math.PI/180}:result.fields?.find(f=>f.id===anchor)||result.units.find(u=>u.id===anchor);parent??={...result.energy,angle:0};const local={x:e.x??(i-((s.generatorCount??s.noiseCount??1)-1)/2)*18,y:e.y??12},p=rotate(local,parent.angle||0);const g={id,unitId:owner?.id,x:parent.x+p.x,y:parent.y+p.y,angle:(parent.angle||0)+(e.angle||0)*Math.PI/180,anchor,local,lift:e.z||0,h:3.2,w:10,d:3,overridden:!!Object.keys(e).length};occupied.push(rect(g,10,3,s.clearance));return g;});}
export function rect(p,w,d,pad=0){const resolved=resolveRect(p,w,d);p=resolved.pose;w=resolved.w;d=resolved.d;return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>{const q=rotate({x:x*(w/2+pad),y:y*(d/2+pad)},p.angle||0);return {x:p.x+q.x,y:p.y+q.y};});}
export function insideFootprint(ring,site){if(!site)return true;return samplePath([...ring,ring[0]],.5).every(p=>inPolygons(p,site.polygons))&&!site.polygons.some(poly=>poly.slice(1).some(h=>h.some(p=>inPolygons(p,[[ring]]))));}
const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
export function ringsIntersect(a,b){if(a.some(p=>inPolygons(p,[[b]]))||b.some(p=>inPolygons(p,[[a]])))return true;return a.some((p,i)=>b.some((q,j)=>{const p2=a[(i+1)%a.length],q2=b[(j+1)%b.length];return cross(p,p2,q)*cross(p,p2,q2)<0&&cross(q,q2,p)*cross(q,q2,p2)<0;}));}
export function polygonHit(ring,polys){return polys.some(poly=>{if(!ringsIntersect(ring,poly[0]))return false;return !poly.slice(1).some(h=>ring.every(p=>inPolygons(p,[[h]]))&&!ring.some((p,i)=>h.some((q,j)=>cross(p,ring[(i+1)%ring.length],q)*cross(p,ring[(i+1)%ring.length],h[(j+1)%h.length])<0&&cross(q,h[(j+1)%h.length],p)*cross(q,h[(j+1)%h.length],ring[(i+1)%ring.length])<0)));});}
export function generatorConflict(g,result,s,site){const ring=rect(g,10,3,s.clearance);if(!insideFootprint(ring,site))return 'Aggregat med servicebelte krysser eiendomsgrensen.';if(result.units.some(u=>ringsIntersect(ring,rect(u,result.w,result.d,s.clearance))))return 'Aggregatet treffer en enhet eller servicebelte.';if((site?.buildings?.features||[]).some(f=>polygonHit(ring,localPolygons(f.geometry,site.origin))))return 'Aggregatet treffer kartlagt bebyggelse.';if(result.generators?.some(q=>q.id!==g.id&&Math.abs((q.lift||0)-(g.lift||0))<3.2&&ringsIntersect(ring,rect(q,10,3,s.clearance))))return 'Aggregatenes servicebelter overlapper.';return null;}
export function residentialReceptors(site,s){const out=(s.receptors||[]).map((p,i)=>({...p,id:'R'+(i+1),name:p.name||'Manuelt boligpunkt '+(i+1),source:'Manuelt kontrollpunkt'}));if(!site)return out;
 const fs=[...(site.buildings?.features||[]),...(site.context?.features?.features||[]).filter(f=>f.properties?.category==='residential')];
 for(const f of fs){const p=f.properties||{},tags=p.tags||p;if(!(/^(house|residential|apartments|detached|semidetached_house|terrace|dormitory)$/.test(tags.building)||p.category==='residential'))continue;const polygons=localPolygons(f.geometry,site.origin);for(const poly of polygons){const pts=samplePath([...poly[0],poly[0][0]],25);for(const pt of pts)out.push({...pt,id:'B'+out.length,name:p.name||'Kartlagt bolig / boligområde',source:'OpenStreetMap · ufullstendig dekning'});}}
 return out.slice(0,600);
}
export function validateSpatial(s){for(const [key,limit]of [['fieldEdits',5000],['unitEdits',UNIT_EDIT_LIMIT],['generatorEdits',10000]]){const edits=s[key]||{};if(typeof edits!=='object'||Object.keys(edits).length>48)throw Error('Ugyldig plassering: '+key);for(const e of Object.values(edits)){if(key==='generatorEdits'&&e.z!=null&&(!Number.isFinite(e.z)||e.z<0||e.z>20))throw Error('Aggregathøyde må være 0–20 m');for(const k of ['x','y','angle'])if(e[k]!=null&&(!Number.isFinite(e[k])||Math.abs(e[k])>(k==='angle'?360:limit)))throw Error('Ugyldig plassering: '+key);if(e.anchor&&!/^(site|plant|[FU][1-9]\d{0,2})$/.test(e.anchor))throw Error('Ukjent tilknytning.');}}
 for(const e of Object.values(s.fieldEdits||{}))if(e.pattern&&!['inherit','row','cluster','circle'].includes(e.pattern))throw Error('Ukjent feltorganisering.');if(!Number.isInteger(s.generatorCount)||s.generatorCount<1||s.generatorCount>849)throw Error('Antall installerte aggregater må være 1–849.');if(!Number.isInteger(s.fieldSize)||s.fieldSize<1||s.fieldSize>8||!['ground','deck','canopy'].includes(s.coolingMode)||!Number.isFinite(s.coolingHeight)||s.coolingHeight<2.1||s.coolingHeight>12)throw Error('Ugyldig felt eller kjøleplassering.');if(!Array.isArray(s.receptors)||s.receptors.length>100||s.receptors.some(p=>![p.x,p.y].every(Number.isFinite)||Math.abs(p.x)>10000||Math.abs(p.y)>10000))throw Error('Ugyldige boligpunkter.');return s;}

import {plateSnap} from './plate-snap.mjs';
import {inPolygons,segmentDistance} from './geo.mjs';
import {rect} from './spatial.mjs';
import {padBox} from './footprint.mjs';
import {prepareRegion,outsideArea} from './polygon-check.mjs';
export class EditContext{
 constructor(){this.path=[];this.isolated=false;}
 enter(entity,result){const [kind,id]=entity.split(':'),u=result.units.find(u=>u.id===id);if(!u)return false;const chain=['field:'+u.fieldId,'unit:'+u.id];if(kind==='module')chain.push(entity);
 let n=0;while(n<this.path.length&&this.path[n]===chain[n])n++;this.path=chain.slice(0,Math.min(chain.length,n+1));return true;}
 escape(){if(this.isolated){this.isolated=false;return true;}if(this.path.length){this.path.pop();return true;}return false;}
 toggleIsolation(){if(this.path.length)this.isolated=!this.isolated;}
 get active(){return this.path.at(-1)||null;}
}
const regionCache=new WeakMap();
function physical(r){const map=new Map();for(const u of r.units){const p=padBox(u);map.set(u.id,rect(p,p.w,p.d));}for(const g of r.generators||[])map.set(g.id,rect(g,10,3));if(r.energy&&!r.energy.anchorOnly)map.set('energy',rect({...r.energy,angle:0},7,4));return map;}
export function physicalBoundaryWorsened(before,after,site){
 if(!site)return false;let cached=regionCache.get(site);if(cached?.polygons!==site.polygons){cached={polygons:site.polygons,region:prepareRegion(site.polygons)};regionCache.set(site,cached);}
 const cost=ring=>outsideArea(ring,cached.region)+.01*ring.filter(p=>!inPolygons(p,cached.region.local)).reduce((sum,p)=>sum+Math.min(...cached.region.local.flatMap(poly=>poly.flatMap(r=>r.map((q,i)=>segmentDistance(p,q,r[(i+1)%r.length]))))),0);const old=physical(before);for(const [id,ring]of physical(after)){const a=cost(ring),b=old.has(id)?cost(old.get(id)):0;if(a>b+.005)return true;}return false;
}
export function snapPlate(unit,point,others,tolerance=1){const {delta}=plateSnap([{...unit,x:point.x,y:point.y}],others,{tolerance});return {x:point.x+delta.x,y:point.y+delta.y};}
export function naturalPoints(b,spacing,limit){
 let seed=(Math.round(b.minX*73+b.minY*91+spacing*1231)^7919)>>>0;const random=()=>{seed+=0x6D2B79F5;let t=seed;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;},points=[],cell=spacing*.55,buckets=new Map(),count=Math.min(18000,Math.max(limit*12,Math.ceil((b.maxX-b.minX)*(b.maxY-b.minY)/(spacing*spacing)*4)));
 for(let i=0;i<count;i++){const p={x:b.minX+random()*(b.maxX-b.minX),y:b.minY+random()*(b.maxY-b.minY),variation:random()},gx=Math.floor(p.x/cell),gy=Math.floor(p.y/cell);let near=false;for(let x=gx-1;x<=gx+1&&!near;x++)for(let y=gy-1;y<=gy+1;y++)if((buckets.get(x+','+y)||[]).some(q=>Math.hypot(p.x-q.x,p.y-q.y)<cell)){near=true;break;}if(near)continue;const key=gx+','+gy;if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(p);points.push(p);if(points.length>=limit)break;}return points;
}

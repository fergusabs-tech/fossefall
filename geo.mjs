export const toLocal=(p,o)=>({x:(p[0]-o.lon)*111320*Math.cos(o.lat*Math.PI/180),y:(o.lat-p[1])*111320});
export const toGeo=(p,o)=>[o.lon+p.x/(111320*Math.cos(o.lat*Math.PI/180)),o.lat-p.y/111320];
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function ringArea(p){return Math.abs(p.reduce((sum,a,i)=>{const b=p[(i+1)%p.length];return sum+a.x*b.y-b.x*a.y;},0)/2);}
export function inRing(p,ring){let v=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)v=!v;}return v;}
export function inPolygons(p,polys){return polys.some(r=>inRing(p,r[0])&&!r.slice(1).some(h=>inRing(p,h)));}
export function localPolygons(geometry,origin){const p=geometry?.type==='Polygon'?[geometry.coordinates]:geometry?.type==='MultiPolygon'?geometry.coordinates:[];return p.map(r=>r.map(ring=>ring.map(p=>toLocal(p,origin))));}
export function segmentDistance(p,a,b){const l=(b.x-a.x)**2+(b.y-a.y)**2,t=l?Math.max(0,Math.min(1,((p.x-a.x)*(b.x-a.x)+(p.y-a.y)*(b.y-a.y))/l)):0;return distance(p,{x:a.x+t*(b.x-a.x),y:a.y+t*(b.y-a.y)});}
export function samplePath(path,step=2){const out=[];for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],n=Math.max(1,Math.ceil(distance(a,b)/step));for(let k=0;k<n;k++)out.push({x:a.x+(b.x-a.x)*k/n,y:a.y+(b.y-a.y)*k/n});}if(path.length)out.push(path.at(-1));return out;}
export function alongPath(path,dist){for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],len=distance(a,b);if(dist<=len||i===path.length-1){const t=Math.min(1,dist/(len||1));return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,angle:Math.atan2(b.y-a.y,b.x-a.x)};}dist-=len;}return {x:0,y:0,angle:0};}
export const pathLength=p=>p.slice(1).reduce((v,b,i)=>v+distance(p[i],b),0);
export function validateSite(site){
 if(!site||site.schema!=='modulverksted.site.v1'||![site.origin?.lat,site.origin?.lon].every(Number.isFinite)||site.origin.lat<57||site.origin.lat>72||site.origin.lon<4||site.origin.lon>32)throw Error('Tomt: ugyldig geografisk referanse for fastlands-Norge.');
 const polys=site.polygons;if(!Array.isArray(polys)||polys.length>500||!polys.length||polys.some(p=>!Array.isArray(p)||!p.length||p.some(r=>!Array.isArray(r)||r.length<4||r.length>100000||r.some(q=>![q.x,q.y].every(Number.isFinite)||Math.abs(q.x)>100000||Math.abs(q.y)>100000))))throw Error('Tomt: ugyldige grenseflater.');
 if(site.guide&&(!Array.isArray(site.guide)||site.guide.length>2000||site.guide.some(p=>![p.x,p.y].every(Number.isFinite))))throw Error('Ugyldig føringslinje.');
 return site;
}

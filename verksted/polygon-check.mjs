import './vendor/polygon-clipping.mjs';
import {inPolygons} from './geo.mjs';
const clip=globalThis.polygonClipping;
// Micrometre quantization prevents floating-point slivers at coincident offset edges.
const coord=p=>[Math.round(p.x*1e6)/1e6,Math.round(p.y*1e6)/1e6];
const bbox=p=>({minX:Math.min(...p.map(q=>q.x)),maxX:Math.max(...p.map(q=>q.x)),minY:Math.min(...p.map(q=>q.y)),maxY:Math.max(...p.map(q=>q.y))});
const hit=(a,b)=>a.minX<=b.maxX&&a.maxX>=b.minX&&a.minY<=b.maxY&&a.maxY>=b.minY;
const area=r=>Math.abs(r.slice(1).reduce((s,p,i)=>s+r[i][0]*p[1]-p[0]*r[i][1],0))/2;
export function prepareRegion(polygons){const coordinates=polygons.length?clip.union(...polygons.map(p=>p.map(r=>r.map(coord)))):[],local=coordinates.map(p=>p.map(r=>r.map(([x,y])=>({x,y})))),edges=local.flatMap(p=>p.flatMap(r=>r.slice(1).map((b,i)=>bbox([r[i],b]))));return {coordinates,local,edges};}
export function containedPolygon(ring,region){if(!region.coordinates.length)return false;const b=bbox(ring);if(!region.edges.some(e=>hit(e,b)))return inPolygons(ring[0],region.local);const difference=clip.difference([ring.map(coord)],region.coordinates);return difference.reduce((sum,p)=>sum+area(p[0])-p.slice(1).reduce((s,r)=>s+area(r),0),0)<1e-8;}

export function outsideArea(ring,region){const difference=clip.difference([ring.map(coord)],region.coordinates);return difference.reduce((sum,p)=>sum+area(p[0])-p.slice(1).reduce((s,r)=>s+area(r),0),0);}

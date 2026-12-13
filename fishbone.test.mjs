import test from 'node:test';
import assert from 'node:assert/strict';
import {defaults,generate,seedCatalog,fishboneOptions,assessFishbone,compactOffsets} from './engine.mjs';
import {armadaDefaults,applyArmadaCatalog} from './layout.mjs';
import {previewMainRoad,runTracking} from './tracking.mjs';
import {SEMI_PROFILE,roadWorkingValues} from './vehicle-profiles.mjs';
import {pathLength,distance} from './geo.mjs';
import {minimumRadius} from './infrastructure.mjs';

const catalog=applyArmadaCatalog(seedCatalog(),armadaDefaults);
const s={...defaults,armada:armadaDefaults,pattern:'herringbone',gap:3,count:11,foundation:'slab',
 fieldEdits:{F1:{x:-52,y:80}},rotation:30,offsetX:8,offsetY:-6};
const flat={origin:{lat:59,lon:10},buildings:{features:[]},
 polygons:[[[{x:-360,y:-360},{x:360,y:-360},{x:360,y:360},{x:-360,y:360}]]]};
const gen=(q,site=null)=>generate(q,catalog,null,site);

test('Outlier U1 can be restored without moving its ten neighbours',()=>{
 const before=structuredClone(s),r=gen(s);
 const one=fishboneOptions(s,r).find(o=>!o.compact);
 assert.deepEqual(one.ids,['U1']);
 const after=gen(one.state);
 assert.ok(distance(after.units[0],r.slots[0])<1e-6);
 for(let i=1;i<11;i++)assert.ok(distance(after.units[i],r.units[i])<1e-6);
 assert.deepEqual(s,before);
 const locked={...r,units:r.units.map((u,i)=>i?u:{...u,plateGroup:'P1'})};
 assert.equal(fishboneOptions(s,locked).length,0);
});

test('Eleven units form two regular rows with the doors facing the outer loop',()=>{
 const r=gen(s),p=fishboneOptions(s,r).find(o=>o.compact),n=gen(p.state);
 const choice=assessFishbone(s,r,p,n);
 assert.ok(choice&&choice.saved>30);
 assert.equal(n.plateClearanceIssue,null);
 assert.equal(n.logistics.curve.bends,0);
 assert.equal(n.stats.roadUnitConflicts+n.stats.generatorConflicts+n.stats.roadEquipmentConflicts+n.stats.serviceConflicts,0);
 assert.equal(n.logistics.bays.filter(b=>!b.outside&&!b.conflict).length,11);
 for(const [i,u] of n.units.entries()){
  assert.ok(Math.cos(u.angle-s.rotation*Math.PI/180)*(i%2?-1:1)>0);
  if(i>=2){
   const p=n.units[i-2],a=s.rotation*Math.PI/180;
   assert.ok(Math.abs((u.x-p.x)*Math.cos(a)+(u.y-p.y)*Math.sin(a))<1e-6);
  }
 }
 assert.equal(fishboneOptions(p.state,n).length,0);
 const rejected={...n,stats:{...n.stats,roadBuildingConflicts:10}};
 assert.equal(assessFishbone(s,r,p,rejected),null);
 const shifted=compactOffsets(p,n,flat,null);
 assert.ok(shifted.length>0&&shifted.length<=6);
 assert.ok(shifted.every(o=>o.state.count===11&&o.state.rotation===s.rotation));
});

test('Both working profiles produce a convex loop with tangent curves and full minimum radius',()=>{
 for(const vehicle of [s.vehicle,SEMI_PROFILE]){
  const work=roadWorkingValues(vehicle,5);
  const q={...s,vehicle,roadWidth:work.width,turnRadius:5,fishCompact:true,fieldEdits:{}};
  const r=gen(q);
  assert.ok(minimumRadius(r.road)>=work.radius-.00001);
  assert.equal(r.stats.profileIssue,0);
  assert.ok(pathLength(r.road)>0);
  const ring=r.road.slice(0,-1);
  for(const [i,a] of ring.entries()){
   const b=ring[(i+1)%ring.length],c=ring[(i+2)%ring.length];
   assert.ok((b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x)>-1e-7);
  }
 }
});

test('Automatic plan tracking matches continuous simulation, including a conflict across batches',async()=>{
 const q={...s,fieldEdits:{},fishCompact:true},r=gen(q,flat);
 const p=r.road[0];
 r.arrival={placed:true,polygon:[[-10,-10],[10,-10],[10,10],[-10,10]].map(([x,y])=>({x:p.x+x,y:p.y+y}))};
 const sim=await previewMainRoad(r,q,flat);
 const expected=runTracking(r,q,flat,{step:.5});
 assert.ok(sim.events.some(e=>e.issues.includes('Administrasjon og besøk')));
 assert.deepEqual(sim.events,expected.events);
 assert.equal(sim.summary.conflictFrames,expected.summary.conflictFrames);
 assert.equal(sim.frames.length,expected.frames.length);
 await assert.rejects(previewMainRoad(r,q,flat,AbortSignal.abort()),{name:'AbortError'});
});

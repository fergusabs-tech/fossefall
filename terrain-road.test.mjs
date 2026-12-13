import test from 'node:test';
import assert from 'node:assert/strict';
import {defaults,generate,optimize,seedCatalog} from './engine.mjs';
import {armadaDefaults,applyArmadaCatalog} from './layout.mjs';
import {roadWorkingValues,SEMI_PROFILE} from './vehicle-profiles.mjs';
import {runTracking} from './tracking.mjs';
import {distance,inRing,pathLength} from './geo.mjs';
import {minimumRadius} from './infrastructure.mjs';
import {tightRoad} from './tight-road.mjs';

const site={origin:{lat:59,lon:10},buildings:{features:[]},
 polygons:[[[{x:-350,y:-350},{x:350,y:-350},{x:350,y:350},{x:-350,y:350}]]]};
const c=applyArmadaCatalog(seedCatalog(),armadaDefaults);
const base={...defaults,armada:armadaDefaults,foundation:'columns',generatorCount:4,maxGrade:6,crossFall:3};

test('Hovedsløyfen trekkes inn uten å kutte servicebeltene',()=>{
 const old=generate({...base,closeRoad:false},c),r=generate(base,c),q=r.logistics.curve;
 console.log('Ryggrad, 4 enheter. Før og etter (m)',pathLength(old.road),pathLength(r.road),q.measured);
 assert.ok(pathLength(r.road)<pathLength(old.road));
 assert.ok(q.measured>=base.roadGap);
 // The new rectangular layout no longer requires a recess for a central transformer.
 const recess=tightRoad([0,110].map(x=>({x,y:0,w:25,d:20,angle:0})),null,[],{...base,roadStyle:'recess'});
 assert.ok(recess.bends>0&&recess.measured>=base.roadGap);
 assert.equal(r.stats.roadUnitConflicts+r.stats.roadEquipmentConflicts,0);
 assert.equal(r.stats.turnConflicts,0);
 assert.equal(distance(r.road[0],r.road.at(-1)),0);
 for(const p of [...r.footprints,...r.generators])assert.ok(inRing(p,r.road));
});
for(const vehicle of [base.vehicle,SEMI_PROFILE])test('Sporing på syntetisk flat teig, '+(vehicle.kind||'vt22'),()=>{
 const work=roadWorkingValues(vehicle,15);
 const s={...base,vehicle,roadWidth:work.width};
 const r=generate(s,c,null,site);
 assert.ok(minimumRadius(r.road)+.00001>=work.radius);
 for(const driveDirection of ['forward','opposite']){
  const sim=runTracking(r,{...s,driveDirection},site);
  console.log(vehicle.kind||'vt22',driveDirection,work,sim.frames.length,sim.summary.conflictFrames);
  assert.equal(sim.summary.conflictFrames,0,JSON.stringify(sim.summary));
  assert.equal(sim.summary.passed,true);
 }
});
test('For smal vei og urealistisk førerhus flagges',()=>{
 assert.equal(generate({...base,roadWidth:5},c).stats.profileIssue,1);
 assert.equal(roadWorkingValues({...SEMI_PROFILE,cabRear:1}).unresolved,true);
});
test('Plassering langs kotene reduserer høydeforskjell under platene',async()=>{
 const s={...base,terrain:'slope',slope:8,pattern:'row',civilGrading:false,maxGrade:10};
 const before=generate(s,c),best=await optimize(s,c);
 console.log('Dalside',best.tested,best.state.rotation,before.stats.maxSupport,best.result.stats.maxSupport);
 assert.ok(best.result.stats.maxSupport<before.stats.maxSupport);
 assert.equal(s.rotation,0);
 assert.equal(best.state.count,s.count);
});
test('Importert terreng med manglende data gir ingen vilkårlig flytting',async()=>{
 const s={...base,pattern:'guide',guidePath:[{x:-120,y:0},{x:120,y:0}],terrain:'import',rotation:35,offsetX:7};
 const best=await optimize(s,c,null);
 assert.equal(best.changed,false);
 assert.equal(best.state.rotation,35);
 assert.deepEqual(best.state.guidePath,s.guidePath);
});
test('500 roterte og forskjøvede oppsett, flere radier og kjøretøy',()=>{
let seed=3178;const random=()=>((seed=seed*16807%2147483647)/2147483647);
let fail=0,turns=0;
for(let i=0;i<500;i++){
 let q={...defaults,roadStyle:i%3?'straight':'recess',vehicle:i%2?SEMI_PROFILE:defaults.vehicle,driveRoadOffset:i%7-4,roadGap:i%4,turnRadius:[5,15,18,25,35,50][i%6],roadWidth:6+i%10};
 let pads=Array.from({length:1+i%12},(_,j)=>({x:Math.round(random()*100),y:Math.round(random()*100),angle:random()*3,w:25+18*random(),d:8+15*random()}));
 let r=tightRoad(pads,{x:40,y:40},[],q);if(r.bends)turns++;
 if(!Number.isFinite(r.minRadius)||r.minRadius+1e-5<r.requiredRadius||r.measured<q.roadGap-.001){fail++;if(fail<6)console.log('BAD',i,r.minRadius,r.requiredRadius,r.measured,q.roadGap);}
}

 assert.equal(fail,0);
 assert.ok(turns>0);
});
test('Lokale trafoer og aggregater følger enhetenes last og PUE',()=>{
 for(const [nIT,pue,nT] of [[1,1.2,1],[2,1.2,1],[3,1.2,2],[4,1.2,2],[4,2,3]]){
  const armada={...armadaDefaults,nIT,nPW:nIT,nCO:nIT,nDC:2*nIT};
  const r=generate({...base,count:2,armada,pue},applyArmadaCatalog(seedCatalog(),armada));
  assert.equal(r.transformers.length,2*nT);
  assert.equal(r.energy.anchorOnly,true);
  assert.equal(r.generators.length,2*Math.ceil(1.77*nIT/2*pue/2.4));
  assert.equal(new Set(r.transformers.map(t=>t.x+' '+t.y)).size,2*nT);
 }
});
test('Administrasjon, besøk og lommer ved automatisk vei',()=>{
 for(const pattern of ['spine','row','cluster','arc','circle','courtyard','snake']){
  const r=generate({...base,pattern},c,null,site),a=r.arrival;
  assert.ok(a.placed,pattern);
  assert.equal(a.people,7);
  assert.equal(a.officeArea+a.visitorArea,a.adminArea);
  assert.ok(r.parking.banks.some(b=>b.external&&b.id===a.bankId));
  assert.ok(a.polygon.every(p=>!inRing(p,r.logistics.securityOuter)));
  assert.equal(r.stats.bayMissing+r.stats.bayConflicts+r.stats.bayOutside,0,pattern);
  assert.equal(r.logistics.bays.length,4);
  assert.ok(r.quantities.radiusM>=15-1e-5);
 }
});
test('Uten ytre parkering vises et avvik i stedet for et fiktivt bygg',()=>{
 const r=generate({...base,securityType:'none'},c);
 assert.equal(r.stats.arrivalMissing,1);
 assert.equal(r.arrival.placed,false);
 assert.ok(!r.feasible);
});
test('Elleve enheter i ryggrad med vedlikehold, aggregater og publikumsbygg',()=>{
 const s={...base,count:11,targetMW:19.47,generatorCount:11};
 const r=generate(s,c,null,site),z=r.stats;
 assert.equal(r.transformers.length,11);
 assert.equal(r.generators.length,11);
 assert.equal(r.logistics.bays.length,11);
 assert.equal(z.roadUnitConflicts+z.generatorAccessMissing+z.generatorConflicts+z.roadEquipmentConflicts+z.bayOutside+z.bayConflicts+z.bayMissing,0);
 assert.equal(r.arrival.people,19);
 assert.ok(r.arrival.placed);
 assert.equal(r.arrival.bankId,'E1');
 for(const driveDirection of ['forward','opposite']){
  const t=runTracking(r,{...s,driveDirection},site);
  console.log('11 enheter',driveDirection,t.frames.length,t.summary.conflictFrames);
  assert.equal(t.summary.conflictFrames,0,JSON.stringify(t.summary));
 }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {defaults,generate,seedCatalog,validateState} from './engine.mjs';
import {armadaDefaults,applyArmadaCatalog} from './layout.mjs';
import {entranceChange,entranceObject} from './parking-edit.mjs';
import {chooseAt} from './editor.mjs';
import {driftParts} from './arrival-form.mjs';
import {inRing,distance} from './geo.mjs';
import {previewMainRoad} from './tracking.mjs';
const c=applyArmadaCatalog(seedCatalog(),armadaDefaults);
const s={...structuredClone(defaults),armada:armadaDefaults,driftEnabled:true};
const gen=q=>generate(q,c);
const r=gen(s);

test('D1 preserves the original Setesdal triangles and height',()=>{
 const m=JSON.parse(readFileSync(new URL('./setesdal-ref.json',import.meta.url),'utf8')).m[132];
 const v=Buffer.from(m.p,'base64'),part=driftParts(r.drift)[0];
 assert.equal(part.vertices.length,v.length/4);
 const a=Math.atan2(1.642,34.461);
 for(let i=0;i<v.length;i+=12){
  const x=v.readFloatLE(i)-49.68,z=v.readFloatLE(i+8)+44.306;
  const target=[x*Math.cos(a)+z*Math.sin(a)-17.245,v.readFloatLE(i+4)-.1,-x*Math.sin(a)+z*Math.cos(a)-6.615];
  target.forEach((p,j)=>assert.ok(Math.abs(p-part.vertices[i/4+j])<.001));
 }
 assert.equal(r.drift.h,7.91);
 assert.equal(Math.round(r.drift.w*r.drift.d),457);
});

test('Technical building is independent of the entrance and IT capacity',async()=>{
 const off=gen({...s,driftEnabled:false});
 assert.ok(r.arrival.placed&&r.drift.placed);
 assert.equal(off.drift,null);
 assert.equal(r.stats.itMW,off.stats.itMW);
 assert.equal(r.arrival.people,off.arrival.people);
 assert.equal(r.stats.driftConflicts,0,JSON.stringify(r.drift.issues));
 assert.ok(r.drift.polygon.every(p=>inRing(p,r.road)));
 assert.ok(r.logistics.curve.minRadius>=15-.001);
 assert.equal(r.logistics.bays.length,s.count);
 const sim=await previewMainRoad(r,s,null);
 assert.ok(!sim.events.some(e=>e.issues.includes('Driftsbygg D1')));
});

test('D1 can be picked, moved, rotated, saved and restored',()=>{
 const d=r.drift;
 assert.equal(chooseAt(d,r,s),'drift:D1');
 assert.equal(entranceObject(r,'drift','D1'),d);
 const p={x:d.x+2,y:d.y-1,angle:75};
 const moved=entranceChange(s,r,'drift','D1',p,true);
 validateState(moved);
 const again=gen(JSON.parse(JSON.stringify(moved)));
 assert.ok(distance(again.drift,p)<.0001);
 assert.ok(Math.abs(again.drift.angle-75*Math.PI/180)<.0001);
 assert.ok(again.drift.manual);
 assert.equal(moved.arrivalEdit,s.arrivalEdit);
 assert.deepEqual(moved.parkingEdits,s.parkingEdits);
 assert.throws(()=>validateState({...s,driftEdit:{x:NaN,y:0,angle:0}}));
});
test('Manual overlap is kept and reported',()=>{
 const u=r.units[0],q=gen({...s,driftEdit:{x:u.x,y:u.y,angle:0}});
 assert.ok(q.stats.driftConflicts>0);
 assert.equal(q.feasible,false);
 assert.equal(q.drift.x,u.x);
});

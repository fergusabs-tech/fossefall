import test from 'node:test';
import assert from 'node:assert/strict';
import {generate,defaults,validateState,seedCatalog} from './engine.mjs';
import {armadaDefaults,applyArmadaCatalog} from './layout.mjs';
import {entranceChange,entranceObject} from './parking-edit.mjs';
import {History} from './editor-state.mjs';
import {distance} from './geo.mjs';
import {chooseAt} from './editor.mjs';
import {arrivalParts} from './arrival-form.mjs';
const c=applyArmadaCatalog(seedCatalog(),armadaDefaults);
const s={...structuredClone(defaults),armada:armadaDefaults,foundation:'columns',generatorCount:4};
const r=generate(s,c),a=r.arrival,p=entranceObject(r,'parking',a.bankId);
const pose=(q,dx,dy,degrees=0)=>({x:q.x+dx,y:q.y+dy,angle:q.angle*180/Math.PI+degrees});
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,x+' ≠ '+y);
const same=(q,b)=>{near(q.x,b.x);near(q.y,b.y);near(q.angle,b.angle);};
test('Direct picking and independent building movement',()=>{
 assert.equal(chooseAt(a,r,s),'arrival:ADM');
 assert.equal(chooseAt(p,r,s),'parking:'+p.id);
 const state=entranceChange(s,r,'arrival','ADM',pose(a,-9,2,15));
 const scene=generate(state,c);
 same(entranceObject(scene,'parking',p.id),p);
 near(scene.arrival.x,a.x-9);near(scene.arrival.y,a.y+2);
 near(scene.arrival.angle,a.angle+Math.PI/12);
 assert.ok(scene.arrival.walk&&scene.arrival.gap>10);
 const path=arrivalParts(scene.arrival).find(o=>o.name==='Gangforbindelse');
 near(path.b,scene.arrival.gap);assert.ok(Number.isFinite(path.yaw));
 assert.equal(s.arrivalEdit,null);
});
test('Parking alone stays independent, including all stalls and approach',()=>{
 const scene=generate(entranceChange(s,r,'parking',p.id,pose(p,0,9,15)),c),b=entranceObject(scene,'parking',p.id);
 same(scene.arrival,a);
 near(b.y,p.y+9);near(b.angle,p.angle+Math.PI/12);
 near(distance(b,b.slots[0]),distance(p,p.slots[0]));
 near(distance(b,b.entry),distance(p,p.entry));
 assert.ok(distance(b.access.at(-1),p.entry)>5);
});
test('Rigid move and rotation work from both handles and survive reload',()=>{
 for(const [kind,id,obj] of [['arrival','ADM',a],['parking',p.id,p]]){
  const state=entranceChange(s,r,kind,id,pose(obj,-12,1,15),true);
  const reopened=validateState(JSON.parse(JSON.stringify(state)));
  const result=generate(reopened,c),q=entranceObject(result,'parking',p.id);
  near(distance(result.arrival,q),distance(a,p));near(result.arrival.gap,a.gap);
  near(q.angle,p.angle+Math.PI/12);near(result.arrival.angle,a.angle+Math.PI/12);
  assert.equal(result.arrival.manual,true);assert.equal(q.manual,true);
 }
});
test('Locked site coordinates persist as the plant moves and history restores state',()=>{
 const state=entranceChange(s,r,'parking',p.id,pose(p,-10,0),true);
 const first=generate(state,c),second=generate({...state,offsetX:20,rotation:15},c);
 same(first.arrival,second.arrival);same(entranceObject(first,'parking',p.id),entranceObject(second,'parking',p.id));
 const history=new History(s);history.record(state);
 same(generate(history.undo(),c).arrival,a);
 same(generate(history.redo(),c).arrival,first.arrival);
 same(generate({...state,parkingEdits:{},arrivalEdit:null},c).arrival,a);
});
test('Conflict remains visible and is not treated as a clear layout',()=>{
 const state=entranceChange(s,r,'arrival','ADM',pose(p,0,0));
 const result=generate(state,c);
 near(result.arrival.x,p.x);near(result.arrival.y,p.y);
 assert.ok(result.stats.arrivalConflicts>0);
 assert.equal(result.feasible,false);
 assert.throws(()=>entranceChange(s,r,'arrival','ADM',{x:0,y:0,angle:NaN}));
 assert.throws(()=>validateState({...s,arrivalEdit:{x:0,y:Infinity,angle:0}}));
});

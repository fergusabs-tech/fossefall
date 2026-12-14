import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {capacityPlan,setCapacity,MAX_UNITS} from './capacity.mjs';
import {defaults,generate,validateState,seedCatalog} from './engine.mjs';
import {noiseDefaults,validateNoise} from './noise.mjs';
import {insightDefaults,validateInsight} from './site-insight.mjs';
import {armadaDefaults,applyArmadaCatalog} from './layout.mjs';
import {checkGroupUnlock} from './plate-groups.mjs';
import {physicalBoundaryWorsened} from './editor-context.mjs';

test('MW, decimal comma and exact boundaries',()=>{
 for(const [v,n] of [['7',4],['7,08',4],[7.09,5],['8',5],['20,5',12],[50,29],[100,57],[300,170],[500,283]]){
  const s={};setCapacity(s,'targetMW',v,1.77);
  assert.equal(s.targetMW,Number(String(v).replace(',','.')));
  assert.equal(s.count,n);
 }
 assert.equal(capacityPlan('targetMW',300,3.54).count,85);
 assert.equal(capacityPlan('targetMW',300,.885).count,339);
 assert.equal(capacityPlan('count',6,1.77).targetMW,10.62);
});

test('Invalid input does not corrupt the previous state',()=>{
 const s={count:4,targetMW:7};
 for(const v of [0,-1,NaN,'','0,0','2..0',Infinity,800])assert.throws(()=>setCapacity(s,'targetMW',v,1.77));
 for(const n of [1.5,MAX_UNITS+1])assert.throws(()=>setCapacity(s,'count',n,1.77));
 assert.deepEqual(s,{count:4,targetMW:7});
});

test('Actual demand handler keeps the goal on a small site and separates a large pending model',()=>{
 const site={origin:{lat:59,lon:10},buildings:{features:[]},polygons:[[[{x:-53,y:-45},{x:53,y:-45},{x:53,y:45},{x:-53,y:45}]]]};
 const s={...structuredClone(defaults),...structuredClone(noiseDefaults),...structuredClone(insightDefaults),armada:structuredClone(armadaDefaults),foundation:'columns',driftEnabled:true};
 const catalog=applyArmadaCatalog(seedCatalog(),s.armada);
 const context={s,catalog,site,terrain:null,validateState,validateNoise,validateInsight,checkGroupUnlock,physicalBoundaryWorsened,capacityPlan,setCapacity,MAX_UNITS,generate,toast(){},panel(){},invalidate(){}};
 const src=readFileSync(new URL('./app2.mjs',import.meta.url),'utf8');
 const handler=src.slice(src.indexOf('function applyDemand('),src.indexOf('function bindCapacity('));
 const run=new Function(...Object.keys(context),`let result=generate(s,catalog,terrain,site),preparedResult=null,noiseComparison='';
 function update(){result=preparedResult.result;}
 ${handler}
 return (key,value)=>{const old=result;const ok=applyDemand(key,value);return {ok,s,result,exceeds:physicalBoundaryWorsened(old,result,site)}}`)(...Object.values(context));
 let q=run('targetMW',8);
 assert.ok(q.ok&&q.exceeds&&q.result.stats.outside>0);
 assert.equal(q.s.targetMW,8);
 assert.equal(q.result.units.length,5);
 q=run('targetMW','20,5');
 assert.equal(q.s.targetMW,20.5);
 assert.equal(q.result.units.length,12);
 q=run('targetMW',300);
 assert.equal(q.s.targetMW,300);
 assert.equal(q.result.units.length,12);
 assert.ok(q.result.stats.shortfall>0);
 q=run('count',6);
 assert.equal(q.s.targetMW,10.62);
 assert.equal(q.result.units.length,6);
});

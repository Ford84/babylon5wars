import test from 'node:test';
import assert from 'node:assert/strict';
import {designerBases,newDraft,materialiseDraft} from '../design/ship-designer.mjs';
import {buildShipyardSnapshot} from '../catalogue/shipyard-snapshot.mjs';
import {compileTestHull} from '../catalogue/shipyard-test-hull.mjs';
import {getBuiltinShip} from '../../../shared/ship-catalog.mjs';
import {withBattleHulls} from '../../../worker/battle-hull-scope.mjs';
import {seededDie,balanceConfig,simulateBalanceDuel,summariseBalance} from '../simulation/shipyard-balance.mjs';
function candidate(){
 for(const b of designerBases())try{
  const d=newDraft(b.id),s=materialiseDraft(d).design.scs.systems.find(s=>s.kind==='weapon');d.name='Balance Armour Refit';d.operations=[{type:'edit-system',id:s.id,field:'armour',value:s.armour+1}];
  const h=compileTestHull(buildShipyardSnapshot(d),{designId:'benchmark',revision:1,combatPoints:b.cp+20,reviewNote:'Reviewed armour for controlled benchmark only.',confirmed:true});return {h,ref:getBuiltinShip(b.id)};
 }catch{}
 throw Error('No eligible benchmark hull');
}
test('seeded dice reproduce and stay in legal range',()=>{const a=seededDie(42),b=seededDie(42);for(let i=0;i<1000;i++){const sides=[6,10,20,100][i%4],x=a(sides);assert.equal(x,b(sides));assert.ok(x>=1&&x<=sides)}assert.throws(()=>seededDie(-1));assert.throws(()=>balanceConfig({pairs:13}));assert.throws(()=>balanceConfig({range:0}));});
test('authoritative duel runs both sides, mirror and deterministic results; no CP mutation',()=>{
 const {h,ref}=candidate(),config={seed:42,pairs:1,turns:2,range:3},before=JSON.stringify(h);
 const report=withBattleHulls([h],()=>{
  const a=simulateBalanceDuel(h,ref,config,0),b=simulateBalanceDuel(h,ref,config,1);
  assert.deepEqual(simulateBalanceDuel(h,ref,config,0),a);
  assert.equal(a.seed,b.seed);assert.equal(a.mirrored,false);assert.equal(b.mirrored,true);
  assert.ok(a.custom.shots+a.reference.shots+b.custom.shots+b.reference.shots>0,'Benchmark must actually fire weapons');
  for(const r of [a,b]){assert.ok(r.actions>0);assert.equal(r.custom.damageInflicted,r.reference.damageReceived);assert.ok(r.custom.hits<=r.custom.shots);assert.ok(r.custom.damageFraction<=1);}
  return summariseBalance(h,ref,config,[a,b]);
 });
 assert.equal(report.completed,2);assert.equal(report.complete,true);assert.equal(Object.values(report.outcomes).reduce((a,b)=>a+b,0),2);assert.equal(JSON.stringify(h),before);
 assert.throws(()=>simulateBalanceDuel(h,ref,config,0),/scoped/);
 console.log('Balance sample: '+JSON.stringify({custom:report.custom,reference:report.reference,outcomes:report.outcomes}));
});
test('failed engagement remains explicit and is never counted as a victory',()=>{const {h,ref}=candidate(),r=summariseBalance(h,ref,{pairs:1},[{index:0,error:'fixture'},{index:1,error:'fixture'}]);assert.equal(r.completed,0);assert.equal(r.failed,2);assert.equal(r.complete,false);assert.equal(r.custom.damagePer100CP,null);assert.equal(Object.values(r.outcomes).reduce((a,b)=>a+b,0),0);});

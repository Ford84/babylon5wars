import test from 'node:test';
import assert from 'node:assert/strict';
import {constellationTestHull} from '../shared/confederation-constellation-test.mjs';
import {shieldSnapshot,selectShield,shieldHitModifier,absorbShieldVolleys} from '../shared/shields.mjs';
import {regenerativeConfig,initialRegenerativeShields,planRegenerativePower,adjustRegenerativeCoverage,absorbRegenerativeVolleys,regenerativeProjectorCritical} from '../shared/regenerative-shields.mjs';

const hull=constellationTestHull(),config=regenerativeConfig(hull);
const fresh=()=>initialRegenerativeShields(config);
const hit=(state,volleys)=>absorbRegenerativeVolleys(state,{face:'forward',absorption:config.absorption,volleys});
const plan=(state,orders={},options={})=>planRegenerativePower(config,state,{turn:state.turn+1,orders,...options});
test('Constellation applies the forward projection before a single hybrid',()=>{
 const hybrids=hull.scs.systems.filter(s=>s.shieldType==='confederation-em-gravitic');
 assert.deepEqual(hybrids.map(s=>[s.arc.start,s.arc.end]),[[270,90],[0,180],[90,270],[180,0]]);
 assert.ok(hybrids.every(s=>s.arc.coverageDegrees===180&&s.powerRequired===undefined));
 const snapshot=shieldSnapshot(hybrids.map(s=>({id:s.id,strength:s.shieldFactor,destroyed:false,deactivated:false})));
 const args={range:0,attackerKind:'fighter-flight',sameHexFighterProtection:true,coveringIds:['hybrid_0','hybrid_1']};
 assert.ok(selectShield(snapshot,args).requiresChoice);
 const selected=selectShield(snapshot,{...args,selectedId:'hybrid_0'});
 const web=hull.confederationRules.interceptorWebRating;
 assert.deepEqual([hull.defence.forward,hull.defence.port].map(n=>[n,n+shieldHitModifier(selected),n+shieldHitModifier(selected)-web]),[[12,8,4],[19,15,11]]);
 const result=hit(fresh(),[55]);
 assert.deepEqual(result.volleys,[{absorbed:10,spent:10,damage:45}]);
 assert.deepEqual(absorbShieldVolleys(selected,result.volleys.map(v=>v.damage)).damage,[41]);
 assert.equal(result.state.strength.port,36);
 assert.equal(result.state.strength.forward,26);
});
test('pulses absorb individually and low strength limits absorption',()=>{
 const pulses=hit(fresh(),[12,12]);
 assert.deepEqual(pulses.volleys.map(v=>v.damage),[2,2]);
 assert.equal(pulses.state.strength.forward,16);
 const single=hit(fresh(),[24]);
 assert.equal(single.volleys[0].damage,14);
 assert.equal(single.state.strength.forward,26);
 const burst=hit(fresh(),[3,10,10,10,8,5]);
 assert.deepEqual(burst.volleys.map(v=>v.absorbed),[3,10,10,10,3,0]);
 assert.deepEqual(burst.volleys.map(v=>v.damage),[0,0,0,0,5,5]);
 assert.equal(burst.state.strength.forward,0);
});
test('projector loss collapses only unsupported arcs at upkeep and restoration starts empty',()=>{
 const p=plan(fresh(),{},{dead:['regen_0']});
 assert.equal(p.state.strength.forward,36);
 const collapsed=adjustRegenerativeCoverage(p.state,{generatorOnline:true,coverage:p.state.plan.coverage});
 assert.deepEqual(collapsed.strength,{forward:0,port:36,aft:36,starboard:36});
 const restored=plan(collapsed,{allocations:{regen_0:{forward:4}}});
 assert.equal(restored.state.covered.forward,true);
 assert.equal(restored.state.strength.forward,4);
 assert.equal(restored.power,0);
 const backup=plan(fresh(),{extensions:{regen_1:['forward']}},{dead:['regen_0']});
 assert.equal(backup.state.plan.coverage.forward,true);
 assert.equal(backup.power,2);
 assert.equal(backup.state.plan.projectors.regen_1.rate,3);
});
test('shutdown prevents purchases and generator loss collapses all four facings',()=>{
 for(const options of [{shutdown:true},{dead:['regen_generator']},{deactivated:['regen_generator']}]){
  assert.throws(()=>plan(fresh(),{capacityPurchases:{aft:1}},options));
  const p=plan(fresh(),{},options);
  const next=adjustRegenerativeCoverage(p.state,{generatorOnline:false,coverage:p.state.plan.coverage});
  assert.deepEqual(Object.values(next.strength),[0,0,0,0]);
 }
});
test('capacity costs two per point, starts empty and never changes absorption',()=>{
 const p=plan(fresh(),{capacityPurchases:{forward:18}});
 assert.equal(p.power,36);assert.equal(p.state.strength.forward,36);
 assert.equal(p.state.maximum.forward,54);
 assert.throws(()=>plan(fresh(),{capacityPurchases:{forward:19}}));
 const boosted=plan(fresh(),{capacityPurchases:{forward:4},allocations:{regen_0:{forward:4}}});
 assert.equal(hit(boosted.state,[11]).state.strength.forward,30);
 assert.equal(plan(boosted.state).state.strength.forward,36);
});
test('critical damage reduces safe overcharge and transfers cannot reuse the same reserve',()=>{
 const damaged=regenerativeProjectorCritical(fresh(),'regen_0',20).state;
 assert.deepEqual(plan(damaged,{extraRegeneration:{regen_0:5}}).criticalModifiers,{regen_0:1});
 assert.deepEqual(plan(damaged,{extraRegeneration:{regen_0:4}}).criticalModifiers,{});
 assert.equal(regenerativeProjectorCritical(damaged,'regen_0',25).destroyed,true);
 const s=fresh();s.strength.port=0;s.strength.starboard=0;
 const transfers=[{from:'forward',to:'port',amount:10},{from:'forward',to:'starboard',amount:8}];
 assert.equal(plan(s,{transfers}).state.strength.forward,18);
 transfers[1].amount++;
 assert.throws(()=>plan(s,{transfers}));
});

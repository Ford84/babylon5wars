import test from 'node:test';
import assert from 'node:assert/strict';
import {initialAblativeReserves,consumeAblativeReserve,discardAblativeSections} from '../shared/ablative-reserves.mjs';
import {regenerativeConfig,initialRegenerativeShields,absorbRegenerativeVolleys,planRegenerativePower,adjustRegenerativeCoverage,regenerativeProjectorCritical} from '../shared/regenerative-shields.mjs';
import {weaponTypeForRecord,weaponClasses} from '../shared/weapon-types.mjs';
import {createAdaptiveArmour,recordAdaptiveExposure,adaptiveOptions,allocateAdaptiveArmour,adaptiveProtection} from '../shared/adaptive-armour.mjs';
import {setHullScopeResolver} from '../shared/hull-registry.mjs';
import {VORCHAN_LIBRARY_RECORD} from '../shared/vorchan-trial-library.mjs';
import {VORCHAN_SCS_IDENTIFICATION} from '../shared/vorchan-scs-identification.mjs';
import {initialVorchanDamage,applyVorchanStandardVolley,applyFlashSystem,vorchanPostTurnStructureLoss} from '../shared/vorchan-damage.mjs';

test('reserve boxes are section specific, persistent, and bypassed for internal damage',()=>{
 const r=initialAblativeReserves({forward:18,primary:12,aft:12});
 const a=consumeAblativeReserve(r,{section:'forward',damage:14});
 assert.equal(a.reserves.forward.remaining,4);assert.equal(r.forward.remaining,18);
 const b=consumeAblativeReserve(a.reserves,{section:'forward',damage:9});
 assert.equal(b.damage,5);assert.equal(b.reserves.primary.remaining,12);
 assert.equal(consumeAblativeReserve(b.reserves,{section:'primary',damage:7,internal:true}).damage,7);
 assert.equal(discardAblativeSections(r,['forward']).forward.remaining,0);
 assert.throws(()=>initialAblativeReserves({unknown:4}));
 assert.throws(()=>consumeAblativeReserve(r,{section:'forward',damage:-1}));
});
test('canonical ship damage consumes reserve after armour without creating a critical',()=>{
 const id='custom-test:confederation-reserve-test';
 const hull={...VORCHAN_LIBRARY_RECORD,id,scs:VORCHAN_SCS_IDENTIFICATION,ablativeReserves:{forward:18,primary:12}};
 setHullScopeResolver(()=>new Map([[id,hull]]));
 try{
  const initial=initialVorchanDamage(id);
  const hit=applyVorchanStandardVolley({state:initial,damage:5,incoming:'forward',locationRoll:4});
  assert.equal(hit.state.tracks.plasma_forward.marked,0);
  assert.equal(hit.state.ablativeReserves.forward.remaining,17);
  assert.equal(hit.trace[0].ablativeAbsorbed,1);
  assert.deepEqual(hit.state.criticalCandidates,[]);
  const flash=applyFlashSystem({state:hit.state,systemId:'plasma_forward',damage:24});
  assert.equal(flash.state.ablativeReserves.forward.remaining,0);
  assert.ok(flash.state.tracks.plasma_forward.marked>0);
  assert.equal(initial.ablativeReserves.forward.remaining,18);
  const lost=vorchanPostTurnStructureLoss({...initial,destroyedSections:['forward']});
  assert.equal(lost.ablativeReserves.forward.remaining,0);
  assert.equal(lost.ablativeReserves.primary.remaining,12);
 }finally{setHullScopeResolver(()=>null);}
});
test('combined classes preserve class properties and adaptive minimum',()=>{
 const t=weaponTypeForRecord({class:'Plasma/Particle/Molecular'});
 assert.deepEqual(t.classes,['plasma','particle','molecular']);assert.equal(t.armourMode,'half');
 const m=weaponTypeForRecord({class:'Matter/Particle'});
 assert.equal(m.armourMode,'ignore');assert.equal(m.overkill,'discard');
 assert.equal(weaponTypeForRecord({class:'Laser/Particle'}).interceptable,false);
 assert.throws(()=>weaponClasses('Plasma/unknown'));assert.throws(()=>weaponClasses('Plasma/Plasma'));
 let a=createAdaptiveArmour({pool:6,maximumPerCategory:3});
 const hit={attackId:'one',weaponCategory:t.classes,hit:true,damageBeforeArmour:5,turn:1};
 a=recordAdaptiveExposure(a,hit);a=recordAdaptiveExposure(a,hit);
 assert.equal(adaptiveOptions(a,2).available.molecular,1);
 a=allocateAdaptiveArmour(a,{turn:2,phase:'ew',additions:{plasma:1,particle:1}});
 assert.equal(adaptiveProtection(a,t.classes),0);
 a=allocateAdaptiveArmour(a,{turn:3,phase:'ew',additions:{molecular:1}});
 assert.equal(adaptiveProtection(a,t.classes),1);
});
const faces=['forward','port','aft','starboard'];
const config={generatorId:'g',generatorCapacity:2,generatorPower:5,medium:false,absorption:10,maxStrength:Object.fromEntries(faces.map(f=>[f,40])),projectors:[{id:'p',regeneration:4,powerRequired:2,coverage:['forward']},{id:'q',regeneration:4,powerRequired:2,coverage:['aft','port','starboard']}]};
test('regenerative volleys spend exactly the damage stopped and preserve snapshots',()=>{
 const s=initialRegenerativeShields(config);
 const r=absorbRegenerativeVolleys(s,{face:'forward',absorption:10,volleys:[30,30]});
 assert.deepEqual(r.volleys,[{absorbed:10,spent:10,damage:20},{absorbed:10,spent:10,damage:20}]);
 assert.equal(s.strength.forward,40);assert.equal(r.state.strength.forward,20);
 assert.equal(absorbRegenerativeVolleys(s,{face:'forward',absorption:10,volleys:[12],continuation:true}).volleys[0].absorbed,10);
 const depleted=absorbRegenerativeVolleys(r.state,{face:'forward',absorption:10,volleys:[10,10]});
 assert.equal(depleted.state.strength.forward,0);
 const bleed=absorbRegenerativeVolleys(depleted.state,{face:'forward',absorption:10,volleys:[12]});
 assert.equal(bleed.volleys[0].damage,12);
 assert.equal(absorbRegenerativeVolleys(s,{face:'aft',absorption:10,volleys:[12],bypass:true}).state.strength.aft,40);
});
test('regenerative power validates coverage, costs, transfer and critical limits',()=>{
 const s=initialRegenerativeShields(config);s.strength.forward=20;s.strength.port=10;
 const plan=planRegenerativePower(config,s,{turn:1,orders:{extensions:{p:['port']},capacityPurchases:{forward:2},extraRegeneration:{p:7},allocations:{p:{forward:8}},transfers:[{from:'forward',to:'port',amount:5}]}});
 assert.equal(plan.power,13);assert.equal(plan.criticalModifiers.p,1);
 assert.equal(plan.state.strength.forward,23);assert.equal(plan.state.strength.port,15);
 assert.throws(()=>planRegenerativePower(config,s,{turn:1,orders:{extensions:{p:['aft']}}}));
 assert.throws(()=>planRegenerativePower(config,s,{turn:1,orders:{transfers:[{from:'forward',to:'aft',amount:1}]}}));
 assert.equal(regenerativeProjectorCritical(s,'p',20).state.losses.p,2);
 assert.equal(regenerativeProjectorCritical(s,'p',25).destroyed,true);
 const collapsed=adjustRegenerativeCoverage(s,{generatorOnline:false,coverage:Object.fromEntries(faces.map(f=>[f,true]))});
 assert.equal(collapsed.strength.forward,0);
 const restored=planRegenerativePower(config,collapsed,{turn:2,orders:{allocations:{p:{forward:4}}}});
 assert.equal(restored.state.strength.forward,4);
});
test('unverified shield configuration is rejected',()=>{
 assert.equal(regenerativeConfig({}),null);
 assert.throws(()=>regenerativeConfig({regenerativeShields:{verified:false}}));
});

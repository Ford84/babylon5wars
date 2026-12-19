import test from 'node:test';
import assert from 'node:assert/strict';
import {applyPermanentPowerLoss} from '../shared/permanent-power-loss.mjs';
import {newCondition,effectiveCondition} from '../shared/ship-condition.mjs';
import {shockReactorCapacityForHull} from '../shared/advanced-ship-state.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {VORCHAN_LIBRARY_RECORD as base} from '../shared/vorchan-trial-library.mjs';
test('permanent loss persists across turns and drains the shared power pool',()=>{
 const hull=hullProfile(base.id),capacity=shockReactorCapacityForHull(hull);
 const initial={libraryId:base.id,condition:newCondition(base.id)};
 const first=applyPermanentPowerLoss(initial,{amount:2,capacity});
 assert.equal(effectiveCondition(first,1).reactorLoss,2);
 assert.equal(effectiveCondition(first,2).reactorLoss,2);
 assert.equal(effectiveCondition(initial,1).reactorLoss,0);
 const drained=applyPermanentPowerLoss(first,{amount:capacity+1,capacity});
 assert.equal(drained.condition.damage.permanentPowerLoss,capacity);
 assert.equal(effectiveCondition(drained,2).powerOff,true);
 assert.throws(()=>applyPermanentPowerLoss(first,{amount:-1,capacity}),RangeError);
});

test('ionic damage follows actual penetrated tracks and leaves nacelles disabled',async()=>{
 const {setHullScopeResolver}=await import('../shared/hull-registry.mjs');
 const {applyVorchanStandardVolley}=await import('../shared/vorchan-damage.mjs');
 const id='custom-test:ionic-power-routing',h=structuredClone(hullProfile(base.id));
 h.id=id;
 h.scs.systems.push({id:'warp_a',kind:'warp-engine',section:'forward',verified:true,boxes:8,armour:0,powerRequired:0});
 h.warpDrive={verified:true,delay:3,engineIds:['warp_a']};
 setHullScopeResolver(()=>new Map([[id,h]]));
 try{
  const initial=newCondition(id).damage;
  const engine=applyVorchanStandardVolley({state:initial,damage:3,incoming:'forward',locationRoll:1,turn:1,ionicProfile:'capital-ionic-lascannon',linkedLocation:{section:'forward',token:'warp_a',systemId:'warp_a'}});
  assert.equal(engine.state.tracks.warp_a.marked,3);
  assert.equal(engine.state.warpDrive.engines.warp_a.disabled,true);
  assert.equal(initial.warpDrive.engines.warp_a.disabled,false);
  const structure=h.scs.systems.find(s=>s.kind==='structure'&&s.section==='forward');
  const hit=applyVorchanStandardVolley({state:engine.state,damage:structure.armour+6,incoming:'forward',locationRoll:1,turn:1,ionicProfile:'capital-ionic-lascannon',linkedLocation:{section:'forward',token:'forward_structure',systemId:structure.id}});
  assert.equal(hit.state.permanentPowerLoss,2);
  const trial={libraryId:id,condition:{...newCondition(id),damage:hit.state}};
  assert.equal(effectiveCondition(trial,2).reactorLoss,2);
  const noPenetration=applyVorchanStandardVolley({state:hit.state,damage:0,incoming:'forward',locationRoll:1,turn:2,ionicProfile:'capital-ionic-lascannon',linkedLocation:{section:'forward',token:'forward_structure',systemId:structure.id}});
  assert.equal(noPenetration.state.permanentPowerLoss,2);
 }finally{setHullScopeResolver(()=>null);}
});

test('ionic variants use their own divisors and reject unreviewed profiles',async()=>{
 const {applyIonicPowerAndNacelleHit}=await import('../shared/permanent-power-loss.mjs');
 const state={tracks:{structure:{marked:12}}},systems=[{id:'structure',kind:'structure'}],trace=[{systemId:'structure',marked:12}];
 for(const [profile,expected] of [['fighter-ionic-lascannon',2],['ionic-interceptor',2],['capital-ionic-lascannon',4]]){
  const next=applyIonicPowerAndNacelleHit(state,{profile,trace,systems,capacity:30,turn:1});
  assert.equal(next.permanentPowerLoss,expected);
 }
 assert.throws(()=>applyIonicPowerAndNacelleHit(state,{profile:'generic-ion',trace,systems,capacity:30,turn:1}),/Unreviewed/);
});

test('ship-fire replay carries the weapon profile into actual structure damage',async()=>{
 const {setHullScopeResolver}=await import('../shared/hull-registry.mjs');
 const {projectTrial}=await import('../shared/ship-condition.mjs');
 const {initialiseAdvancedState}=await import('../shared/advanced-ship-state.mjs');
 const {initialWeaponHistory}=await import('../shared/weapon-resolution.mjs');
 const {adjudicateVorchanShipTier}=await import('../shared/vorchan-tier-adjudicator.mjs');
 const id='custom-test:ionic-attacker',h=structuredClone(hullProfile(base.id));h.id=id;
 const mount=h.weaponMounts.find(m=>m.id==='twin_nose_port');
 h.weapons.find(w=>w.id===mount.weaponId).confederationIonicProfile='capital-ionic-lascannon';
 setHullScopeResolver(()=>new Map([[id,h]]));
 try{
  const make=(shipId,libraryId,q,facing)=>{
   const hull=hullProfile(libraryId),trial={libraryId,condition:newCondition(libraryId),advancedSystems:initialiseAdvancedState(hull),weaponReadiness:initialWeaponHistory(1,libraryId)};
   return {id:shipId,owner_id:shipId,q,r:0,facing,public_state:{libraryId},private_state:{trial:projectTrial(trial,1)}};
  };
  const source=make('source',id,0,1),target=make('target',base.id,2,4);
  const attack={id:'test-shot',shipId:'source',targetId:'target',mountId:'twin_nose_port',mode:'Standard',order:1,hit:true,blockers:[]};
  const r=adjudicateVorchanShipTier({ships:[source,target],attacks:[attack],rollJournal:[{attackId:attack.id,roll:1,locationRoll:10,damageDice:[9]}],turn:1});
  assert.equal(r.complete,true,JSON.stringify(r.pending));
  const actual=r.outcomes[0].trace.find(t=>t.systemId==='forward_structure').marked;
  assert.ok(actual>0);
  assert.equal(r.states.target.permanentPowerLoss,Math.max(1,Math.floor(actual/3)));
 }finally{setHullScopeResolver(()=>null);}
});

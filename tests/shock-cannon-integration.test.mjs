import test from 'node:test';
import assert from 'node:assert/strict';
import {WEAPON_CATALOG,shipWeapon} from '../shared/weapon-catalog.mjs';
import {weaponTypeForRecord} from '../shared/weapon-types.mjs';
import {rateReadiness} from '../shared/weapon-rate-of-fire.mjs';
import {hullProfile,setClientBattleHulls} from '../shared/hull-registry.mjs';
import {VORCHAN_LIBRARY_RECORD as LIB} from '../shared/vorchan-trial-library.mjs';
import {initialVorchanDamage,applyVorchanStandardVolley,rollVorchanDamage} from '../shared/vorchan-damage.mjs';
import {newCondition,effectiveCondition,finishCriticalUpkeep} from '../shared/ship-condition.mjs';
import {shockReactorCapacityForHull,prepareShipPower} from '../shared/advanced-ship-state.mjs';
import {newSentriFlight,resolveFighterVolleys} from '../shared/centauri-combat-data.mjs';
import {prepareFighterExchange,finishFighterExchange} from '../shared/fighter-combat.mjs';
import {adjudicateVorchanShipTier} from '../shared/vorchan-tier-adjudicator.mjs';
import {traceCalculation} from '../shared/roll-presentation.mjs';
test('Shock Cannon uses standard fire, ordinary interception against it, no defensive fire of its own, and two-turn arming',()=>{
 const w=WEAPON_CATALOG['shock-cannon'];assert.equal(w.intercept,null);assert.equal(weaponTypeForRecord(w).interceptable,true);assert.deepEqual(w.modes,['Standard']);
 const history={lastFiredTurn:2,lastActivatedTurn:1};assert.equal(rateReadiness({weapon:w,history,turn:3}).ready,false);assert.equal(rateReadiness({weapon:w,history,turn:4}).ready,true);
});
test('official Vorchan weapon hit and structure overkill uses actual SCS boxes, not Matter discard',()=>{
 const r=applyVorchanStandardVolley({state:initialVorchanDamage(LIB.id),damage:12,shock:true,incoming:'forward',locationRoll:6,primaryRoll:1,systemChoice:'twin_nose_port'});
 assert.equal(r.requiresChoice,false);assert.equal(r.state.tracks.twin_nose_port.marked,6);assert.equal(r.state.tracks.forward_structure.marked,0);assert.equal(r.state.shockPowerLoss,1);
 assert.ok(r.state.criticalCandidates.includes('twin_nose_port'));assert.ok(r.trace.some(t=>traceCalculation(t).some(x=>x.includes('Permanent Power Loss: 1'))));
});
test('structure drain persists through critical upkeep and zero-power shuts reactor down without destruction',()=>{
 const t={libraryId:LIB.id,condition:newCondition(LIB.id)},h=hullProfile(LIB.id),cap=shockReactorCapacityForHull(h);
 assert.ok(cap>0);
 const r=applyVorchanStandardVolley({state:t.condition.damage,damage:12,shock:true,incoming:'forward',locationRoll:12,primaryRoll:1});
 t.condition.damage=r.state;assert.equal(effectiveCondition(t,2).reactorLoss,3);
 const n=finishCriticalUpkeep(t,2);assert.equal(n.condition.damage.shockPowerLoss,3);assert.equal(n.verifiedReactorPowerLoss,3);
 n.condition.damage.shockPowerLoss=cap;const e=effectiveCondition(n,3);assert.equal(e.shockReactorDrained,true);assert.equal(e.powerOff,true);assert.equal(e.shipDestroyed,false);assert.equal(e.freeThrust,0);
 const power=prepareShipPower({hull:h,trial:n,turn:3,reactorLoss:e.reactorLoss,destroyedSystems:e.destroyedSystems});
 assert.equal(power.allocation.reactorShutdown,true);assert.equal(power.allocation.availablePower,0);assert.equal(n.condition.damage.shipDestroyed,false);
});
test('fighter takes full damage and survives until automatic dropout stage without a D10',()=>{
 const flight={...newSentriFlight(1),id:'flight',owner_id:'two',kind:'fighter-flight',status:'deployed'};
 const hit=resolveFighterVolleys(flight,{slot:1,direction:'forward',volleys:[5],shock:true,turn:2});
 assert.equal(hit.flight.fighters[0].damage,5);assert.equal(hit.flight.fighters[0].droppedOut,false);assert.equal(hit.flight.fighters[0].shockDropoutTurn,2);
 const exchange=prepareFighterExchange([hit.flight],[],()=>{throw Error('Unexpected attack')},()=>{throw Error('Unexpected roll')},2);
 const r=finishFighterExchange(exchange,()=>{throw Error('Forced dropout must not roll')});
 assert.equal(r.flights[0].fighters[0].droppedOut,true);assert.equal(r.flights[0].status,'dropped-out');assert.equal(r.checks[0].forced,true);
});
test('registered Shock Cannon flows through actual simultaneous ship tier with fixture hull, correct 1D10+4 and no physical structure damage',()=>{
 const shooterId='custom-test:shock-cannon-fixture',targetId=LIB.id,sourceHull={...structuredClone(hullProfile(LIB.id)),id:shooterId,weapons:[shipWeapon('shock-cannon',1)],weaponMounts:[{id:'shock_mount',weaponId:'shock-cannon',arc:{verified:true,coverageDegrees:360}}]};
 setClientBattleHulls([sourceHull]);
 try{
  const make=(id,libraryId,q,facing)=>({id,owner_id:id,q,r:1,facing,public_state:{libraryId},private_state:{trial:{libraryId,condition:newCondition(libraryId)}}});
  const source=make('a',shooterId,1,1),target=make('b',targetId,4,4);
  const profile=rollVorchanDamage({libraryId:shooterId,mountId:'shock_mount',mode:'Standard',dice:[8],range:3});assert.equal(profile.shock,true);assert.equal(profile.damage,12);
  const attack={id:'a:shock_mount:1',shipId:'a',targetId:'b',mountId:'shock_mount',gun:1,mode:'Standard',hit:true,order:1,blockers:[]};
  const r=adjudicateVorchanShipTier({ships:[source,target],attacks:[attack],rollJournal:[{attackId:attack.id,damageDice:[8],locationRoll:12,primaryRoll:1}],turn:2});
  assert.equal(r.complete,true);assert.equal(r.states.b.shockPowerLoss,3);assert.equal(r.states.b.tracks.forward_structure.marked,0);
 }finally{setClientBattleHulls([]);}
});

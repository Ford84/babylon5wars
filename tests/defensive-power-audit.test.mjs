import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {weaponRecord} from '../shared/weapon-catalog.mjs';
import {prepareShipPower,initialiseAdvancedState,finishAdvancedPowerTurn,advancedSystemConfig,passivePowerChoices,advancedDefenceCondition} from '../shared/advanced-ship-state.mjs';
import {resolveSustainedShot} from '../shared/sustained-fire.mjs';
import {laterTierShieldChoice,shieldForAttack,defensiveDamage,applyExposure,commitAdaptiveDecision} from '../shared/advanced-defences.mjs';
import {buildPulseDamage} from '../shared/advanced-fire-resolution.mjs';
import {applyBeamPart,beamPlan} from '../shared/beam-damage.mjs';
import {initialVorchanDamage} from '../shared/vorchan-damage.mjs';
import {VORCHAN_LIBRARY_RECORD as LIB} from '../shared/vorchan-trial-library.mjs';
const raw=JSON.parse(readFileSync(new URL('../ship-imports/white-star/ship.json',import.meta.url))),hull={...raw,weapons:raw.weapons.map(w=>weaponRecord(w.id))};
const initial=()=>({libraryId:hull.id,advancedSystems:initialiseAdvancedState(hull)});
const d=['jammer','pulsar_2','pulsar_3','pulsar_4','pulsar_5'];
function active(){
 let t=initial();
 for(let turn=1;turn<=3;turn++){
  const p=prepareShipPower({hull,trial:t,turn,deactivated:d,doubleArm:['laser_1']});t={...t,powerAllocation:p.allocation,advancedSystems:p.advancedSystems};
  if(turn===3)t.advancedSystems.sustained.laser_1=resolveSustainedShot(advancedSystemConfig(hull).sustained.laser_1,t.advancedSystems.sustained.laser_1,{targetId:'enemy',inArc:true,lineOfSight:true,movementQualified:true},true);
  t=finishAdvancedPowerTurn(t,turn);
 }return t;
}
test('forced reactor shutdown cancels implicit active sustained demand and all defence power',()=>{
 const t=active(),r=prepareShipPower({hull,trial:t,turn:4,reactorLoss:8});
 assert.equal(r.allocation.reactorShutdown,true);assert.equal(r.budget.sustainedPower,0);assert.equal(r.advancedSystems.sustained.laser_1.active,null);
 const def=advancedDefenceCondition(hull,{...t,powerAllocation:r.allocation,advancedSystems:r.advancedSystems},4);
 assert.ok(def.shields.every(x=>x.strength===0));assert.equal(def.jammers.jammer.powered,false);
 assert.throws(()=>prepareShipPower({hull,trial:t,turn:4,reactorLoss:8,doubleArm:['laser_1']}),/Insufficient reactor power/);
});
test('passive deficit ship makes legal power commitments, never recovers destroyed system power',()=>{
 for(const dead of [[],['jammer'],['jammer','laser_1','pulsar_2','pulsar_3','pulsar_4','pulsar_5','sensors']]){
  const t=initial(),choices=passivePowerChoices(hull,t,1,dead,0);
  assert.ok(!choices.deactivated.some(x=>dead.includes(x)));assert.ok(!choices.deactivated.includes('jump_aft_centre'));
  const p=prepareShipPower({hull,trial:t,turn:1,destroyedSystems:dead,...choices});assert.equal(p.allocation.reactorShutdown,dead.length>2);
 }
 const t=active(),choices=passivePowerChoices(hull,t,4);assert.ok(choices.deactivated.includes('laser_1'));assert.equal(prepareShipPower({hull,trial:t,turn:4,...choices}).advancedSystems.sustained.laser_1.active,null);
});
test('previous shield selection survives within its tier but is revalidated for fighter tier',()=>{
 const t=initial(),target={id:'ws',q:4,r:4,facing:1,private_state:{trial:{...t,condition:{damage:{tracks:{}}}}}},attacker={id:'f',kind:'fighter-flight',q:7,r:4,facing:4};
 const args={attacker,target,turn:1,hull,selectedId:'shield_port'};
 const snapshot=shieldForAttack(args);assert.equal(snapshot.strength,2);
 target.private_state.trial.condition.damage.tracks.shield_port={marked:6};
 assert.equal(laterTierShieldChoice(args),'shield_starboard');
 assert.equal(defensiveDamage({damage:10,shield:snapshot}).damage,8);
 target.private_state.trial.condition.damage.tracks.shield_starboard={marked:6};
 assert.equal(laterTierShieldChoice(args),null);
});
test('pulse shields and adaptive exposure do not create a point from a fully absorbed attack',()=>{
 const t=initial(),p=buildPulseDamage({weapon:weaponRecord('molecular-pulsar'),rateOfFireTurns:1,targetNumber:12,attackRoll:1,volleyRoll:3,shield:{id:'s',strength:2},damageLoss:9});
 assert.equal(p.damage,0);assert.equal(p.shieldAbsorbed,3);applyExposure(t,{attackId:'pulse',weaponCategory:'molecular',damageBeforeArmour:p.damage,turn:1});
 assert.throws(()=>commitAdaptiveDecision(t,2,{molecular:1}));
 const hit=buildPulseDamage({weapon:weaponRecord('molecular-pulsar'),rateOfFireTurns:1,targetNumber:12,attackRoll:1,volleyRoll:3,shield:{id:'s',strength:2}});
 assert.deepEqual(hit.pulseVolleys,[8,8,8]);applyExposure(t,{attackId:'pulse2',weaponCategory:'molecular',damageBeforeArmour:hit.damage,turn:1});commitAdaptiveDecision(t,2,{molecular:1});
 assert.equal(t.advancedSystems.adaptiveArmour.allocated.molecular,1);
});
test('plasma stream erosion affects permanent armour only and adaptive protection remains per sub-volley',()=>{
 const state=initialVorchanDamage(LIB.id),damage={damage:10,raking:5,plasma:true,plasmaStream:true,adaptiveArmour:1};
 const part=beamPlan(damage,LIB.id,'forward')[0],location={locationRoll:20,primaryRoll:1};
 const a=applyBeamPart({state,damage,part,location,incoming:'forward'});assert.equal(a.requiresChoice,false);assert.equal(a.trace[0].adaptiveArmour,1);assert.equal(a.trace[0].armourLost,1);
 const b=applyBeamPart({state:a.state,damage,part,location,incoming:'forward',armourPaid:a.trace.map(x=>x.systemId)});assert.equal(b.trace[0].adaptiveArmour,1);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {initialiseAdvancedState} from '../shared/advanced-ship-state.mjs';
import {defenceState,shieldForAttack,defensiveDamage,applyDefensiveCritical,applyExposure,commitAdaptiveDecision,adaptiveDecisionRequired,defenceRange,jammerBlocksLink} from '../shared/advanced-defences.mjs';
import {initialVorchanDamage,applyVorchanStandardVolley} from '../shared/vorchan-damage.mjs';
import {beamPlan} from '../shared/beam-damage.mjs';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
const raw=JSON.parse(readFileSync(new URL('../ship-imports/white-star/ship.json',import.meta.url)));
const cards=JSON.parse(readFileSync(new URL('../ship-imports/white-star/weapons.source.json',import.meta.url)));
const hull={...raw,weapons:raw.weapons.map(w=>({...w,...cards.find(c=>c.id===w.id)}))};
const unit=()=>({id:'ws',q:4,r:4,facing:1,private_state:{trial:{libraryId:hull.id,advancedSystems:initialiseAdvancedState(hull),condition:{damage:{tracks:{}}},powerAllocation:{turn:1,deactivated:[],reactorShutdown:false}}}});
const t=u=>u.private_state.trial;
test('actual v3 shield geometry protects port and starboard and respects roll',()=>{
 const target=unit(),port={id:'p',q:4,r:3},starboard={id:'s',q:4,r:5};
 const a=shieldForAttack({attacker:port,target,hull,turn:1}),b=shieldForAttack({attacker:starboard,target,hull,turn:1});assert.equal(a.id,'shield_port');assert.equal(b.id,'shield_starboard');assert.equal(a.strength,2);
 target.public_state={rolled:true};assert.equal(shieldForAttack({attacker:port,target,hull,turn:1}).id,'shield_starboard');
});
test('range-zero fighter passes under a shield; same-hex ship does not',()=>{
 const target=unit(),attacker={id:'a',q:4,r:4,kind:'fighter-flight',sameHexPrevious:{ws:{shooter:{q:4,r:3},target:{q:4,r:4}}}};
 assert.equal(shieldForAttack({attacker,target,hull,turn:1}),null);
 assert.equal(shieldForAttack({attacker:{...attacker,kind:'ship'},target,hull,turn:1}).strength,2);
});
test('shield deactivation and destruction use actual power and damage tracks',()=>{
 const target=unit(),attacker={id:'a',q:4,r:3};t(target).powerAllocation.deactivated=['shield_port'];
 assert.equal(shieldForAttack({attacker,target,hull,turn:1}),null);t(target).powerAllocation.deactivated=[];t(target).condition.damage.tracks.shield_port={marked:6};
 assert.equal(shieldForAttack({attacker,target,hull,turn:1}),null);
});
test('shield critical chart applies loss, no absorption, and both cumulatively',()=>{
 const a=t(unit()).advancedSystems;
 assert.deepEqual(applyDefensiveCritical(a,'shield_port','shield',15),[]);
 applyDefensiveCritical(a,'shield_port','shield',16);assert.equal(a.shields.shield_port.criticalLoss,1);
 applyDefensiveCritical(a,'shield_port','shield',20);assert.equal(a.shields.shield_port.absorptionDisabled,true);
 applyDefensiveCritical(a,'shield_port','shield',25);assert.equal(a.shields.shield_port.criticalLoss,2);
});
test('jammer burnout never reverts to a lesser critical',()=>{
 const a=t(unit()).advancedSystems;applyDefensiveCritical(a,'jammer','jammer',23);applyDefensiveCritical(a,'jammer','jammer',16);assert.equal(a.jammers.jammer.critical,'burnout');
});
test('shield snapshot stays unchanged when live system destroyed',()=>{
 const u=unit(),attacker={id:'a',q:4,r:3};const before=shieldForAttack({attacker,target:u,hull,turn:1});
 t(u).condition.damage.tracks.shield_port={marked:6};
 assert.equal(defensiveDamage({damage:30,shield:before}).damage,28);
 assert.equal(shieldForAttack({attacker,target:u,hull,turn:1}),null);
});
test('raking shield absorption before splitting whole beam',()=>{
 const d=defensiveDamage({damage:30,shield:{id:'shield_port',strength:2}});
 assert.deepEqual(beamPlan({...d,raking:10},hull.id,'forward').map(p=>p.damage),[10,10,8]);
});
test('public jammer full/partial/off changes range, never offensive bonus',()=>{
 const a={id:'a'},u={id:'b',public_state:{advancedDefence:{jammers:{j:{installed:true,powered:true,critical:'none'}}}}};
 const fire=()=>defenceRange({attacker:a,target:u,turn:1,baseRangePenalty:-7,offensiveEW:3});
 assert.equal(fire().rangePenalty,-14);assert.equal(fire().offensiveEW,3);assert.equal(jammerBlocksLink(a,u,1),true);
 u.public_state.advancedDefence.jammers.j.critical='partial';assert.equal(fire().rangePenalty,-11);
 u.public_state.advancedDefence.jammers.j.powered=false;assert.equal(fire().rangePenalty,-7);assert.equal(jammerBlocksLink(a,u,1),false);
});
test('EW allocation public additions independent of sensor budget and delayed until next turn',()=>{
 const a=t(unit());applyExposure(a,{attackId:'laser',weaponCategory:'laser',damageBeforeArmour:8,turn:1});
 applyExposure(a,{attackId:'laser',weaponCategory:'laser',damageBeforeArmour:8,turn:1});
 applyExposure(a,{attackId:'plasma',weaponCategory:'plasma',damageBeforeArmour:0,turn:1});
 assert.equal(adaptiveDecisionRequired(a,1),false);commitAdaptiveDecision(a,1);
 assert.equal(adaptiveDecisionRequired(a,2),true);assert.throws(()=>commitAdaptiveDecision(a,2,{plasma:1}));
 commitAdaptiveDecision(a,2,{laser:1});assert.equal(a.advancedSystems.adaptiveArmour.allocated.laser,1);assert.throws(()=>commitAdaptiveDecision(a,2,{}));
});
test('adaptive protection is independent from matter/plasma armour and raking paid once',()=>{
 const id=HULL_PROFILES[0].id,state=initialVorchanDamage(id);
 // Force a known primary structure hit using verified linked location.
 const args={state,damage:10,incoming:'forward',locationRoll:1,linkedLocation:{section:'primary',token:'primary_structure',systemId:'primary_structure'}};
 const matter=applyVorchanStandardVolley({...args,matter:true,adaptiveArmour:1});
 assert.equal(matter.trace[0].marked,9);assert.equal(matter.trace[0].armour,0);
 const plasma=applyVorchanStandardVolley({...args,plasma:true,adaptiveArmour:1});
 assert.equal(plasma.trace[0].damageIn-plasma.trace[0].armour-1,plasma.trace[0].marked);
 const paid=applyVorchanStandardVolley({...args,adaptiveArmour:1,armourPaid:['primary_structure']});
 assert.equal(paid.trace[0].marked,10);
});

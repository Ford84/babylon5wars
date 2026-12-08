import test from 'node:test';
import assert from 'node:assert/strict';
import {setClientBattleHulls,hullProfile} from '../shared/hull-registry.mjs';
import {VORCHAN_LIBRARY_RECORD as LIB} from '../shared/vorchan-trial-library.mjs';
import {newCondition,projectTrial} from '../shared/ship-condition.mjs';
import {createVorlonPower,beginVorlonPower,beforeVorlonMovement,capacitorCharge} from '../shared/vorlon-power.mjs';
import {modernMountCard} from '../shared/vorlon-modern-weapons.mjs';
import {prepareModernFire,settleModernDefence} from '../shared/vorlon-combat-bridge.mjs';
import {resolveVorchanShipFire,attackId,initialWeaponHistory} from '../shared/weapon-resolution.mjs';
import {shipDamageDice} from '../shared/ship-damage-dice.mjs';
import {rollVorchanDamage,vorchanDamageProfile} from '../shared/vorchan-damage.mjs';
import {adjudicateVorchanShipTier} from '../shared/vorchan-tier-adjudicator.mjs';
import {validateDefensiveAssignment,validateFireDeclaration} from '../shared/fire-orders.mjs';
import {interceptModifiers} from '../shared/weapon-interception.mjs';
// Synthetic isolated fixture, derived from a registered HCV. Not a Vorlon SCS,
// not a library record, and never made selectable.
const id='custom-test:vorlon-combat-fixture',base=hullProfile(LIB.id),arc={verified:true,start:0,end:360,coverageDegrees:360};
const mounts=[{id:'prong1',weaponId:'lightning-cannon',section:'forward',arc},{id:'prong2',weaponId:'lightning-cannon',section:'forward',arc},{id:'discharge',weaponId:'discharge-gun',section:'forward',arc}];
const hull={...structuredClone(base),id,powerModel:'capacitor',vorlonWeaponProfile:'battleDestroyer',extraPower:0,firstOneTechnology:true,advancedArmour:true,serviceLabel:'Ancient',serviceYear:null,selectable:false,automaticCombatReady:false,weaponMounts:mounts,scs:{...structuredClone(base.scs),systems:[...base.scs.systems.filter(s=>!['reactor','weapon'].includes(s.kind)),{id:'cap',section:'primary',kind:'capacitor',boxes:40,armour:4,verified:true,rechargeRate:12},...mounts.map(m=>({id:m.id,kind:'weapon',section:m.section,boxes:8,armour:4,verified:true,weaponCardId:m.weaponId,powerRequired:0}))]}};
hull.weapons=[modernMountCard(hull,mounts[0]),modernMountCard(hull,mounts[2])];
function make(h,id,owner,q,facing){
 let t={libraryId:h.id,condition:newCondition(h.id),weaponReadiness:initialWeaponHistory(1,h.id),powerAllocation:{turn:1,deactivated:[],reactorShutdown:false},ewAllocation:{turn:1,offensive:{},defensive:0}};
 if(h.powerModel==='capacitor')t.vorlonPower=beforeVorlonMovement(beginVorlonPower(createVorlonPower(h,{cap:20}),1),1);
 return {id,owner_id:owner,q,r:0,facing,speed:0,public_state:{libraryId:h.id},private_state:{trial:projectTrial(t,1)}};
}
function fixture(){setClientBattleHulls([hull]);const v=make(hull,'v','p1',0,1),b=make(base,'b','p2',4,4);v.private_state.trial.ewAllocation.offensive.b=4;b.private_state.trial.ewAllocation.offensive.v=2;return {v,b,ships:[v,b]};}
test.after(()=>setClientBattleHulls([]));
const prepare=(x,orders)=>prepareModernFire({ship:x.v,ships:x.ships,trial:x.v.private_state.trial,turn:1,orders,ewSnapshot:x.ships});
const medium={id:'m',kind:'lightning',mountIds:['prong1','prong2'],role:'offensive',targetId:'b',order:1,mode:'Raking'};
const boosted={id:'d',kind:'discharge',mountId:'discharge',role:'defensive',mode:'Raking',powerLevel:3};
test('server commits medium shot, general targeting and damage replay use same profile',()=>{
 const x=fixture(),p=prepare(x,[medium]);x.v.private_state.trial=p.trial;assert.equal(capacitorCharge(p.trial.vorlonPower),28);
 const shot=p.fire.shots[0],out=resolveVorchanShipFire({turn:1,ships:x.ships,declarations:[{playerId:'p1',fire:p.fire}],defences:[],rolls:[{attackId:attackId(shot),roll:1}],terrainVerified:true});
 assert.equal(out.complete,true,JSON.stringify(out.results[0]?.blockers));const a=out.results[0];assert.equal(a.hit,true);assert.equal(a.breakdown.rangeStepHexes,2);assert.equal(a.vorlon.power,4);
 assert.deepEqual(shipDamageDice(null,a,()=>5).damageDice,[5,5]);assert.equal(vorchanDamageProfile({committedShot:a,range:4}).raking,10);assert.equal(rollVorchanDamage({committedShot:a,dice:[5,5],range:4}).damage,26);
 const journal={attackId:a.id,damageDice:[5,5],subVolleys:[{locationRoll:16},{locationRoll:16},{locationRoll:16}]};
 const r=adjudicateVorchanShipTier({turn:1,ships:x.ships,attacks:[a],rollJournal:[journal],defenderChoices:{[a.id]:{incoming:'forward'}}});
 assert.equal(r.complete,true,JSON.stringify(r.pending));assert.equal(r.outcomes[0].damage,26);assert.ok(r.states.b.tracks.forward_structure.marked>0);
});
test('boosted defensive reserve uses -4 interception and spent charge',()=>{
 const x=fixture(),p=prepare(x,[boosted]);x.v.private_state.trial=p.trial;
 const reserve=p.fire.shots[0],attack={shipId:'b',mountId:'twin_nose_port',gun:1,role:'offensive',targetId:'v',mode:'Standard',order:1};
 const declarations=[{playerId:'p1',fire:p.fire},{playerId:'p2',fire:{shots:[attack]}}],assignment={shipId:'v',mountId:reserve.mountId,gun:reserve.gun,attackId:attackId(attack)};
 const defence=validateDefensiveAssignment({playerId:'p1',ships:x.ships,declarations,assignments:[assignment]});
 assert.equal(interceptModifiers({ships:x.ships,declarations,defences:[{playerId:'p1',defence}]})[attackId(attack)].total,-4);
 settleModernDefence({state:{ships:x.ships,turn:1},playerId:'p1',assignments:defence.assignments});
 assert.equal(capacitorCharge(x.v.private_state.trial.vorlonPower),26);
});
test('ordinary fire rejects forged dynamic profile',()=>{
 const x=fixture();assert.throws(()=>validateFireDeclaration({playerId:'p2',ships:x.ships,turn:1,fire:{shots:[{shipId:'b',mountId:'twin_nose_port',gun:1,role:'offensive',targetId:'v',mode:'Standard',order:1,vorlon:{profile:{}}}]}}),/server generated/);
});
test('unused reserve refunded and duplicate prong group refused',()=>{
 const x=fixture();assert.throws(()=>prepare(x,[medium,{...medium,id:'m2',order:2}]));const p=prepare(x,[boosted]);x.v.private_state.trial=p.trial;
 settleModernDefence({state:{ships:x.ships,turn:1},playerId:'p1',assignments:[]});assert.equal(capacitorCharge(x.v.private_state.trial.vorlonPower),32);
});
test('ordinary and ballistic assignments cannot reuse one reserved shot',()=>{
 const x=fixture(),p=prepare(x,[boosted]);x.v.private_state.trial=p.trial;
 const r=p.fire.shots[0],a={shipId:'v',mountId:r.mountId,gun:r.gun,attackId:'incoming'};
 assert.throws(()=>settleModernDefence({state:{ships:x.ships,turn:1},playerId:'p1',assignments:[a],ballisticAssignments:[a]}),/cannot intercept twice/);
 assert.equal(capacitorCharge(x.v.private_state.trial.vorlonPower),26);
});

test('Burst Beam against advanced armour has no secondary effects or prompt',async()=>{const {replayBurstBeamHit}=await import('../shared/burst-beam-resolution.mjs');const x=fixture();const before=x.v.private_state.trial.condition.damage;const r=replayBurstBeamHit({source:x.b,target:x.v,state:before,attack:{id:'immune'},turn:1});assert.equal(r.complete,true);assert.equal(r.result.immune,true);assert.equal(r.pending,null);assert.deepEqual(r.state,before);});

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {setClientBattleHulls} from '../shared/hull-registry.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
import {initialiseAdvancedState} from '../shared/advanced-ship-state.mjs';
import {createVorlonPower,beginVorlonPower,beforeVorlonMovement,reconcileCapacitors,capacitorCharge} from '../shared/vorlon-power.mjs';
import {modernProfiles} from '../shared/vorlon-modern-weapons.mjs';
import {prepareModernFire} from '../shared/vorlon-combat-bridge.mjs';
import {shieldSelectionForAttack,defensiveDamage} from '../shared/advanced-defences.mjs';
import {shieldHitModifier} from '../shared/shields.mjs';
import {resolveVorchanShipFire,attackId,initialWeaponHistory} from '../shared/weapon-resolution.mjs';
import {shipDamageDice} from '../shared/ship-damage-dice.mjs';
import {rollVorchanDamage,vorchanHitToken} from '../shared/vorchan-damage.mjs';

const source=JSON.parse(fs.readFileSync(new URL('../ship-imports/vorlon-light-cruiser-review/ship.json',import.meta.url)));
const id='custom-test:vorlon-light-cruiser';
const hull={...source,id};
function trialFor(profile,charge=24){
 const condition=newCondition(id);
 return {libraryId:id,condition,weaponReadiness:initialWeaponHistory(1,id),advancedSystems:initialiseAdvancedState(profile),powerAllocation:{turn:1,purchasedThrust:0,deactivated:[],reactorShutdown:false,capacitorShutdown:false},ewAllocation:{turn:1,offensive:{},defensive:0},vorlonPower:beforeVorlonMovement(beginVorlonPower(createVorlonPower(profile,{'power-capacitor':charge}),1),1)};
}
function unit({unitId,owner,profile,trial,q,r,facing}){
 return {id:unitId,owner_id:owner,q,r,facing,speed:0,public_state:{libraryId:profile.id},private_state:{trial}};
}
function battlePair(charge=24){
 setClientBattleHulls([hull]);
 const a=unit({unitId:'lc-a',owner:'p1',profile:hull,trial:trialFor(hull,charge),q:0,r:0,facing:0});
 const b=unit({unitId:'lc-b',owner:'p2',profile:hull,trial:trialFor(hull),q:0,r:-5,facing:3});
 return {a,b,ships:[a,b]};
}
test.after(()=>setClientBattleHulls([]));

test('capacitor turn recharge respects remaining physical capacity after box damage',()=>{
 setClientBattleHulls([hull]);
 const condition=newCondition(id);condition.damage.tracks['power-capacitor'].marked=5;
 const state=createVorlonPower(hull,{'power-capacitor':4});
 const reconciled=reconcileCapacitors(hull,state,condition);
 assert.equal(reconciled.capacitors['power-capacitor'].intact,19);
 const turn1=beforeVorlonMovement(beginVorlonPower(reconciled,1),1);
 assert.equal(capacitorCharge(turn1),14);
 const turn2=beforeVorlonMovement(beginVorlonPower(turn1,2),2);
 assert.equal(capacitorCharge(turn2),19);
});

test('actual Light Cruiser fire bridge resolves all four selector strengths and debits 1/4/12/24 power',()=>{
 const modes=[['Standard',1,1,1,8],['Raking',2,4,2,16],['Raking',3,12,4,32],['Raking',4,24,8,64]];
 for(const [mode,count,cost,diceCount,bonus] of modes){
  const x=battlePair(),mountIds=hull.weaponMounts.slice(0,count).map(m=>m.id);
  const prepared=prepareModernFire({ship:x.a,ships:x.ships,trial:x.a.private_state.trial,turn:1,orders:[{id:'strength-'+count,kind:'lightning',mountIds,role:'offensive',targetId:x.b.id,order:1,mode}],ewSnapshot:x.ships});
  x.a.private_state.trial=prepared.trial;
  const shot=prepared.fire.shots[0];assert.equal(shot.vorlon.power,cost);
  assert.equal(capacitorCharge(prepared.trial.vorlonPower),24-cost);
  assert.equal(shot.vorlon.profile.damageDice.count,diceCount);assert.equal(shot.vorlon.profile.damageDice.bonus,bonus);
  assert.equal(shot.vorlon.profile.interceptable,false);
  const resolved=resolveVorchanShipFire({turn:1,ships:x.ships,declarations:[{playerId:'p1',fire:prepared.fire}],defences:[],rolls:[{attackId:attackId(shot),roll:1}],terrainVerified:true});
  assert.equal(resolved.complete,true,JSON.stringify(resolved.results[0]?.blockers));
  const attack=resolved.results[0];assert.equal(attack.hit,true);
  const dice=shipDamageDice(null,attack,()=>5);assert.equal(dice.damageDice.length,diceCount);
  const damage=rollVorchanDamage({committedShot:attack,dice:dice.damageDice,range:5});
  assert.equal(damage.damage,5*diceCount+bonus);
 }
});

test('printed side chart routes port and starboard hits to the correct physical systems',()=>{
 setClientBattleHulls([hull]);
 for(const [incoming,shield,cannon,thrust,structure] of [
  ['port','em-shield-port',['lightning-1','lightning-2'],'port-thrusters','port-structure'],
  ['starboard','em-shield-starboard',['lightning-3','lightning-4'],'starboard-thrusters','starboard-structure']
 ]){
  assert.deepEqual(vorchanHitToken({incoming,locationRoll:1,libraryId:id}).candidates,[thrust]);
  assert.deepEqual(vorchanHitToken({incoming,locationRoll:6,libraryId:id}).candidates,[shield]);
  assert.deepEqual(vorchanHitToken({incoming,locationRoll:8,libraryId:id}).candidates,cannon);
  assert.deepEqual(vorchanHitToken({incoming,locationRoll:12,libraryId:id}).candidates,[structure]);
 }
 assert.deepEqual(vorchanHitToken({incoming:'forward',locationRoll:5,libraryId:id}).candidates,hull.weaponMounts.map(m=>m.id));
 assert.deepEqual(vorchanHitToken({incoming:'aft',locationRoll:9,libraryId:id}).candidates,['em-shield-aft-port','em-shield-aft-starboard']);
});

test('SCS shield arcs apply the printed -4 to-hit and four-point damage absorption',()=>{
 const x=battlePair();
 const attackers=[];
 for(let q=-4;q<=4;q++)for(let r=-4;r<=4;r++)if(q||r)attackers.push({id:`att-${q}-${r}`,q,r,facing:0,kind:'ship'});
 const target=x.b;
 const selections=attackers.map(attacker=>({attacker,selection:shieldSelectionForAttack({attacker,target,turn:1,range:5})})).filter(x=>x.selection.choices.length>0);
 const portCandidate=selections.find(x=>x.selection.choices.some(s=>s.id==='em-shield-port'));
 const starCandidate=selections.find(x=>x.selection.choices.some(s=>s.id==='em-shield-starboard'));
 assert.ok(portCandidate);assert.ok(starCandidate);
 const port=shieldSelectionForAttack({attacker:portCandidate.attacker,target,turn:1,range:5,selectedId:'em-shield-port'});
 const star=shieldSelectionForAttack({attacker:starCandidate.attacker,target,turn:1,range:5,selectedId:'em-shield-starboard'});
 assert.equal(star.shield.id,'em-shield-starboard');
 assert.equal(port.shield.strength,4);assert.equal(shieldHitModifier(port),-4);
 assert.deepEqual(defensiveDamage({damage:18,shield:port.shield,weaponCategory:'electromagnetic'}),{damage:14,shieldAbsorbed:4,adaptiveArmour:0});
 const damaged=structuredClone(target.private_state.trial);damaged.condition.damage.tracks['em-shield-port'].marked=6;
 target.private_state.trial=damaged;
 const gone=shieldSelectionForAttack({attacker:portCandidate.attacker,target,turn:1,range:5});
 assert.ok(!gone.choices.some(s=>s.id==='em-shield-port'));
});

import assert from 'node:assert/strict';
import {hullProfile,hullSystems,hullWeapon} from '../../shared/hull-registry.mjs';
import {validateShipRecord} from '../../shared/ship-validation.mjs';
import {systemDamageCapacity} from '../../shared/starbase-rules.mjs';
import {newCondition,effectiveCondition} from '../../shared/ship-condition.mjs';
import {initialWeaponHistory} from '../../shared/weapon-resolution.mjs';
import {ballisticProfile} from '../../shared/ballistic-battle.mjs';
import {weaponRecord} from '../../shared/weapon-catalog.mjs';
import {isSlicer} from '../../shared/shadow-stage6-weapons.mjs';
import {rateReadiness} from '../../shared/weapon-rate-of-fire.mjs';

export function assertHullAcceptance(record){
 const h=hullProfile(record.id);assert.ok(h,'Registered hull');
 const validation=validateShipRecord(record);assert.equal(validation.valid,true,JSON.stringify(validation));
 const systems=hullSystems(h.id);
 assert.equal(new Set(systems.map(s=>s.id)).size,systems.length,'Unique system IDs');
 const fresh=newCondition(h.id),second=newCondition(h.id);
 assert.deepEqual(fresh,second);
 const expected=systems.filter(s=>s.verified&&Number.isInteger(s.boxes)&&s.boxes>=0&&Number.isInteger(s.armour)&&s.armour>=0).map(s=>s.id).sort();
 assert.deepEqual(Object.keys(fresh.damage.tracks).sort(),expected);
 for(const id of expected)assert.equal(fresh.damage.tracks[id].marked,0);
 const track=systems.find(s=>s.boxes>0&&Object.hasOwn(fresh.damage.tracks,s.id));
 assert.ok(track,'At least one damage track');
 const capacity=systemDamageCapacity(h,track);
 if(capacity>track.boxes){fresh.damage.tracks[track.id].marked=track.boxes;assert.ok(!effectiveCondition({libraryId:h.id,condition:fresh},1).destroyedSystems.includes(track.id),'Physical megabox count is not damage capacity');}
 fresh.damage.tracks[track.id].marked=capacity;
 assert.equal(second.damage.tracks[track.id].marked,0,'Independent damage state');
 const condition=effectiveCondition({libraryId:h.id,condition:fresh},1);
 assert.ok(condition.destroyedSystems.includes(track.id),'Damage is reflected in effective condition');
 const history=initialWeaponHistory(1,h.id);
 assert.equal(new Set(h.weaponMounts.map(m=>m.id)).size,h.weaponMounts.length);
 for(const m of h.weaponMounts){
  assert.equal(hullWeapon(h.id,m.id)?.id,m.weaponId,'Weapon mount resolves to hull weapon');
  // Scenario-only Planet-Cracker uses its dedicated firing history, not ordinary barrels.
  if(m.weaponId==='planet-cracker-beam'){assert.equal(h.scenarioOnly,true);assert.equal(Object.hasOwn(history,m.id),false);continue;}
  if(ballisticProfile(m.weaponId)){assert.equal(Object.hasOwn(history,m.id),false);continue;}
  const count=Math.max(...weaponRecord(m.weaponId).firingOptions.map(o=>o.shots));
  assert.equal(Object.keys(history[m.id]).length,count);
  for(const barrel of Object.values(history[m.id])){
   // Slicers enter turn one with a complete three-turn charge; ordinary guns retain the uncharged initial history.
   if(isSlicer(m.weaponId)){
    assert.deepEqual(barrel,{lastFiredTurn:-2,lastActivatedTurn:-1});
    const weapon=weaponRecord(m.weaponId);for(const rateOfFireTurns of [1,2,3])assert.equal(rateReadiness({weapon,history:barrel,turn:1,order:{rateOfFireTurns,mode:'Raking'}}).ready,true,m.id);
   }else if(m.weaponId==='medium-blast-cannon'){
    assert.deepEqual(barrel,{lastFiredTurn:0,lastActivatedTurn:1,ammo:{basic:20,penetrating:0,cluster:0}});
   }else assert.deepEqual(barrel,{lastFiredTurn:0,lastActivatedTurn:1});
  }
 }
}

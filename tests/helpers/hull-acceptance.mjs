import assert from 'node:assert/strict';
import {hullProfile,hullSystems,hullWeapon} from '../../shared/hull-registry.mjs';
import {validateShipRecord} from '../../shared/ship-validation.mjs';
import {newCondition,effectiveCondition} from '../../shared/ship-condition.mjs';
import {initialWeaponHistory} from '../../shared/weapon-resolution.mjs';
import {ballisticProfile} from '../../shared/ballistic-battle.mjs';
import {weaponRecord} from '../../shared/weapon-catalog.mjs';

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
 const tracks=systems.filter(s=>s.boxes>0&&Object.hasOwn(fresh.damage.tracks,s.id));
 assert.ok(tracks.length,'At least one damage track');
 // Exercise both boundaries independently for EVERY verified system.
 // This is runtime consistency, not a substitute for printed box counts.
 for(const track of tracks){
  const damaged=newCondition(h.id);
  damaged.damage.tracks[track.id].marked=track.boxes-1;
  assert.ok(!effectiveCondition({libraryId:h.id,condition:damaged},1).destroyedSystems.includes(track.id),track.id+' destroyed one box too early');
  damaged.damage.tracks[track.id].marked=track.boxes;
  const condition=effectiveCondition({libraryId:h.id,condition:damaged},1);
  assert.ok(condition.destroyedSystems.includes(track.id),track.id+' survived full damage');
  assert.equal(second.damage.tracks[track.id].marked,0,'Independent damage state: '+track.id);
  if(track.id==='engine')assert.equal(condition.freeThrust,0,'Destroyed engine supplies no thrust');
  if(track.id==='sensors')assert.equal(condition.sensorStrength,0,'Destroyed sensors supply no EW');
  if(track.id==='reactor')assert.equal(condition.powerOff,true,'Destroyed reactor provides no power');
  if(track.kind==='thruster')assert.equal(condition.thrusterRatings[track.id],0,'Destroyed thruster supplies no thrust');
 }
 const history=initialWeaponHistory(1,h.id);
 assert.equal(new Set(h.weaponMounts.map(m=>m.id)).size,h.weaponMounts.length);
 for(const m of h.weaponMounts){
  assert.equal(hullWeapon(h.id,m.id)?.id,m.weaponId,'Weapon mount resolves to hull weapon');
  if(ballisticProfile(m.weaponId)){assert.equal(Object.hasOwn(history,m.id),false);continue;}
  const count=Math.max(...weaponRecord(m.weaponId).firingOptions.map(o=>o.shots));
  assert.equal(Object.keys(history[m.id]).length,count);
  for(const barrel of Object.values(history[m.id]))assert.deepEqual(barrel,{lastFiredTurn:0,lastActivatedTurn:1});
 }
}

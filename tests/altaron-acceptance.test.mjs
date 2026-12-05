import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {hullProfile,HULL_PROFILES} from '../shared/hull-registry.mjs';
import {validateShipSchema} from '../scripts/ship-import-schema.mjs';
import {shipCapabilityReport} from '../scripts/ship-capability-report.mjs';
import {bundleDifferences} from '../scripts/audit-ship-bundles.mjs';
import {assertHullAcceptance} from './helpers/hull-acceptance.mjs';
import {initialWeaponHistory} from '../shared/weapon-resolution.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
import {weaponReadiness} from '../shared/weapon-readiness.mjs';
import {weaponRangePenalty} from '../shared/weapon-targeting.mjs';
import {rollVorchanDamage} from '../shared/vorchan-damage.mjs';
import {fighterPurchase,fleetDeploymentLimits} from '../shared/fleet-setup.mjs';
import {SENTRI_FLIGHT_DATA as SENTRI,RAZIK_FLIGHT_DATA as RAZIK} from '../shared/fighter-catalog.mjs';
const id='centauri-altaron-v2-2e-v4',h=hullProfile(id);
const raw=JSON.parse(readFileSync(new URL('../ship-imports/altaron/ship.json',import.meta.url),'utf8'));
test('Altaron source contract and complete capability preflight',()=>{
 assert.equal(raw.schemaVersion,2);
 assert.equal(raw.source.sha256,'5c709cfd693d2166f0638ff4adc5f6d1172339ecb7a48636809cd9ab585dd7cb');
 assert.equal(h.combatPoints,540);assert.equal(h.serviceYear,2150);assert.equal(h.initiativeBonus,6);
 assert.equal(h.damageDiagram.totalBoxes,359);
 assert.deepEqual(h.defence,{forward:14,aft:14,port:15,starboard:15});
 assert.equal(h.weaponMounts.filter(m=>m.weaponId==='assault-laser').length,3);
 assert.equal(h.weaponMounts.filter(m=>m.weaponId==='twin-array').length,5);
 assert.equal(validateShipSchema(raw).valid,true);
 assert.equal(validateShipSchema({...raw,specialNotes:[42]}).valid,false);
 assert.deepEqual(bundleDifferences(raw,h),[]);
 assert.deepEqual(shipCapabilityReport(raw,{existing:HULL_PROFILES}).activation.blockers,[]);
 assertHullAcceptance(h);
});
test('Altaron Assault Laser: printed 4 power, raking-only, 3D10+4, range step and two-turn rate',()=>{
 const w=h.weapons.find(w=>w.id==='assault-laser');assert.equal(w.powerRequired,4);assert.deepEqual(w.modes,['Raking']);
 assert.equal(w.armingTurns,2);assert.deepEqual(w.fireControl,[3,3,-4]);assert.equal(w.intercept,null);
 assert.deepEqual([0,1,3,4,6,7].map(range=>weaponRangePenalty({range,penaltyPerStep:w.rangePenaltyPerHex,hexesPerStep:w.rangeHexesPerStep})),[-0,-1,-1,-2,-2,-3]);
 for(const mountId of ['assault_1','assault_2','assault_3']){
  const result=rollVorchanDamage({libraryId:id,mountId,mode:'Raking',range:6,dice:[10,10,10]});
  assert.equal(result.damage,34);assert.equal(result.raking,10);
  assert.throws(()=>rollVorchanDamage({libraryId:id,mountId,mode:'Piercing',range:6,dice:[10,10,10]}));
  const trial={libraryId:id,condition:newCondition(id),weaponReadiness:initialWeaponHistory(1,id)};
  trial.weaponReadiness[mountId][1]={lastFiredTurn:1,lastActivatedTurn:-1};
  assert.equal(weaponReadiness({trial,mountId,turn:2,mode:'Raking'}).ready,false);
  assert.equal(weaponReadiness({trial,mountId,turn:3,mode:'Raking'}).ready,true);
  trial.weaponReadiness[mountId][1].lastActivatedTurn=3;
  assert.equal(weaponReadiness({trial,mountId,turn:3,mode:'Raking'}).ready,false);
  assert.equal(weaponReadiness({trial,mountId,turn:4,mode:'Raking'}).ready,true);
 }
});
test('Altaron medium fighter complement and common-family Uncommon deployment',()=>{
 assert.equal(h.hangar.fighters,6);assert.equal(h.shuttles,1);assert.equal(fighterPurchase(h,{[SENTRI.id]:1}).count,6);
 assert.throws(()=>fighterPurchase(h,{[RAZIK.id]:1}));
 assert.throws(()=>fighterPurchase(h,{[SENTRI.id]:2}));
 const parent=h.variantOf,other='centauri-altarian-magnus-v2-2e-sf';
 const check=ids=>fleetDeploymentLimits(ids.map(catalogId=>({catalogId,ownerId:'p1'})),[{user_id:'p1'}],hullProfile);
 assert.equal(check([id]),true);assert.equal(check([id,parent,parent]),true);
 assert.throws(()=>check([id,id,parent]),/Uncommon/);
 assert.equal(check([id,id,parent,parent]),true);
 assert.throws(()=>check([id,other,parent]),/Uncommon/);
});

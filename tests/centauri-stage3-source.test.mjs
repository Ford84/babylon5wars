import test from 'node:test';
import assert from 'node:assert/strict';
import {CENTAURI_STAGE3_CANDIDATES as candidates,STRELA_ID as S,EQUATA_ID as E,stage3Candidate} from '../shared/centauri-stage3-source.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {weaponRecord} from '../shared/weapon-catalog.mjs';
import {fleetDeploymentLimits} from '../shared/fleet-setup.mjs';
import {validateVariantCounts} from '../shared/variant-deployment.mjs';
import {jumpDeactivationStatus,jumpRechargeAfterShutdown} from '../shared/jump-power.mjs';
import {crewJumpDelay} from '../shared/crew-rules.mjs';
test('five historical source candidates preserve cumulative refits, dates, ratings and no registration',()=>{
 assert.deepEqual(candidates.map(h=>[h.servicePeriod.start,h.combatPoints,h.sensorStrength,h.shipBoxes,h.weaponMounts.length]),[[1970,425,6,329,7],[2003,440,6,325,9],[2008,470,7,320,9],[2003,430,7,311,7],[2008,445,7,312,7]]);
 assert.equal(candidates.reduce((n,h)=>n+h.weaponMounts.length,0),39);
 assert.deepEqual(candidates[2].weaponMounts.slice(5),candidates[1].weaponMounts.slice(5));
 assert.deepEqual(candidates[4].weaponMounts.slice(1),candidates[3].weaponMounts.slice(1));
 assert.deepEqual(candidates.map(h=>h.elint),[false,false,false,true,true]);
 for(const h of candidates){
  assert.equal(h.source.sha256.length,64);assert.equal(h.selectable,false);assert.equal(h.automaticCombatReady,false);assert.equal(h.registrationAllowed,false);
  assert.ok(!getBuiltinShip(h.id));assert.equal(h.jumpDelay,25);assert.equal(h.hangar.fighters,6);assert.equal(h.hangar.shuttles,1);
  for(const m of h.weaponMounts){assert.ok(m.arc.coverageDegrees>0);assert.equal(m.arc.verified,false);assert.ok(weaponRecord(m.weaponId));}
 }
});
test('all printed weapon cards match existing executable weapon definitions',()=>{
 for(const [id,damage,power,range,step,fc,arming,intercept] of [
  ['tactical-laser','2d10+8',4,-1,2,[2,1,-5],2,null],
  ['assault-laser','3d10+4',4,-1,3,[3,3,-4],2,null],
  ['particle-projector','1d10+4',1,-1,1,[2,2,1],2,-2],
  ['light-particle-beam','1d10+4',1,-2,1,[3,3,3],1,-2]
 ]){const w=weaponRecord(id);assert.deepEqual([w.damage,w.powerRequired,w.rangePenaltyPerHex,w.rangeHexesPerStep,w.fireControl,w.armingTurns,w.intercept],[damage,power,range,step,fc,arming,intercept]);}
});
test('shared deployment cap counts Strela refits together, Equata stricter subset and rare class',()=>{
 const members=[{user_id:'p1'}],other='centauri-vorchan-v3-2e-sf';
 const lookup=id=>stage3Candidate(id)??getBuiltinShip(id);
 const check=ids=>fleetDeploymentLimits(ids.map(catalogId=>({ownerId:'p1',catalogId})),members,lookup);
 assert.equal(check([S,other,other]),true);
 assert.throws(()=>check([S,S+'-2003',other]),/Limited Deployment/);
 assert.equal(check([S,S+'-2003',other,other]),true);
 assert.equal(check([E,other,other]),true);
 assert.throws(()=>check([E,S+'-2008',other]),/Limited Deployment/);
 assert.equal(check([E,S+'-2008',other,other]),true);
 const pair=[{record:stage3Candidate(E),count:1},{record:stage3Candidate(E+'-2008'),count:1}];
 assert.throws(()=>validateVariantCounts([...pair,{record:stage3Candidate(S),count:7}]),/Rare variant/);
 assert.equal(validateVariantCounts([...pair,{record:stage3Candidate(S+'-2008'),count:8}]),true);
 // Both nested restrictions are additional to the family rarity. Within the
 // current 17-ship fleet limit the Rare restriction precludes two Equatas.
 assert.throws(()=>check([E,E+'-2008',...Array(15).fill(other)]),/Rare variant/);
});
test('existing jump power rules handle the printed fifteen-box engine and twenty-five-turn delay',()=>{
 for(const h of candidates){
  const fixture={...h,scs:{systems:[{id:'jump_aft_centre',kind:'jump-engine',boxes:15}]}};
  const trial=marked=>({condition:{damage:{tracks:{jump_aft_centre:{marked}}}}});
  assert.equal(jumpDeactivationStatus(fixture,trial(7)).allowed,false);
  assert.equal(jumpDeactivationStatus(fixture,trial(8)).allowed,true);
  assert.equal(jumpDeactivationStatus(fixture,trial(15)).allowed,false);
  assert.equal(crewJumpDelay(h.jumpDelay,'standard'),25);
  assert.equal(jumpRechargeAfterShutdown(fixture,1),251);
 }
});

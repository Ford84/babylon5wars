import test from 'node:test';
import assert from 'node:assert/strict';
import {CENTAURI_STAGE5_CANDIDATES as candidates,CESTUS_ID,DUX_ID,LIULI_ID,stage5Candidate,stage5LiuliChartEvidence,stage5LiuliPlasmaMounts} from '../shared/centauri-stage5-source.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {weaponRecord} from '../shared/weapon-catalog.mjs';
import {fleetDeploymentLimits} from '../shared/fleet-setup.mjs';
import {initialiseCargoHolds} from '../shared/cargo-rules.mjs';
import {jumpDeactivationStatus,jumpRechargeAfterShutdown} from '../shared/jump-power.mjs';
import {hitLocation,validateHitChart} from '../shared/centauri-combat-data.mjs';
test('six source-specific configurations, exact dates, points, mounts and no automatic Raider faction or historical obsolescence',()=>{
 assert.deepEqual(candidates.map(h=>[h.serviceYear,h.combatPoints,h.shipBoxes,h.shuttleBoxes,h.weaponMounts.length]),[[1870,280,258,9,5],[2002,300,247,9,5],[1910,480,428,18,8],[2002,460,406,18,8],[1935,370,278,18,7],[1965,400,264,18,5]]);
 assert.equal(candidates.reduce((n,h)=>n+h.shipBoxes+h.shuttleBoxes,0),1971);
 for(const h of candidates){assert.equal(h.selectable,false);assert.equal(h.registrationAllowed,false);if([CESTUS_ID,DUX_ID].includes(h.id))assert.ok(getBuiltinShip(h.id)?.selectable);else assert.ok(!getBuiltinShip(h.id));assert.equal(h.source.sha256.length,64);assert.equal(h.faction,h.conversionOf?null:'Centauri Republic');assert.equal(h.servicePeriod,undefined);
  assert.equal(new Set(h.weaponMounts.map(m=>m.mountNumber)).size,h.weaponMounts.length);
  for(const chart of Object.values(h.hitCharts))assert.ok(validateHitChart(chart));
  for(const m of h.weaponMounts){assert.ok(weaponRecord(m.weaponId));assert.ok(m.arc.coverageDegrees>0);assert.equal(m.arc.verified,false);}
 }
});
test('light particle cannon card matches all three printed weapon data boxes, including corrected five power',()=>{
 const w=weaponRecord('light-particle-cannon');
 assert.deepEqual([w.powerRequired,w.damage,w.modes,w.rangePenaltyPerHex,w.fireControl,w.intercept,w.armingTurns],[5,'2d10+8',['Raking'],-1,[4,2,0],-2,2]);
});
test('Cestus conversion transfers exactly four boxes from cargo to reactor and shared cargo capacity uses new track',()=>{
 const base=stage5Candidate(CESTUS_ID),refit=stage5Candidate(CESTUS_ID+'-raider');
 assert.equal(base.cargoBoxes-refit.cargoBoxes,4);assert.equal(refit.reactorBoxes-base.reactorBoxes,4);
 for(const h of [base,refit]){
  const fixture={...h,scs:{systems:[{id:'cargo',kind:'cargo',verified:true,boxes:h.cargoBoxes,transferRate:h.cargoTransferRate}]}};
  const damage={tracks:{cargo:{marked:0}}};
  assert.equal(initialiseCargoHolds(fixture,damage,{cargo:h.cargoBoxes}).cargo.units,h.cargoBoxes);
  assert.throws(()=>initialiseCargoHolds(fixture,damage,{cargo:h.cargoBoxes+1}),/Invalid printed cargo/);
 }
});
test('Dux printed 10 percent restriction and 20-turn drive use existing shared validators',()=>{
 const h=stage5Candidate(DUX_ID),other='centauri-vorchan-v3-2e-sf',members=[{user_id:'p1'}],lookup=id=>stage5Candidate(id)??getBuiltinShip(id);
 const check=ids=>fleetDeploymentLimits(ids.map(catalogId=>({ownerId:'p1',catalogId})),members,lookup);
 assert.equal(check([DUX_ID,...Array(9).fill(other)]),true);
 assert.throws(()=>check([DUX_ID,DUX_ID,...Array(8).fill(other)]),/Limited Deployment/);
 assert.equal(check([DUX_ID,DUX_ID,...Array(9).fill(other)]),true);
 assert.equal(stage5Candidate(DUX_ID+'-raider').limitedDeploymentPercent,undefined);
 for(const id of [DUX_ID,DUX_ID+'-raider']){
  const fixture={...stage5Candidate(id),scs:{systems:[{id:'jump_aft_centre',kind:'jump-engine',boxes:20}]}};
  const t=marked=>({condition:{damage:{tracks:{jump_aft_centre:{marked}}}}});
  assert.equal(jumpDeactivationStatus(fixture,t(10)).allowed,false);assert.equal(jumpDeactivationStatus(fixture,t(11)).allowed,true);assert.equal(jumpRechargeAfterShutdown(fixture,1),201);
 }
});
test('Liuli uses printed side and primary charts and distinct converted side mount IDs; no fabricated forward or aft table',()=>{
 for(const id of [LIULI_ID,LIULI_ID+'-raider']){
  assert.equal(stage5LiuliChartEvidence(id,'forward'),null);assert.equal(stage5LiuliChartEvidence(id,'aft'),null);
  for(const side of ['port','starboard']){
   const chart=stage5LiuliChartEvidence(id,side);assert.equal(hitLocation(chart,6),'plasma_weapon');assert.equal(hitLocation(chart,10),'forward_particle_weapon');assert.equal(hitLocation(chart,19),'primary');
  }
  const chart=stage5LiuliChartEvidence(id,'primary');assert.equal(hitLocation(chart,8),'forward_aft_thrust');assert.equal(hitLocation(chart,12),'forward_particle_weapon');
 }
 assert.deepEqual(stage5LiuliPlasmaMounts(LIULI_ID,'port'),['weapon_4','weapon_5']);assert.deepEqual(stage5LiuliPlasmaMounts(LIULI_ID,'starboard'),['weapon_6','weapon_7']);
 assert.deepEqual(stage5LiuliPlasmaMounts(LIULI_ID+'-raider','port'),['weapon_4']);assert.deepEqual(stage5LiuliPlasmaMounts(LIULI_ID+'-raider','starboard'),['weapon_5']);
});

import {readFileSync} from 'node:fs';
const phase9f=JSON.parse(readFileSync(new URL('../docs/centauri-phase9f-source.json',import.meta.url),'utf8'));
test('source manifest and recovered Stage 5 profiles agree on all unique cells and all 38 measured arc associations',()=>{
 let total=0, mounts=0;
 for(const s of phase9f.ships){
  const pair=candidates.filter(h=>h.source.sha256===s.sha256);assert.equal(pair.length,2);
  assert.equal(s.groupCounts.reduce((a,b)=>a+b,0),s.expected.all);total+=s.expected.all;
  const owned=[...s.shuttleGroups,...s.systems.flatMap(x=>x[4]),...s.variant.replacements.flatMap(x=>x[3])];
  assert.equal(owned.length,s.groupCounts.length);assert.equal(new Set(owned).size,owned.length);
  const count=ids=>ids.reduce((a,b)=>a+s.groupCounts[b-1],0);
  const all=s.systems.reduce((a,b)=>a+count(b[4]),0), changes=s.variant.cellChanges??[];
  const retired=s.variant.replacements.flatMap(x=>x[0]);
  const base=all-changes.filter(x=>!x.baseActive).reduce((a,b)=>a+b.count,0);
  const alt=all-s.systems.filter(x=>retired.some(n=>x[0]==='w_'+String(n).padStart(2,'0'))).reduce((a,b)=>a+count(b[4]),0)+s.variant.replacements.reduce((a,b)=>a+count(b[3]),0)-changes.filter(x=>!x.variantActive).reduce((a,b)=>a+b.count,0);
  assert.deepEqual([base,alt,count(s.shuttleGroups)],[s.expected.baseHull,s.expected.variantHull,s.expected.shuttles]);
  assert.deepEqual(pair.map(h=>h.shipBoxes),[base,alt]);
  for(const [i,config] of ['privateer','raider'].entries()){
   assert.deepEqual(pair[i].weaponMounts.map(m=>[m.arc.sourcePathSequence,m.arc.start,m.arc.end]),s.mountArcEvidence[config]);mounts+=pair[i].weaponMounts.length;
  }
 }
 assert.equal(total,1075);assert.equal(mounts,38);
 assert.equal(weaponRecord('tactical-laser').powerRequired,4);assert.equal(phase9f.weaponCards['tactical-laser'].power,4);
});

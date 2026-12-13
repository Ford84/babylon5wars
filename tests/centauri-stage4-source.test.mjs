import test from 'node:test';
import assert from 'node:assert/strict';
import {CENTAURI_STAGE4_CANDIDATES as candidates,STAGE4_ARCHIVE_SHA256} from '../shared/centauri-stage4-source.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {weaponRecord} from '../shared/weapon-catalog.mjs';
import {SHIP_TRAITS,shipTraitIssues} from '../shared/ship-traits.mjs';
import {vulnerabilityCriticalModifier} from '../shared/critical-modifiers.mjs';
import {initialiseAblatedArmour} from '../shared/ablated-armour.mjs';
test('three distinct upgraded variants remain disabled and preserve original and resolved source data',()=>{
 assert.equal(STAGE4_ARCHIVE_SHA256.length,64);
 assert.deepEqual(candidates.map(h=>[h.serviceYear,h.combatPoints,h.shipBoxes,h.shuttleBoxes,Object.values(h.weaponCounts).reduce((a,b)=>a+b,0)]),[[2209,1000,644,40,17],[2206,775,475,20,11],[2202,640,465,20,8]]);
 for(const h of candidates){
  assert.ok(getBuiltinShip(h.variantOf));const live=getBuiltinShip(h.id);if(live){assert.equal(live.selectable,true);assert.deepEqual(live.traits,h.traitsPrinted);}
  assert.equal(h.selectable,false);assert.equal(h.automaticCombatReady,false);assert.equal(h.registrationAllowed,false);
  assert.equal(h.source.sha256.length,64);assert.ok(h.blockers.length);
  for(const id of Object.keys(h.weaponCounts))assert.ok(weaponRecord(id));
 }
 assert.equal(candidates[0].limitedDeploymentFamily,candidates[0].variantOf);
 assert.equal(candidates[1].turnCostPrinted[2],2);
 assert.equal(candidates[2].primaryHitChartPrinted.filter(([lo,hi])=>lo<=10&&hi>=10).length,2);
 assert.equal(candidates[2].hangarRateCandidate,1);
 assert.deepEqual(candidates[1].turnCostResolved,Array.from({length:12},(_,i)=>i+1));
 assert.deepEqual(candidates[1].turnCostResolved,getBuiltinShip(candidates[1].variantOf).turnCost);
 assert.deepEqual(candidates[2].primaryHitChartResolved,getBuiltinShip(candidates[2].variantOf).hitCharts.primary);
 for(let roll=1;roll<=20;roll++)assert.equal(candidates[2].primaryHitChartResolved.filter(([lo,hi])=>lo<=roll&&hi>=roll).length,1);
 assert.equal(candidates[2].sourceResolution.hangar.resolved,getBuiltinShip(candidates[2].variantOf).hangar.bays[0].launchRate);
 assert.deepEqual(candidates[2].sourceResolution.hangar.sourceOrigin,[379.998,559]);
 assert.match(candidates[2].sourceResolution.hangar.basis,/Original Showdowns-5/);
});
test('all printed traits are admitted without automatically enabling staged sources',()=>{
 assert.deepEqual(candidates.map(h=>h.traitsPrinted.filter(t=>SHIP_TRAITS.includes(t))),candidates.map(h=>h.traitsPrinted));
 for(const h of candidates){
  const traits=h.traitsPrinted.filter(t=>SHIP_TRAITS.includes(t));
  assert.deepEqual(shipTraitIssues({...h,traits}),[]);
  assert.equal(vulnerabilityCriticalModifier({...h,traits}),1);
  assert.deepEqual(shipTraitIssues({...h,traits:h.traitsPrinted}),[]);
  const fixture={...h,traits,scs:{systems:[{id:'structure',kind:'structure',armour:5,verified:true},{id:'command',kind:'command',armour:6,verified:true}]}},damage={tracks:{structure:{marked:0},command:{marked:0}}};
  let count=0;const result=initialiseAblatedArmour(fixture,damage,()=>{count++;return 1;});
  assert.equal(count,h===candidates[0]?2:0);
  if(count)assert.deepEqual(result.damage.armourLoss,{structure:1,command:1});
 }
});

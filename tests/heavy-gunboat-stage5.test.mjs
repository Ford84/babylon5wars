import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {prepareShipData} from '../scripts/import-ship.mjs';
import {shipCapabilityReport} from '../scripts/ship-capability-report.mjs';
import {shipRaceId,shipsForRace,SHIP_RACES} from '../shared/ship-races.mjs';
import {fleetDeploymentLimits} from '../shared/fleet-setup.mjs';
import {interceptorWebModifier} from '../shared/interceptor-rules.mjs';
const read=name=>JSON.parse(readFileSync(new URL('../docs/reviews/heavy-gunboat/'+name,import.meta.url)));
const base=read('stage-5-candidate.json'),early=read('stage-5-prototype-candidate.json');
test('source periods, prototype cost and disabled status are explicit',()=>{
 assert.deepEqual(base.servicePeriod,{start:2235,end:null});
 assert.deepEqual(early.servicePeriod,{start:2213,end:2234});
 assert.equal(base.serviceYear,2213);assert.equal(base.combatPoints,475);assert.equal(early.combatPoints,465);
 assert.equal(early.limitedDeploymentFamily,base.id);
 for(const h of [base,early]){
  assert.equal(h.selectable,false);assert.equal(h.automaticCombatReady,false);
  assert.equal(prepareShipData(h,[]).verification.readyForCombat,false);
  assert.deepEqual(shipCapabilityReport(h,{existing:h===early?[base]:[]}).activation.blockers,[]);
 }
 assert.equal(early.weaponMounts.filter(m=>m.weaponId==='interceptor-prototype').length,2);
 assert.equal(base.weaponMounts.filter(m=>m.weaponId==='interceptor-mk-i').length,2);
});
test('Belt Alliance race and shared limited deployment cover both periods',()=>{
 assert.ok(SHIP_RACES.some(r=>r.id==='belt-alliance'));
 assert.equal(shipRaceId(base),'belt-alliance');assert.equal(shipsForRace([base,early],'belt-alliance').length,2);
 const lookup=id=>[base,early].find(h=>h.id===id)??{id,name:'Other'};
 const members=[{user_id:'p'}],fleet=ids=>ids.map(catalogId=>({ownerId:'p',catalogId}));
 assert.equal(fleetDeploymentLimits(fleet([base.id]),members,lookup),true);
 assert.equal(fleetDeploymentLimits(fleet([base.id,'other','other']),members,lookup),true);
 assert.throws(()=>fleetDeploymentLimits(fleet([base.id,early.id,'other']),members,lookup),/33%/);
 assert.equal(fleetDeploymentLimits(fleet([base.id,early.id,'other','other']),members,lookup),true);
});
test('Belt Alliance interceptors receive no Earth Alliance web',()=>{
 const mounts=[{weapon:{id:'interceptor-mk-i',intercept:-3},powered:true,covers:true}];
 assert.equal(interceptorWebModifier({faction:'Belt Alliance',mounts}),0);
 assert.equal(interceptorWebModifier({faction:'Earth Alliance',mounts}),-3);
});

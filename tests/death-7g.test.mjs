import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile} from '../shared/hull-registry.mjs';
import {prepareShipData} from '../scripts/import-ship.mjs';
import {fighterPurchase,fleetEntryPoints} from '../shared/fleet-setup.mjs';
import raw from '../shared/ships/death/death-four-horsemen-draft.mjs';
const h=hullProfile('death-four-horsemen-draft');
test('proposed full complement fits the physical bay',()=>{
 const bay=h.scs.systems.find(s=>s.id==='hangar');
 assert.equal(h.hangar.fighters,18);assert.equal(h.hangar.shuttles,3);
 assert.equal(bay.boxes,21);assert.equal(h.hangar.fighters+h.hangar.shuttles,bay.boxes);
 assert.deepEqual(bay.rows,[4,4,4,4,4,1]);
 const last=bay.damageBoxes.at(-1).rect,prior=bay.damageBoxes.slice(-5,-1);
 assert.equal((last[0]+last[2])/2,(prior[0].rect[0]+prior.at(-1).rect[2])/2);
 assert.equal(h.damageDiagram.totalBoxes,540);
 assert.equal(h.scs.systems.reduce((n,s)=>n+s.boxes,0),540);
 assert.equal(h.smallCraftDamageTracks.ordinaryShuttles.flat().length,30);
});
test('the proposed layout imports without claiming published verification',()=>{
 assert.equal(h.selectable,false);assert.equal(h.automaticCombatReady,false);
 assert.equal(h.damageDiagram.verifiedArmour,false);
 assert.equal(h.geometryProvenance.reviewStatus,'draft');
 const input=structuredClone(raw);delete input.importContractVersion;
 const result=prepareShipData(input,[]);
 assert.equal(result.verification.valid,true);assert.deepEqual(result.verification.warnings,[]);
});
test('the capacity revision preserves separate fighter costing',()=>{
 assert.equal(fighterPurchase(h,{},{},{preview:true}).points,576);
 assert.equal(fleetEntryPoints({catalogId:h.id,fighterFlights:{},fighterAmmo:{}}),1386);
});

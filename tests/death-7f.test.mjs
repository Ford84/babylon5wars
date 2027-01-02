import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile,hullThrusters} from '../shared/hull-registry.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {crewFor,crewDefence,crewJumpDelay,crewPointCost} from '../shared/crew-rules.mjs';
import {initiativeBonusBreakdown,criticalBonusBreakdown,enhancementDamageDice} from '../shared/ship-enhancement-rules.mjs';
import {calculateReactorBudget,generalSystemPower} from '../shared/advanced-ship-state.mjs';
import {hangarBayStates} from '../shared/hangar-bays.mjs';
import {fighterPurchase,fleetEntryPoints} from '../shared/fleet-setup.mjs';
import {prepareShipData} from '../scripts/import-ship.mjs';
import raw from '../shared/ships/death/death-four-horsemen-draft.mjs';
const h=hullProfile('death-four-horsemen-draft');
test('Death resolves through the catalogue but remains disabled',()=>{
 assert.equal(getBuiltinShip(h.id).id,h.id);
 assert.equal(h.selectable,false);assert.equal(h.automaticCombatReady,false);
 assert.equal(h.combatPoints,810);assert.equal(h.customRefit.combatPointsProvisional,true);assert.equal(h.crewQuality,'elite');
});
test('existing crew rules apply to Death',()=>{
 const c=crewFor(h);
 assert.equal(c.extraPower,2);
 assert.equal(initiativeBonusBreakdown(h,{}).crew,1);
 assert.equal(criticalBonusBreakdown(h,{},'command').crew,-1);
 assert.equal(crewDefence(h).forward,h.defence.forward-1);
 assert.equal(crewJumpDelay(h.jumpDelay,h.crewQuality),19);
 assert.deepEqual(enhancementDamageDice(h,[1,9,10],10),[2,10,10]);
 const standard={...h,crewQuality:'standard'};
 const p=calculateReactorBudget({hull:h}),q=calculateReactorBudget({hull:standard});
 assert.equal(p.availablePower-q.availablePower,2);
 assert.equal(Object.values(generalSystemPower(h)).reduce((a,b)=>a+b,0),33);
 assert(Object.keys(hullThrusters(h.id)).length>0);
 const trial={condition:{damage:{tracks:{hangar:{marked:0}}},effects:{}}};
 const bays=hangarBayStates(h,trial,{complementByBay:{hangar:21}});
 assert.equal(bays[0].rate,21);
});
test('fixed scenario fighters are priced separately',()=>{
 const purchase=fighterPurchase(h,{},{},{preview:true});
 assert.equal(purchase.count,18);assert.equal(purchase.points,576);
 assert.throws(()=>fighterPurchase(h,{'raider-delta-v-v2-2e-rpp':1},{},{preview:true}));
 assert.equal(crewPointCost(540,'elite'),270);
 assert.equal(fleetEntryPoints({catalogId:h.id,fighterFlights:{},fighterAmmo:{}}),1386);
});
test('normal importer accepts the unversioned draft without warnings',()=>{
 const input=structuredClone(raw);delete input.importContractVersion;
 const prepared=prepareShipData(input,[]);
 assert.equal(prepared.verification.valid,true);
 assert.deepEqual(prepared.verification.warnings,[]);
 assert.equal(prepared.selectable,false);
});

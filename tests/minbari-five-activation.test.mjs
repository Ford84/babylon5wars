import test from 'node:test';import assert from 'node:assert/strict';
import {IMPORTED_SHIP_SOURCES} from '../shared/imported-ships.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {verifyActivation} from '../scripts/verify-ship-activation.mjs';
import {validateFleet,defaultFleetPosition,fleetEntryPoints} from '../shared/fleet-setup.mjs';
import {NIAL_FLIGHT_DATA} from '../shared/fighter-catalog.mjs';
const cases=["minbari-leshath-v2-2e-sf","minbari-letann-v2-2e-sf2","minbari-morshin-v2-2e-sf","minbari-shantavi-v2-2e-sf","minbari-tigara-v2-2e-sf"],members=[{user_id:'p1'},{user_id:'p2'}];
for(const id of cases)test(id+' is selectable and evidence matches exact runtime and source assets',async()=>{
 const record=IMPORTED_SHIP_SOURCES.find(h=>h.id===id),h=getBuiltinShip(id);
 assert.equal(h.selectable,true);assert.equal(h.automaticCombatReady,true);
 assert.deepEqual(await verifyActivation(record),[]);
 const f=h.hangar.fighters/6,entry={ownerId:'p1',catalogId:id,fighterFlights:f?{[NIAL_FLIGHT_DATA.id]:f}:{},combatFlyers:2,...defaultFleetPosition(0,0,'standard','free')};
 const opponent={ownerId:'p2',catalogId:'centauri-vorchan-v3-2e-sf',fighterFlights:{},...defaultFleetPosition(1,0,'standard','free')};
 const approved=validateFleet([entry,opponent],members,'standard','free');assert.equal(approved.length,2);assert.equal(fleetEntryPoints(entry),h.combatPoints+h.hangar.fighters*106+140);
});

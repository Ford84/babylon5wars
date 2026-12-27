import test from 'node:test';
import assert from 'node:assert/strict';
import {VARLA_PRIDO,CHURIO_MOGRATH} from '../shared/churio-ships.mjs';
import {churioBonuses,churioConfiguredId,parseChurioConfiguredId} from '../shared/churio-bonuses.mjs';
import {hullProfile,hullThrusters} from '../shared/hull-registry.mjs';
import {crewFor} from '../shared/crew-rules.mjs';
import {enhancementInitiative,enhancementMovementHull} from '../shared/ship-enhancement-rules.mjs';
import {officerRoster} from '../shared/officer-rules.mjs';
import {fleetEntryPoints,validateFleet,fighterPurchase} from '../shared/fleet-setup.mjs';
import {initialiseBattle} from '../shared/battle-initialisation.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {effectiveCondition} from '../shared/ship-condition.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
const members=[{user_id:'a',role:'host'},{user_id:'b',role:'passive'}];
function battle(bonuses,damage=false){
 const entries=[{ownerId:'a',catalogId:VARLA_PRIDO.id,vesselName:'Varla Prido',q:5,r:5,facing:0,speed:0,fighterFlights:{},churioBonuses:bonuses,...(damage?{churioDamageSlot:0}:{})},{ownerId:'b',catalogId:'centauri-primus-v3-2e-sf',q:15,r:10,facing:3,speed:0,fighterFlights:{}}];
 validateFleet(entries,members,'standard');
 const rows=entries.map((e,i)=>({id:'s'+i,owner_id:e.ownerId,label:e.catalogId,q:e.q,r:e.r,facing:e.facing,speed:e.speed,private_state:{trial:{...newVorchanTrialState('s'+i,e.ownerId,e.q,e.r,e.facing),libraryId:e.catalogId,shipDataRevision:hullProfile(e.catalogId).dataRevision,churioBonuses:e.churioBonuses,churioDamageSlot:e.churioDamageSlot,fighterFlights:e.fighterFlights,fighterComplement:fighterPurchase(getBuiltinShip(e.catalogId),e.fighterFlights).flights}}}));
 return initialiseBattle(rows,members,'standard',{operations:true}).ships[0];
}
test('independent options affect actual battle ratings and provisional points',()=>{
 for(const eliteCrew of [false,true])for(const expertNavigator of [false,true]){
  const selection={eliteCrew,expertNavigator},id=churioConfiguredId(VARLA_PRIDO.id,selection),h=hullProfile(id),ship=battle(selection,true),t=ship.private_state.trial,e=effectiveCondition(t,1);
  assert.equal(t.libraryId,id);assert.equal(ship.public_state.combatPoints,1475+546-(eliteCrew?0:415)-(expertNavigator?0:58));
  assert.equal(fleetEntryPoints({catalogId:VARLA_PRIDO.id,churioBonuses:selection}),2021-(eliteCrew?0:415)-(expertNavigator?0:58));
  assert.equal(crewFor(h).level,Number(eliteCrew));assert.equal(e.freeThrust,10+Number(eliteCrew));
  assert.equal(enhancementInitiative(h,t),3+Number(eliteCrew));
  assert.equal(officerRoster(h).includes('expert-navigator'),expertNavigator);
  assert.equal(officerRoster(h).includes('expert-security-officer'),true);
  assert.equal(enhancementMovementHull(h,t).accelerationCost,VARLA_PRIDO.accelerationCost*(expertNavigator?.75:1));
  assert.equal(t.condition.damage.tracks.port_structure.marked,27);
  assert.deepEqual(parseChurioConfiguredId(id),id===VARLA_PRIDO.id?null:{base:VARLA_PRIDO.id,bonuses:selection});
 }
});
test('Mograth crew option preserves permanent refit and rejects unsupported choices',()=>{
 const id=churioConfiguredId(CHURIO_MOGRATH.id,{eliteCrew:false});
 assert.equal(crewFor(hullProfile(id)).level,0);assert.equal(hullThrusters(id).aft_port_thrust,6);
 assert.equal(hullProfile(id).weaponMounts.length,CHURIO_MOGRATH.weaponMounts.length);
 assert.equal(churioBonuses(VARLA_PRIDO.id).eliteCrew,true);
 assert.throws(()=>churioBonuses(CHURIO_MOGRATH.id,{expertNavigator:false}),/Invalid/);
 assert.throws(()=>churioBonuses(VARLA_PRIDO.id,{eliteCrew:'false'}),/Invalid/);
 assert.throws(()=>churioBonuses('other',{eliteCrew:false}),/Invalid/);
});

test('private fleet saves and restores the owner bonus selection',async()=>{
 const {privateFleetPurchases,privateFleetOwnerView,validatePrivateFleet}=await import('../shared/private-fleet.mjs');
 const selection={eliteCrew:false,expertNavigator:false},entry={ownerId:'a',catalogId:VARLA_PRIDO.id,q:5,r:5,facing:0,speed:0,fighterFlights:{},churioBonuses:selection};
 assert.deepEqual(validatePrivateFleet([entry],members,'a','standard','free')[0].churioBonuses,selection);
 const trial={libraryId:VARLA_PRIDO.id,...privateFleetPurchases(entry)};
 assert.deepEqual(privateFleetOwnerView(trial).churioBonuses,selection);
 assert.equal(privateFleetOwnerView(trial).combatPoints,2021-415-58);
});

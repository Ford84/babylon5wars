import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {shipRaceId} from '../shared/ship-races.mjs';
import {fighterPurchase,validateFleetHangarAllocation} from '../shared/fleet-setup.mjs';
import {fighterFlightData,fighterAllowedInHangar} from '../shared/fighter-catalog.mjs';
import {bayAcceptsFighter} from '../shared/hangar-bays.mjs';
import {newCondition,criticalChecksForShip,resolveShipCritical} from '../shared/ship-condition.mjs';
import {applyRailLoss} from '../shared/carrier-bay-operations.mjs';
const id='raider-strike-carrier-v3-2e-sf';
const hull=getBuiltinShip(id);
test('Raider Strike Carrier registers the printed hull, weapons and external rails',()=>{
 assert.equal(hull.selectable,true);
 assert.equal(shipRaceId(hull),'raiders');
 assert.deepEqual([hull.combatPoints,hull.serviceYear,hull.rammingFactor,hull.sensorStrength],[400,2247,220,6]);
 assert.deepEqual(hull.weapons.map(w=>[w.id,w.mounts]),[['medium-pulse-cannon',4],['standard-particle-beam',4]]);
 assert.equal(hull.weaponMounts.length,8);
 assert.equal(hull.hangar.fighters,24);
 assert.equal(hull.hangar.shuttles,2);
 assert.deepEqual(hull.hangar.bays.filter(b=>b.fighterInstallation.startsWith('external-')).map(b=>b.capacity),[6,6,6,3,3]);
 assert.equal(hull.scs.systems.reduce((n,s)=>n+s.damageBoxes.length,0),469);
 assert.equal(hull.smallCraftDamageTracks.ordinaryShuttles.flat().length,20);
});
test('both Raider fighter types can occupy and launch from independent rails',()=>{
 for(const type of ['raider-delta-v-v2-2e-rpp','raider-double-v-v1-2e-rpp']){
  const f=fighterFlightData(type);
  assert.equal(fighterAllowedInHangar(hull,f),true);
  const rails=hull.hangar.bays.filter(b=>b.fighterInstallation.startsWith('external-'));
  assert.ok(rails.every(b=>bayAcceptsFighter(hull,b,f)));
  const purchase=fighterPurchase(hull,{[type]:4});
  assert.equal(purchase.count,24);
  assert.deepEqual(purchase.flights.map(f=>[f.hangarBayId,f.fighters.length]),[['rail_1',6],['rail_2',6],['rail_3',6],['rail_4',3],['rail_5',3]]);
  assert.doesNotThrow(()=>validateFleetHangarAllocation(hull,purchase,{count:0},{shuttles:0,fighters:0,assault:0,dedicated:0}));
 }
 assert.equal(bayAcceptsFighter(hull,hull.hangar.bays[1],fighterFlightData('narn-gorith-v2-2e-sf')),false);
});
test('a forward structure critical destroys only the selected physical rail',()=>{
 const t={libraryId:id,condition:newCondition(id)};
 t.condition.damage.tracks.forward_structure.marked=1;
 t.condition.damage.criticalCandidates=['forward_structure'];
 assert.ok(criticalChecksForShip(t,1).some(c=>c.kind==='external-rail'));
 const check={systemId:'forward_structure',kind:'external-rail',excess:0};
 assert.equal(resolveShipCritical(t,1,check,15).result.destroyedRail,undefined);
 const result=resolveShipCritical(t,1,check,16,null,null,null,'rail_4');
 assert.equal(result.result.destroyedRail,'rail_4');
 const ship={id:'ship',private_state:{trial:result.trial}};
 const flights=['rail_4','rail_5'].map(b=>({id:b,hangarBayId:b,carrierId:'ship',status:'aboard',flightType:'raider-delta-v-v2-2e-rpp',fighters:[{slot:1,damage:0,destroyed:false}]}));
 applyRailLoss({turn:1,phase:'critical',journal:[],fighterFlights:flights},ship,result.result);
 assert.equal(flights[0].status,'destroyed');
 assert.equal(flights[1].status,'aboard');
});

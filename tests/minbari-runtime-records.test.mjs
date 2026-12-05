import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';import {hullProfile,hullThrusters} from '../shared/hull-registry.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';import {validateShipRecord} from '../shared/ship-validation.mjs';
import {validateShipSchema} from '../scripts/ship-import-schema.mjs';import {bundleDifferences} from '../scripts/audit-ship-bundles.mjs';
import {damageSystemCandidates,vorchanHitToken} from '../shared/vorchan-damage.mjs';
import {thrusterGroups} from '../shared/manoeuvre-thrusters.mjs';
import {fixedSystemPower,advancedSystemConfig,initialiseAdvancedState} from '../shared/advanced-ship-state.mjs';
import {verifyActivation} from '../scripts/verify-ship-activation.mjs';
import {IMPORTED_SHIP_SOURCES} from '../shared/imported-ships.mjs';
import {fighterPurchase,validateFleet,fleetEntryPoints} from '../shared/fleet-setup.mjs';import {NIAL_FLIGHT_DATA} from '../shared/fighter-catalog.mjs';
import {turnCostAtSpeed,vorchanTurnDelayAtSpeed,turnChartDivisor} from '../shared/staged-movement.mjs';
const cases=[['sharlin',43,927,25,6,4,12,12],['tinashi',26,464,11,3,2,10,2]];
for(const [name,systems,boxes,mounts,lasers,flyers,engine,hangar] of cases){
 const raw=JSON.parse(readFileSync(new URL('../ship-imports/'+name+'/ship.json',import.meta.url),'utf8')),h=hullProfile(raw.id);
 test(name+' activated registered record passes structural validation and matches archive',()=>{
  assert.ok(h);assert.equal(getBuiltinShip(h.id),h);assert.equal(h.importContractVersion,2);assert.equal(h.selectable,true);assert.equal(h.automaticCombatReady,true);assert.equal(h.verification.browserVerified,true);assert.equal(raw.selectable,false);assert.equal(raw.automaticCombatReady,false);
  assert.deepEqual(validateShipSchema(raw).issues,[]);const v=validateShipRecord(h);assert.deepEqual(v.issues,[]);assert.deepEqual(v.warnings,[]);
  assert.deepEqual([v.systemCount,v.damageBoxCount,v.mountCount],[systems,boxes,mounts]);assert.deepEqual(bundleDifferences(raw,h),[]);
 });
 test(name+' every source hit resolves to real physical systems',()=>{
  for(const [section,chart] of Object.entries(h.hitCharts))for(const [first,last,token] of chart){
   if(token==='primary')continue;
   const choices=damageSystemCandidates(token,section,h.id);assert.ok(choices.length,section+' '+token);
   for(const id of choices)assert.ok(h.scs.systems.some(s=>s.id===id&&s.section===section));
   for(let d=first;d<=last;d++)if(section!=='primary')assert.deepEqual(vorchanHitToken({incoming:section,locationRoll:d,libraryId:h.id}).candidates,choices);
  }
 });
 test(name+' power, movement and advanced state use printed source values',()=>{
  const power=fixedSystemPower(h),config=advancedSystemConfig(h);
  assert.equal(power.sensors,4);assert.equal(power.jammer,5);assert.equal(power.jump_aft_centre,name==='sharlin'?4:3);
  assert.equal(h.scs.systems.find(s=>s.id==='engine').iconValue,engine);assert.equal(h.hangarRate,hangar);
  assert.equal(Object.keys(config.sustained).length,lasers);assert.equal(config.flyerCapacity,flyers);
  assert.ok(initialiseAdvancedState(h).jammers.jammer);
  for(const m of h.weaponMounts)assert.equal(power[m.id],h.weapons.find(w=>w.id===m.weaponId).powerRequired);
  assert.deepEqual(thrusterGroups(h.id).port,['port_thrust']);assert.deepEqual(thrusterGroups(h.id).starboard,['starboard_thrust']);
  assert.equal(hullThrusters(h.id).main_thrust,engine);
  for(const speed of [13,14,19,24]){assert.equal(turnCostAtSpeed(speed,h.turnCost,turnChartDivisor(h,'turnCost',2)),Math.ceil(speed*h.turnCostRatio.numerator/h.turnCostRatio.denominator));assert.equal(vorchanTurnDelayAtSpeed(speed,h.turnDelay,turnChartDivisor(h,'turnDelay',3)),Math.ceil(speed*h.turnDelayRatio.numerator/h.turnDelayRatio.denominator));}
 });
}
test('Sharlin can buy four Nial flights; Tinashi has no fighter hangar',()=>{
 const a=hullProfile('minbari-sharlin-v3-2e-sf'),b=hullProfile('minbari-tinashi-v3-2e-sf'),id=NIAL_FLIGHT_DATA.id;
 assert.equal(fighterPurchase(a,{[id]:4}).count,24);assert.throws(()=>fighterPurchase(a,{[id]:5}));assert.throws(()=>fighterPurchase(b,{[id]:1}));
});

test('activated Minbari hulls pass exact source-record and asset evidence checks',async()=>{
 for(const id of ['minbari-sharlin-v3-2e-sf','minbari-tinashi-v3-2e-sf']){
  const source=IMPORTED_SHIP_SOURCES.find(h=>h.id===id);
  assert.equal(source.selectable,true);assert.equal(source.automaticCombatReady,true);
  assert.deepEqual(await verifyActivation(source),[]);
 }
});
test('normal fleet selection accepts Sharlin with Nial and Flyers against Tinashi',()=>{
 const members=[{user_id:'p1'},{user_id:'p2'}],id=NIAL_FLIGHT_DATA.id;
 const entries=[{ownerId:'p1',catalogId:'minbari-sharlin-v3-2e-sf',q:4,r:4,facing:1,speed:0,fighterFlights:{[id]:4},combatFlyers:4},{ownerId:'p2',catalogId:'minbari-tinashi-v3-2e-sf',q:7,r:4,facing:4,speed:0,fighterFlights:{},combatFlyers:2}];
 const approved=validateFleet(entries,members,'standard','free');
 assert.equal(approved.length,2);assert.equal(fleetEntryPoints(approved[0]),4649);assert.equal(fleetEntryPoints(approved[1]),990);
 assert.throws(()=>validateFleet([{...entries[0],fighterFlights:{[id]:5}},entries[1]],members,'standard','free'));
 assert.throws(()=>validateFleet([entries[0],{...entries[1],fighterFlights:{[id]:1}}],members,'standard','free'));
});

import test from 'node:test';import assert from 'node:assert/strict';
import {sensorArrayStates,sensorPool,sensorBoostPlan,boostableSensor} from '../shared/sensor-arrays.mjs';
import {fighterOptionsForCarrier} from '../shared/fighter-catalog.mjs';
import {fighterPurchase} from '../shared/fleet-setup.mjs';
import {BADGER_ID,THUNDERBOLT_ID,validateBadgerDeployment} from '../shared/earth-fleet-restrictions.mjs';
test('Oracle combines independent outputs but only primary can buy EW and forward structure loss disables secondary',()=>{
 const h={id:'earth-oracle-v2-2e-sf',sensorStrength:10,scs:{systems:[{id:'sensors',kind:'sensor',sensorStrength:6},{id:'sensors_forward',kind:'sensor',sensorStrength:4}]}};
 const t={condition:{effects:{sensorArrayLoss:{sensors:4}}}};
 const arrays=sensorArrayStates(h,t,{crewBonus:2});assert.equal(sensorPool(arrays),6);
 assert.equal(boostableSensor(h,arrays).id,'sensors');assert.deepEqual(sensorBoostPlan(h,t,{points:1}),{power:7,arrayId:'sensors'});
 assert.throws(()=>sensorBoostPlan(h,t,{points:1,deactivated:['sensors']}));
 assert.equal(sensorPool(sensorArrayStates(h,t,{destroyedSystems:['forward_structure']})),2);
});
test('Thunderbolt cannot be purchased for Hyperion or Nova; Badger maximum one flight in four',()=>{
 const base={faction:'Earth Alliance',hangar:{fighters:24}};
 for(const id of ['earth-hyperion-v3-2e-sf','earth-nova-v2-2e-sf']){
  const h={...base,id};assert.equal(fighterOptionsForCarrier(h).some(f=>f.id===THUNDERBOLT_ID),false);
  assert.throws(()=>fighterPurchase(h,{[THUNDERBOLT_ID]:1}));
 }
 const aurora='earth-starfury-v3-2e-sf';assert.equal(fighterPurchase(base,{[BADGER_ID]:1,[aurora]:3}).count,24);
 assert.throws(()=>fighterPurchase(base,{[BADGER_ID]:1,[aurora]:2}));
 assert.equal(fighterPurchase(base,{[BADGER_ID]:1,[aurora]:2},{},{preview:true}).count,18);
 assert.throws(()=>validateBadgerDeployment([{id:BADGER_ID,count:2},{id:aurora,count:5}]));
});

import {fighterFlightData} from '../shared/fighter-catalog.mjs';
import {navigatorBonus,navigatorGuidanceAvailable,navigatorGuidesTarget} from '../shared/fighter-navigators.mjs';
import {fighterWeaponReadiness,recordFighterWeaponFire} from '../shared/fighter-weapons.mjs';
import {newFighterFlight} from '../shared/centauri-combat-data.mjs';
import {fighterDefensiveReserve} from '../shared/fighter-defensive-fire.mjs';
test('Badger tail-gunner guidance gives no initiative, disables rear gun but leaves forward guns available',()=>{
 const data=fighterFlightData(BADGER_ID),f={...newFighterFlight(BADGER_ID),id:'badger',kind:'fighter-flight',status:'deployed'};
 assert.equal(navigatorBonus(f,data),0);assert.equal(navigatorGuidanceAvailable(f,data),true);
 assert.equal(fighterWeaponReadiness(data,f,1).find(w=>w.id==='tail').ready,true);
 const g={...f,navigatorGuidanceTarget:'enemy',navigatorGuidanceTurn:1};
 assert.equal(navigatorGuidesTarget(g,data,'enemy',1),true);assert.equal(navigatorGuidesTarget(g,data,'other',1),false);
 assert.equal(fighterWeaponReadiness(data,g,1).find(w=>w.id==='primary').ready,true);
 assert.equal(fighterWeaponReadiness(data,g,1).find(w=>w.id==='tail').ready,false);
 assert.throws(()=>recordFighterWeaponFire(data,g,1,'tail'));assert.throws(()=>fighterDefensiveReserve(g,1,'tail'));
 assert.equal(fighterWeaponReadiness(data,g,2).find(w=>w.id==='tail').ready,true);
});

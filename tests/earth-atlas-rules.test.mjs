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
 assert.throws(()=>validateBadgerDeployment([{id:BADGER_ID,count:2},{id:aurora,count:5}]));
});

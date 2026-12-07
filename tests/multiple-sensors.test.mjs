import test from 'node:test';import assert from 'node:assert/strict';
import {sensorArrayStates,strongestSensor,sensorBoostPlan,sensorPool,purchasedUsableEW} from '../shared/sensor-arrays.mjs';
const h={sensorStrength:10,scs:{systems:[{id:'sensors_forward',kind:'sensor',sensorStrength:4},{id:'sensors',kind:'sensor',sensorStrength:6}]}};
const trial=loss=>({condition:{effects:{sensorArrayLoss:loss}}});
test('Oracle arrays share EW pool but independent losses and shutdowns',()=>{
 const t=trial({sensors_forward:1,sensors:2}),a=sensorArrayStates(h,t);
 assert.equal(sensorPool(a),7);assert.equal(sensorPool(a,2),5);
 assert.equal(sensorPool(sensorArrayStates(h,t,{destroyedSystems:['sensors_forward']})),4);
 assert.equal(sensorPool(sensorArrayStates(h,t,{deactivated:['sensors']})),3);
 assert.equal(sensorPool(sensorArrayStates(h,t,{destroyedSystems:['sensors','sensors_forward']})),0);
});
test('strongest surviving array gets the boost; original rating determines power cost',()=>{
 assert.deepEqual(sensorBoostPlan(h,trial({}),{points:2}),{power:15,arrayId:'sensors'});
 assert.deepEqual(sensorBoostPlan(h,trial({sensors:3}),{points:2}),{power:11,arrayId:'sensors_forward'});
 assert.deepEqual(sensorBoostPlan(h,trial({}),{points:1,deactivated:['sensors']}),{power:5,arrayId:'sensors_forward'});
 assert.throws(()=>sensorBoostPlan(h,trial({}),{points:1,destroyedSystems:['sensors','sensors_forward']}));
});
test('negative output consumes bought points; no EW boost on inactive array or offline reactor',()=>{
 const arrays=sensorArrayStates(h,trial({sensors:7,sensors_forward:6}));assert.equal(sensorPool(arrays),0);
 const condition={sensorArrays:arrays,sensorGlobalLoss:0,sensorStrength:0};
 assert.equal(strongestSensor(arrays).id,'sensors');
 assert.equal(purchasedUsableEW(condition,{sensorBoostId:'sensors',extraEW:1}),0);
 assert.equal(purchasedUsableEW(condition,{sensorBoostId:'sensors',extraEW:3}),2);
 assert.equal(purchasedUsableEW({...condition,powerOff:true},{sensorBoostId:'sensors',extraEW:3}),0);
 assert.equal(purchasedUsableEW({sensorStrength:6},{extraEW:2}),2);
});

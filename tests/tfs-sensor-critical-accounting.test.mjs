import test from 'node:test';
import assert from 'node:assert/strict';
import {qualifyingSensorCriticalLoss,minimumDefensiveEW,BLOCKADE_RUNNER_DEW} from '../shared/compulsory-defensive-ew.mjs';
import {recordRepairableCritical,restoreCompletedCriticals} from '../shared/critical-repair.mjs';
test('legacy and command sensor loss do not qualify for compulsory DEW reduction',()=>{
 const trial={condition:{effects:{sensorLoss:4}}};
 assert.equal(qualifyingSensorCriticalLoss(trial),0);
 assert.equal(minimumDefensiveEW(BLOCKADE_RUNNER_DEW,{available:4,sensorCriticalLoss:qualifyingSensorCriticalLoss(trial)}),4);
});
test('repair restores qualifying sensor loss without removing unrelated command loss',()=>{
 const before={campaignReadiness:{},condition:{effects:{sensorLoss:2}}};
 const after=structuredClone(before);
 after.condition.effects.sensorLoss=4;
 after.condition.effects.qualifyingSensorCriticalLoss=2;
 const hull={class:'heavy combat vessel',scs:{systems:[{id:'sensors',kind:'sensor'}]}};
 recordRepairableCritical(before,after,hull,{id:'sensors',kind:'sensor'},1,{effects:['Sensor Output Reduced By 2']});
 assert.equal(qualifyingSensorCriticalLoss(after),2);
 const repaired=structuredClone(after);
 repaired.condition.repairCriticals[0].completedTurn=2;
 restoreCompletedCriticals(after,repaired);
 assert.equal(qualifyingSensorCriticalLoss(repaired),0);
 assert.equal(repaired.condition.effects.sensorLoss,2);
});

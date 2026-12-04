import test from 'node:test';
import assert from 'node:assert/strict';
import {repairRows,repairPlan,adjustRepairDraft,repairTrackState} from '../src/repair-draft.mjs';
const source=(systemId,available)=>({systemId,available,targets:[{systemId:'engine',boxes:3},{systemId:'gun',boxes:2}],criticals:[{id:'critical-1',systemId:'command',remaining:4,paid:0,cost:4,label:'Sensor Controls Damaged',turn:1}]});
const option={shipId:'a',systems:[source('repair_a',3),source('repair_b',2)]};
const row=(source,kind,target)=>repairRows(option).find(x=>x.repairSystemId===source&&x.kind===kind&&x.targetId===target);
test('mixed allocations cannot exceed source budgets and serialize exact server command shapes',()=>{
 const box=row('repair_a','boxes','engine'),crit=row('repair_a','critical','critical-1');
 let d=adjustRepairDraft(option,{},box.key,2);d=adjustRepairDraft(option,d,crit.key,2);
 const p=repairPlan(option,d);assert.equal(p.valid,true);assert.equal(p.planned,3);assert.deepEqual(p.allocations,[{repairSystemId:'repair_a',systemId:'engine',boxes:2},{repairSystemId:'repair_a',criticalId:'critical-1',points:1}]);
 assert.equal(adjustRepairDraft(option,d,crit.key,1),d);
});
test('multiple sources cannot over-allocate one damage track or critical',()=>{
 const a=row('repair_a','boxes','engine'),b=row('repair_b','boxes','engine');
 let d=adjustRepairDraft(option,{},a.key,2);d=adjustRepairDraft(option,d,b.key,2);
 assert.equal(d[b.key],1);assert.equal(repairPlan(option,d).planned,3);
 d=adjustRepairDraft(option,d,a.key,-2);assert.equal(d[a.key],undefined);d=adjustRepairDraft(option,d,b.key,1);assert.equal(d[b.key],2);
 const c=row('repair_a','critical','critical-1'),e=row('repair_b','critical','critical-1');d=adjustRepairDraft(option,{},c.key,3);d=adjustRepairDraft(option,d,e.key,2);assert.equal(d[e.key],1);
});
test('stale options invalidate without silently committing or modifying draft',()=>{
 const r=row('repair_a','boxes','engine'),d={[r.key]:3};
 const changed={...option,systems:[source('repair_a',1)]};
 assert.equal(repairPlan(changed,d).valid,false);assert.equal(adjustRepairDraft(changed,d,r.key,-1),d);
 assert.equal(repairPlan({systems:[]},d).valid,false);assert.equal(repairPlan(option,{[r.key]:1.5}).valid,false);
});
test('SCS preview displays only planned count and source availability',()=>{
 const r=row('repair_a','boxes','engine'),d={[r.key]:2};
 assert.equal(repairTrackState(option,d,'repair_a','engine',0,5).preview,false);
 assert.equal(repairTrackState(option,d,'repair_a','engine',3,5).preview,true);
 assert.equal(repairTrackState(option,d,'repair_a','engine',4,5).canAdd,true);
 assert.equal(repairTrackState(option,{[r.key]:3},'repair_a','engine',4,5).canAdd,false);
});

import assert from 'node:assert/strict';
import test from 'node:test';
import {correctRecord,parentPlan} from '../scripts/correct-centauri-conventional-batch1.mjs';

const base={selectable:false,automaticCombatReady:false};
const one=Array.from({length:12},(_,i)=>i+1);
const twoThirds=[1,2,2,3,4,4,5,6,6,7,8,8];

test('Nalor restores the source table sensor rating, preserving the power and damage geometry',()=>{
  const input={...base,id:'centauri-nalor-v3-2e-wcr',sensorStrength:null,scs:{systems:[{id:'sensors',kind:'sensor',iconValue:null,powerRequired:4,damageBoxes:[{id:'s:1',rect:[1,2,3,4]}]}]}};
  const {record}=correctRecord(input);
  assert.equal(record.sensorStrength,7);
  assert.equal(record.scs.systems[0].iconValue,7);
  assert.equal(record.scs.systems[0].powerRequired,4);
  assert.deepEqual(record.scs.systems[0].damageBoxes,input.scs.systems[0].damageBoxes);
  assert.equal(input.sensorStrength,null);
  assert.equal(record.selectable,false);
  assert.equal(correctRecord(record).changes.length,0);
});
for(const id of ['centauri-tacit-v3-2e-wcr','centauri-tacit-v3-2e-wcr-1990']){
  test(id+' cost formula correction leaves delay untouched',()=>{
    const {record}=correctRecord({...base,id,turnCost:twoThirds,turnDelay:twoThirds});
    assert.deepEqual(record.turnCost,[1,1,2,2,3,3,4,4,5,5,6,6]);
    assert.deepEqual(record.turnDelay,twoThirds);
    assert.deepEqual(record.turnCostRatio,{numerator:1,denominator:2});
  });
}
for(const id of ['centauri-optine-v3-2e-wcr','centauri-optine-v3-2e-wcr-1966','centauri-optine-v3-2e-wcr-2005','centauri-valtor-v3-2e-wcr','centauri-valtor-v3-2e-wcr-1966']){
  test(id+' corrects only speed three',()=>{
    const printed=[...one];printed[2]=2;
    const {record}=correctRecord({...base,id,turnCost:printed,turnDelay:one,turnCostRatio:{numerator:1,denominator:1}});
    assert.deepEqual(record.turnCost,one);
    assert.deepEqual(record.turnDelay,one);
  });
}
test('Kasta uses its dated rarity and Soladon remains unresolved',()=>{
  assert.equal(correctRecord({...base,id:'centauri-kasta-v3-2e-wcr',deployment:'Rare/Uncommon'}).record.deployment,'Rare');
  assert.equal(correctRecord({...base,id:'centauri-kasta-v3-2e-wcr-2007',deployment:'Rare/Uncommon'}).record.deployment,'Uncommon');
  assert.equal(correctRecord({...base,id:'centauri-soladon-v1-2e-v6',deployment:'Uncommon/Rare'}).changes.length,0);
});
test('Parent-first ordering reports external dependencies and rejects cycles and duplicate IDs',()=>{
  assert.deepEqual(parentPlan([{id:'c',variantOf:'b'},{id:'b',historicalRefitOf:'a'},{id:'a',variantOf:'external'}]),{order:['a','b','c'],externalParents:['external']});
  assert.throws(()=>parentPlan([{id:'a',variantOf:'b'},{id:'b',variantOf:'a'}]),/cycle/);
  assert.throws(()=>parentPlan([{id:'a'},{id:'a'}]),/Duplicate/);
});
test('Unexpected source values and already enabled records fail closed',()=>{
  assert.throws(()=>correctRecord({...base,id:'centauri-nalor-v3-2e-wcr',sensorStrength:8}),/Unexpected/);
  assert.throws(()=>correctRecord({...base,id:'centauri-tacit-v3-2e-wcr',turnCost:[1],turnDelay:[1]}),/Unexpected/);
  assert.throws(()=>correctRecord({...base,id:'x',selectable:true}),/disabled/);
});

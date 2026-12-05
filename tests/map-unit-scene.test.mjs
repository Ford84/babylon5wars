import test from 'node:test';
import assert from 'node:assert/strict';
import {reconcileSceneUnits,clearSceneUnits} from '../src/map-unit-scene.mjs';
test('movement and selection keep model identity; new assets, formations and removed units reconcile independently',()=>{
 const instances=new Map(),removed=[],created=[];
 const a={},b={},c={};const entry=(id,key,asset,x)=>({unit:{id,key,asset},x});
 const callbacks={describe:u=>({key:u.key,asset:u.asset}),create:(e,d,id)=>{const model={id};created.push(model);return {model};},update:(current,e)=>{current.model.x=e.x;},remove:current=>removed.push(current.model)};
 reconcileSceneUnits(instances,[entry('a','hull',a,0),entry('b','flight:1,2',b,1)],callbacks);
 const original=instances.get('a').model,flight=instances.get('b').model;
 reconcileSceneUnits(instances,[entry('a','hull',a,9),entry('b','flight:1,2',b,1)],callbacks);
 assert.equal(instances.get('a').model,original);assert.equal(original.x,9);assert.equal(created.length,2);assert.deepEqual(removed,[]);
 reconcileSceneUnits(instances,[entry('a','hull',a,9),entry('b','flight:1',b,1),entry('c','shuttle',c,3)],callbacks);
 assert.equal(instances.get('a').model,original);assert.notEqual(instances.get('b').model,flight);assert.deepEqual(removed,[flight]);
 const shuttle=instances.get('c').model;
 reconcileSceneUnits(instances,[entry('a','hull',c,10),entry('c','shuttle',c,4)],callbacks);
 assert.notEqual(instances.get('a').model,original);assert.equal(instances.get('c').model,shuttle);assert.equal(instances.has('b'),false);
 clearSceneUnits(instances,callbacks.remove);assert.equal(instances.size,0);assert.equal(removed.length,created.length);
});

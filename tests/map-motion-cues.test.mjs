import test from 'node:test';
import assert from 'node:assert/strict';
import {mapMotionPresentation} from '../shared/map-motion-presentation.mjs';
import {actingOrderUnit} from '../src/order-unit.mjs';

test('pivot and roll presentation follows committed orientation',()=>{
 assert.deepEqual(mapMotionPresentation({rolled:true,rollInProgress:true,pivotInProgress:true,pivotDirection:-1},{turn:2}).visual,
  {rolled:true,rolling:true,pivotDirection:-1});
 assert.equal(mapMotionPresentation({pivotTurn:3,history:[{type:'agile-pivot',direction:1}]},{turn:3}).visual.pivotDirection,1);
 assert.equal(mapMotionPresentation({pivotTurn:3,history:[{type:'agile-pivot',direction:1}]},{turn:4}).visual.pivotDirection,0);
});
test('movement score is shown only to the owner after commitment in movement',()=>{
 const state={started:true,speed:-3,remaining:2};
 assert.deepEqual(mapMotionPresentation(state,{turn:2,own:true,phase:'movement'}).guide,{score:-3,remaining:2});
 for(const options of [{own:false,phase:'movement'},{own:true,phase:'power'}])
  assert.equal(mapMotionPresentation(state,options).guide,null);
 assert.equal(mapMotionPresentation({...state,started:false},{own:true,phase:'movement'}).guide,null);
});
test('order focus follows the current mover and selected order recipient',()=>{
 const ships=[{id:'a',owner_id:'p'},{id:'b',owner_id:'p'}];
 const detail={ships,needsAction:true,game:{status:'active',phase_id:'movement'},movingUnitId:'b'};
 assert.equal(actingOrderUnit(detail,'p').id,'b');
 assert.equal(actingOrderUnit({...detail,game:{status:'active',phase_id:'power'}},'p','a').id,'a');
 assert.equal(actingOrderUnit(detail,'other'),null);
});

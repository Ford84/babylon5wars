import test from 'node:test';
import assert from 'node:assert/strict';
import {newCondition} from '../shared/ship-condition.mjs';
import {crewJumpDelay} from '../shared/crew-rules.mjs';
import {jumpAvailability} from '../shared/jump-operations.mjs';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {jumpDeactivationStatus,jumpRechargeAfterShutdown} from '../shared/jump-power.mjs';
test('voluntary jump shutdown requires more than half damage unless a source-specific exception applies',()=>{
 for(const hull of HULL_PROFILES){
  const engine=hull.scs.systems.find(s=>s.kind==='jump-engine');
  const t={condition:{damage:{tracks:{}}},jump:{maintaining:false}};
  if(!engine){assert.equal(jumpDeactivationStatus(hull,t).allowed,false);continue;}
  for(let i=0;i<=engine.boxes;i++){
   t.condition.damage.tracks[engine.id]={marked:i};
   assert.equal(jumpDeactivationStatus(hull,t).allowed,(hull.voluntaryJumpShutdown===true||i>engine.boxes/2)&&i<engine.boxes,hull.id+' '+i);
  }
  t.condition.damage.tracks[engine.id].marked=engine.boxes-1;t.jump.maintaining=true;
  assert.equal(jumpDeactivationStatus(hull,t).allowed,false);
  const expectedDelay=crewJumpDelay(hull.jumpDelay,hull.crewQuality);
  assert.equal(jumpRechargeAfterShutdown(hull,2),2+10*expectedDelay,hull.id);
 }
});
test('Pillum jump availability follows its actual primary jump engine track',()=>{
 const hull=HULL_PROFILES.find(h=>h.id==='centauri-privateer-pillum-v1-2e-v6');
 const engine=hull.scs.systems.find(x=>x.kind==='jump-engine');assert.equal(engine.id,'jump_engine');
 const t={libraryId:hull.id,condition:newCondition(hull.id),jump:{readyTurn:1},powerAllocation:{turn:1,deactivated:[]}};
 const s={turn:1,jumpPoints:[]},ship={id:'pillum',private_state:{trial:t}};
 assert.equal(jumpAvailability(s,ship).ready,true);
 t.condition.damage.tracks[engine.id].marked=1;
 assert.equal(jumpAvailability(s,ship).risk,Math.floor(100/engine.boxes));
 t.powerAllocation.deactivated=[engine.id];assert.ok(jumpAvailability(s,ship).reasons.includes('Jump Engine Unpowered'));
 t.powerAllocation.deactivated=[];t.condition.damage.tracks[engine.id].marked=engine.boxes;
 assert.ok(jumpAvailability(s,ship).reasons.includes('Jump Engine Destroyed'));
});

import {jumpPlacementAllowed,recordJumpApproach} from '../shared/jump-point-placement.mjs';
import {MAP_PRESETS} from '../shared/battle-setup.mjs';
test('standard jump placement includes origin, enforces range and physical restrictions',()=>{
 const bounds=MAP_PRESETS.standard,ship={q:5,r:5},params={bounds,ship,range:4};
 assert.equal(jumpPlacementAllowed({...params,point:ship}),true);
 assert.equal(jumpPlacementAllowed({...params,point:{q:9,r:5}}),true);
 assert.equal(jumpPlacementAllowed({...params,point:{q:10,r:5}}),false);
 const point={q:6,r:5};
 assert.equal(jumpPlacementAllowed({...params,point,hazards:[{type:'gravity',hexes:[point]}]}),true);
 assert.equal(jumpPlacementAllowed({...params,point,hazards:[{type:'planet',hexes:[point]}]}),false);
 assert.equal(jumpPlacementAllowed({...params,point,hazards:[{type:'gravity',physicalSource:true,source:point}]}),false);
 assert.equal(jumpPlacementAllowed({...params,point,points:[{...point,status:'forming'}]}),false);
 assert.equal(jumpPlacementAllowed({...params,point,enormous:[point]}),false);
});
test('approach records each displaced hex without fabricating a stationary approach',()=>{
 const s={},unit={id:'ship',q:5,r:5};recordJumpApproach(s,unit,{q:5,r:5});assert.equal(s.lastHexEntry,undefined);
 recordJumpApproach(s,unit,{q:4,r:5});assert.deepEqual(s.lastHexEntry.ship,{q:4,r:5});
 unit.q=6;recordJumpApproach(s,unit,{q:5,r:5});assert.deepEqual(s.lastHexEntry.ship,{q:5,r:5});
});

import {jumpPlacementCells} from '../shared/jump-point-placement.mjs';
test('complete four-hex selection has 61 cells, clips rectangular edges and excludes blocked points',()=>{
 const ship={q:10,r:15},bounds=MAP_PRESETS.standard,cells=jumpPlacementCells({ship,bounds,range:4});assert.equal(cells.length,61);
 const edge={q:0,r:9},rect=MAP_PRESETS['standard-rect'];assert.ok(jumpPlacementCells({ship:edge,bounds:rect,range:4}).length<61);
 assert.equal(jumpPlacementCells({ship,bounds,range:4,points:[{...ship,status:'forming'}]}).length,60);
});

import {jumpFacingHandles,pickJumpWorld} from '../src/jump-placement-ui.mjs';
import {hexWorld} from '../shared/map-camera.mjs';
test('map picking resolves axial centre and all six physical entry sides; invalid/disabled clicks do nothing',()=>{
 const chosen={q:10,r:15},cells=jumpPlacementCells({ship:chosen,bounds:MAP_PRESETS.standard,range:4});const picker={cells,chosen};
 for(const point of cells){const w=hexWorld(point.q,point.r);assert.deepEqual(pickJumpWorld(picker,w.x,w.z),{point});}
 for(const h of jumpFacingHandles(chosen))assert.deepEqual(pickJumpWorld(picker,h.x,h.z),{facing:h.facing});
 const outside=hexWorld(15,15);assert.equal(pickJumpWorld(picker,outside.x,outside.z),null);const w=hexWorld(10,15);assert.equal(pickJumpWorld({...picker,disabled:true},w.x,w.z),null);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {molecularSlicerCharge,planMolecularSlicer,vortexDisruption} from '../shared/shadow-weapon-rules.mjs';
// Original Shadow Cruiser v2: 2E/SF printed weapon card.
const profiles=[{turns:1,dice:8,constant:12},{turns:2,dice:12,constant:24},{turns:3,dice:16,constant:36}];
test('Shadow Cruiser slicer starts fully charged, charges over time, and may fire only once per turn',()=>{
 assert.equal(molecularSlicerCharge({turn:1,profiles}).dice,16);assert.equal(molecularSlicerCharge({turn:5,lastFiredTurn:4,profiles}).dice,8);assert.equal(molecularSlicerCharge({turn:5,lastFiredTurn:5,profiles}),null);
});
test('slicer splitting conserves dice and constant damage; defence is first and not degraded',()=>{
 const args={turn:1,profiles,eligibleTarget:()=>true,defence:[{targetId:'missile',dice:2,constant:6}],offence:[{targetId:'ship',dice:8,constant:20},{targetId:'fighter',fighterSlot:2,dice:6,constant:10}]};
 const r=planMolecularSlicer(args);assert.equal(r.defence[0].intercept,-6);assert.deepEqual(r.offence.map(x=>x.toHitModifier),[-1,-2]);assert.equal(r.offence[0].rakeSize,15);assert.equal(r.offence[0].interceptable,false);assert.equal(r.offence[0].adaptiveMolecularArmourApplies,true);assert.deepEqual(r.unspent,{dice:0,constant:0});
 assert.throws(()=>planMolecularSlicer({...args,light:true}),/Invalid slicer/);
 assert.throws(()=>planMolecularSlicer({...args,offence:[{targetId:'ship',dice:16}]}),/budget/);
 assert.throws(()=>planMolecularSlicer({...args,eligibleTarget:()=>false}),/arc/);
});
test('vortex hit collapses the open point; advanced drive escape follows the printed example',()=>{
 const args={baseToHit:20,range:4,roll:11,pointOpen:true,inArc:true,occupants:[{id:'vorlon',advancedEscape:true,distanceMoved:6,escapeRoll:11},{id:'younger',advancedEscape:false,distanceMoved:0}]};
 const r=vortexDisruption(args);assert.equal(r.threshold,16);assert.equal(r.collapse,true);assert.deepEqual(r.occupants,[{id:'vorlon',required:11,outcome:'escaped'},{id:'younger',outcome:'destroyed'}]);
 assert.equal(vortexDisruption({...args,roll:17}).collapse,false);assert.equal(vortexDisruption({...args,baseToHit:24}).threshold,20);assert.throws(()=>vortexDisruption({...args,pointOpen:false}),/open jump point/);
});

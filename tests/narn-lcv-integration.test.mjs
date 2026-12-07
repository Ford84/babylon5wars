import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {reviewedShipMechanic} from '../shared/ship-mechanic-registry.mjs';
import {isLightCombatVessel,validateLcvEW,validateLcvDriveAllocation,lcvCalledShotAllowed} from '../shared/lcv-rules.mjs';
import {newCondition,effectiveCondition,criticalChecksForShip,resolveShipCritical,finishShipTurn} from '../shared/ship-condition.mjs';
import {vorchanHitToken} from '../shared/vorchan-damage.mjs';
import {reactorOverloadAllowed} from '../shared/reactor-survival.mjs';
import {applyAgileOrientation} from '../shared/advanced-movement.mjs';
import {newStagedMovement} from '../shared/staged-movement.mjs';
import {validateVariantCounts} from '../shared/variant-deployment.mjs';
import {cargoHolds} from '../shared/cargo-rules.mjs';
const ids=[
 ['narn-dsharda-v1-2e-rp2',60,63,2,4,1,1],
 ['narn-dsharda-pulse-v1-2e-rp2',80,67,2,4,1,1],
 ['narn-dtarn-plasma-v4-2e-v4',175,80,5,8,2,1],
 ['narn-dtarn-escort-v4-2e-v4',200,85,5,8,2,1],
 ['narn-dtarn-pulse-v4-2e-v4',225,81,5,8,2,1],
 ['narn-dtarn-attack-v4-2e-v4',225,85,5,8,2,1],
 ['narn-privateer-lshon-v1-2e-rp2',120,58,3,4,1,1],
 ['narn-privateer-lshon-pulse-v1-2e-rp2',150,63,3,4,1,1]
];
for(const [id,cp,boxes,ew,thrust,pivot,roll] of ids)test('Source-reviewed LCV integration: '+id,()=>{
 const h=hullProfile(id);assert.ok(h?.selectable&&h.automaticCombatReady);assert.ok(validateShipRecord(h).valid);assert.equal(isLightCombatVessel(h),true);
 assert.equal(h.combatPoints,cp);assert.equal(h.damageDiagram.totalBoxes,boxes);assert.equal(h.agile,true);assert.equal(h.atmosphericCapable,true);
 assert.deepEqual(Object.keys(h.hitCharts),['primary']);assert.deepEqual(Object.keys(h.hitLocationOverrides),['primary']);
 assert.ok(h.sourceMechanics.every(m=>reviewedShipMechanic(m.id)));
 assert.equal(h.scs.systems.filter(s=>['drive','control','reactor','structure'].includes(s.kind)).length,4);
 assert.ok(!h.scs.systems.some(s=>['sensor','command','engine','thruster','hangar'].includes(s.kind)));
 for(let n=1;n<=20;n++){
  const hits=['forward','aft','port','starboard'].map(incoming=>vorchanHitToken({incoming,locationRoll:n,libraryId:id}));
  for(const hit of hits.slice(1)){assert.equal(hit.token,hits[0].token);assert.deepEqual(hit.candidates,hits[0].candidates);}
 }
 const trial={libraryId:id,condition:newCondition(id)};
 const e=effectiveCondition(trial,1);assert.equal(e.sensorStrength,ew);assert.equal(e.freeThrust,thrust);assert.equal(e.hangarCapacity,0);
 assert.equal(validateLcvEW({available:ew,offensive:{enemy:Math.max(0,ew-2)},defensive:Math.min(ew,2)}),true);
 if(ew>2)assert.throws(()=>validateLcvEW({available:ew,offensive:{},defensive:ew}));
 assert.equal(validateLcvDriveAllocation(h,{drive:2},2),true);assert.throws(()=>validateLcvDriveAllocation(h,{fake:2},2));
 const move=newStagedMovement({q:10,r:10,facing:0,speed:1});
 const p=applyAgileOrientation(move,{type:'agile-pivot',direction:1,steps:1,thrusterPair:'forward-port'},h,1,thrust);
 assert.equal(p.thrustSpent,pivot);assert.equal(p.facing,1);assert.equal(p.motionFacing,0);
 assert.equal(applyAgileOrientation(move,{type:'agile-roll'},h,1,thrust).thrustSpent,roll);
 assert.equal(lcvCalledShotAllowed({kind:'weapon'}),true);assert.equal(lcvCalledShotAllowed({kind:'drive'}),false);
 trial.condition.damage.tracks.control.marked=1;
 trial.condition.damage.criticalCandidates=['control'];
 const [check]=criticalChecksForShip(trial,1);assert.equal(check.kind,'damage');
 const result=resolveShipCritical(trial,1,check,14);
 assert.equal(result.trial.condition.effects.sensorLoss,1);
 trial.condition.damage.tracks.control.marked=h.scs.systems.find(s=>s.id==='control').boxes;
 assert.equal(effectiveCondition(trial,1).sensorStrength,0);
 assert.equal(effectiveCondition(trial,1).commandDisabled,false);
 assert.equal(criticalChecksForShip(trial,1)[0].kind,'control-destroyed');
 const finished=finishShipTurn(trial,1,()=>1);assert.equal(finished.results.length,1);assert.equal(criticalChecksForShip(finished.trial,2).length,0);
 const drive={libraryId:id,condition:newCondition(id),movement:{turn:1,thrusterLedger:{drive:{rating:thrust,used:thrust+1}}}};
 assert.equal(criticalChecksForShip(drive,1).length,0);
 drive.condition.damage.tracks.drive.marked=h.scs.systems.find(s=>s.id==='drive').boxes;
 assert.equal(effectiveCondition(drive,1).freeThrust,0);
 const reactor={libraryId:id,condition:newCondition(id)};
 reactor.condition.damage.tracks.reactor.marked=h.scs.systems.find(s=>s.id==='reactor').boxes;
 assert.equal(effectiveCondition(reactor,1).shipDestroyed,false);assert.equal(effectiveCondition(reactor,1).powerOff,true);assert.equal(reactorOverloadAllowed(h),false);
 // The archived source geometry must remain identical to the new runtime data.
 const source=JSON.parse(readFileSync('ship-imports/'+id+'/ship.source.json','utf8'));
 assert.deepEqual(h.scs,source.scs);assert.deepEqual(h.weaponMounts,source.weaponMounts);assert.deepEqual(h.hitCharts.primary,source.hitCharts.primary);
});
test('DSharda retains native cargo hold and DTarn Rare limit counts the entire printed family',()=>{
 for(const [id] of ids.slice(0,2))assert.deepEqual(cargoHolds(hullProfile(id)).map(s=>[s.boxes,s.transferRate]),[[16,3]]);
 const [plasma,escort,pulse,attack]=ids.slice(2,6).map(([id])=>hullProfile(id));
 assert.equal(attack.deployment,'Rare');assert.equal(attack.variantOf,plasma.id);
 assert.equal(escort.variantOf,plasma.id);assert.equal(pulse.variantOf,plasma.id);
 assert.equal(validateVariantCounts([{record:attack,count:1}]),true);
 assert.throws(()=>validateVariantCounts([{record:attack,count:2},{record:escort,count:7}]),/Rare variant/);
 assert.equal(validateVariantCounts([{record:attack,count:2},{record:plasma,count:4},{record:pulse,count:4}]),true);
});

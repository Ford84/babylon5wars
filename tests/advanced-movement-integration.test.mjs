import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {applyAdvancedTurn,applyAgileOrientation,speedThrusterSection,validateSpeedThrusters,orientationEffects,skinDanceEligibility} from '../shared/advanced-movement.mjs';
import {thrusterCriticalEffects,resolveOverthrustCritical} from '../shared/thruster-criticals.mjs';
import {beginSustainedMovement,sampleSustainedMovement,finishSustainedMovement,movementSamples} from '../shared/sustained-movement-history.mjs';
import {verifiedSustainedConditions} from '../shared/advanced-fire-resolution.mjs';
import {newStagedMovement,stagedMove} from '../shared/staged-movement.mjs';
import {movementHeading} from '../shared/movement-rules.mjs';
const hull=JSON.parse(readFileSync(new URL('../ship-imports/white-star/ship.json',import.meta.url)));
const mount=hull.weaponMounts.find(m=>m.id==='laser_1');
const state=()=>({...newStagedMovement({q:4,r:4,facing:1,speed:7}),turn:2});
test('printed white star pivoted speed changes use actual side thruster IDs and 2 thrust per speed',()=>{
 const groups=Object.fromEntries(['forward','aft','port','starboard'].map(section=>[section,hull.scs.systems.filter(s=>s.kind==='thruster'&&s.section===section).map(s=>s.id)]));
 const old={...state(),facing:0,pivotActive:true};
 assert.equal(speedThrusterSection(old,1,hull),'port');
 assert.equal(validateSpeedThrusters({state:old,change:2,graviticDrive:hull.graviticDrive,accelCost:hull.accelerationCost,allocation:{port_thrust:4},groups}).cost,4);
 assert.throws(()=>validateSpeedThrusters({state:old,change:2,graviticDrive:true,accelCost:2,allocation:{aft_centre_thrust:4},groups}),/Ineligible/);
 assert.equal(speedThrusterSection({...old,rolled:true},1,hull),'starboard');
 assert.equal(speedThrusterSection(old,-1,hull),'starboard');
});
test('printed agile turn aligns or keeps offset at ordinary cost, snap turn has normal delay',()=>{
 const old={...state(),facing:3,pivotActive:true};
 const a=applyAdvancedTurn(old,{direction:1,steps:2},hull,12),b=applyAdvancedTurn(old,{direction:1,steps:2,retainPivot:true},hull,12);
 assert.deepEqual([a.facing,a.motionFacing,a.thrustSpent,a.turnDelayRemaining],[3,3,3,3]);
 assert.deepEqual([b.facing,b.motionFacing,b.thrustSpent,b.turnDelayRemaining],[5,3,3,3]);
 assert.equal(movementHeading(b),3);assert.equal(b.pivotActive,true);
 const snap=applyAdvancedTurn(state(),{direction:1,steps:3},hull,12);assert.equal(snap.thrustSpent,9);assert.equal(snap.turnDelayRemaining,3);
});
test('immediate pivot returning to travel clears pivot status but retains firing penalty',()=>{
 let s=applyAgileOrientation(state(),{type:'agile-pivot',direction:1,steps:1,thrusterPair:'forward-port'},hull,2,12);
 s=applyAgileOrientation(s,{type:'agile-pivot',direction:-1,steps:1,thrusterPair:'forward-starboard'},hull,2,12);
 assert.equal(s.pivotActive,false);assert.equal(orientationEffects(s,2).fireModifier,-3);
 s=applyAgileOrientation(s,{type:'agile-roll'},hull,2,12);assert.equal(orientationEffects(s,2).fireModifier,-6);assert.equal(s.thrustSpent,3);
 assert.equal(orientationEffects(s,3).fireModifier,0);
});
test('first gravitic efficiency critical ignored per outlet, later critical persists, combined still loses outlet',()=>{
 const first=thrusterCriticalEffects({total:25,graviticDrive:true});assert.equal(first.ignored,true);assert.equal(first.effects.outletFailures,1);assert.equal(first.effects.efficiencyLosses,0);
 const second=thrusterCriticalEffects({total:20,effects:JSON.parse(JSON.stringify(first.effects)),graviticDrive:true});assert.equal(second.effects.efficiencyLosses,1);assert.equal(second.ignored,false);
 const other=thrusterCriticalEffects({total:20,graviticDrive:true});assert.equal(other.effects.efficiencyLosses,0);
 assert.equal(thrusterCriticalEffects({total:20}).effects.efficiencyLosses,1);
 const over=resolveOverthrustCritical({id:'port_thrust',used:6,rating:5,roll:20,graviticDrive:true});assert.equal(over.effects.efficiencyLosses,0);assert.equal(over.graviticEfficiencyIgnored,true);
});
function battle(){
 const source={id:'a',q:0,r:0,facing:1,private_state:{trial:{libraryId:hull.id,advancedSystems:{sustained:{laser_1:{active:{targetId:'b'}}}}}}};
 const target={id:'b',q:4,r:0,facing:4};const s={turn:4,ships:[source,target],approaches:{}};
 beginSustainedMovement(s,{lookup:()=>hull});
 return {s,source,target,record:()=>source.private_state.trial.advancedSystems.sustainedMovement.laser_1};
}
test('continuous arc history qualifies only after movement finishes',()=>{
 const {s,source,target,record}=battle();assert.equal(record().qualified,false);
 target.q=5;sampleSustainedMovement(s,target);source.q=1;sampleSustainedMovement(s,source);
 finishSustainedMovement(s);assert.equal(record().qualified,true);assert.equal(verifiedSustainedConditions({source,target,mount,turn:4}).movementQualified,true);
 assert.equal(verifiedSustainedConditions({source,target,mount,turn:5}).movementQualified,false);
});
test('first corrective manoeuvre after target moves out restores sustained arc',()=>{
 const {s,source,target,record}=battle();
 Object.assign(target,{q:0,r:4});sampleSustainedMovement(s,target);assert.equal(record().pendingRecovery,true);
 source.facing=2;sampleSustainedMovement(s,source);finishSustainedMovement(s);assert.equal(record().qualified,true);assert.equal(record().recovered,true);
});
test('leaving arc by own manoeuvre fails even if final facing is restored',()=>{
 const {s,source,record}=battle();source.facing=4;sampleSustainedMovement(s,source);source.facing=1;sampleSustainedMovement(s,source);finishSustainedMovement(s);assert.equal(record().qualified,false);assert.equal(record().failed,true);
});
test('delayed or self-restored target re-entry cannot be assumed quickest',()=>{
 for(const self of [false,true]){
  const {s,source,target,record}=battle();Object.assign(target,{q:0,r:4});sampleSustainedMovement(s,target);
  if(self){Object.assign(target,{q:4,r:0});sampleSustainedMovement(s,target);}
  else{source.q=1;sampleSustainedMovement(s,source);source.facing=2;sampleSustainedMovement(s,source);}
  finishSustainedMovement(s);assert.equal(record().qualified,false);
 }
});
test('intermediate path samples include every traversed hex and do not duplicate end',()=>{
 const old=state(),before={id:'a',q:old.q,r:old.r,facing:old.facing,speed:old.speed,private_state:{trial:{movement:{state:old}}}};
 const next=stagedMove(old,{type:'advance',hexes:3},{availableThrust:12,accelCost:2});
 const r={movement:next,nextShip:{q:next.q,r:next.r,facing:next.facing,speed:next.speed},nextPrivateState:{trial:{movement:{state:next}}}};
 const points=movementSamples(before,r);assert.deepEqual(points.map(x=>[x.q,x.r]),[[5,4],[6,4],[7,4]]);
});
test('same hex uses last distinct position, broken LOS or withdrawn target disqualifies',()=>{
 const {s,source,target,record}=battle();
 target.q=0;sampleSustainedMovement(s,target);finishSustainedMovement(s);assert.equal(record().qualified,true);
 assert.equal(verifiedSustainedConditions({source,target,mount,turn:4}).inArc,true);
 target.withdrawn=true;finishSustainedMovement(s);assert.equal(record().qualified,false);
 const b=battle();b.s.blockingHexes=[{q:2,r:0}];sampleSustainedMovement(b.s,b.target);finishSustainedMovement(b.s);assert.equal(b.record().qualified,false);
});
test('no enormous registered target should be silently treated as skin dance eligible',()=>{
 assert.equal(skinDanceEligibility({dancer:{class:'medium',agile:true,speed:3,q:0,r:0,remaining:0,facing:1},target:{class:'capital',speed:1,q:0,r:0,facing:1,movementComplete:true}}).eligible,false);
});

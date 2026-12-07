import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile,setClientBattleHulls} from '../shared/hull-registry.mjs';
import {newCondition,effectiveCondition,criticalChecksForShip,resolveShipCritical,projectTrial} from '../shared/ship-condition.mjs';
import {initialVorchanDamage,vorchanHitToken,applyVorchanStandardVolley} from '../shared/vorchan-damage.mjs';
import {piercingSections} from '../shared/beam-damage.mjs';
import {validateLcvEW,validateLcvDriveAllocation} from '../shared/lcv-rules.mjs';
import {jumpDeactivationStatus} from '../shared/jump-power.mjs';
import {reactorOverloadAllowed} from '../shared/reactor-survival.mjs';
import {podLimit,podAttachment} from '../shared/boarding-rules.mjs';
import {validateManoeuvreThrusters} from '../shared/manoeuvre-thrusters.mjs';
const parent=hullProfile('minbari-neshatan-v2-2e-sf');
const system=(id,kind,boxes,armour,iconValue)=>({id,kind,section:'primary',boxes,armour,verified:true,...(iconValue?{iconValue}:{})});
// Blue Dwarf printed combined system values; synthetic geometry-free runtime fixture.
const h={...parent,id:'custom-test:stage10-lcv',class:'light_combat',sensorStrength:8,extraPower:1,agile:true,graviticDrive:true,voluntaryJumpShutdown:true,hangar:{fighters:0,shuttles:0},shuttles:0,weaponMounts:[],weapons:[],scs:{sections:['primary'],systems:[system('primary_structure','structure',32,4),system('control','control',9,4,8),system('drive','drive',10,4,9),system('reactor','reactor',9,4),system('jump_aft_centre','jump-engine',8,4)]},hitCharts:{primary:[[1,14,'primary_structure'],[15,17,'drive'],[18,19,'reactor'],[20,20,'control']]},hitLocationOverrides:{primary:{primary_structure:['primary_structure'],drive:['drive'],reactor:['reactor'],control:['control']}}};
setClientBattleHulls([h]);
const fresh=()=>({libraryId:h.id,condition:newCondition(h.id)});
test('every incoming aspect uses one chart with no extra roll; piercing has one section',()=>{
 for(const incoming of ['forward','aft','port','starboard']){
  const hit=vorchanHitToken({incoming,locationRoll:20,libraryId:h.id});
  assert.deepEqual(hit,{requiresChoice:false,section:'primary',token:'control',candidates:['control']});
  const r=applyVorchanStandardVolley({state:initialVorchanDamage(h.id),damage:6,incoming,locationRoll:20});
  assert.equal(r.state.tracks.control.marked,2);
  assert.deepEqual(piercingSections(h.id,incoming),['primary']);
 }
});
test('combined control damage uses sensor table; destruction triggers one command check without automatic command disable',()=>{
 const t=fresh();assert.equal(effectiveCondition(t,1).sensorStrength,8);
 t.condition.damage.tracks.control.marked=1;t.condition.damage.criticalCandidates=['control'];
 const c=criticalChecksForShip(t,1);assert.equal(c[0].kind,'damage');
 assert.equal(resolveShipCritical(t,1,c[0],15).trial.condition.effects.sensorLoss,1);
 t.condition.damage.tracks.control.marked=9;
 const e=effectiveCondition(t,1);assert.equal(e.sensorStrength,0);assert.equal(e.commandDisabled,false);
 const d=criticalChecksForShip(t,1);assert.equal(d.length,1);assert.equal(d[0].kind,'control-destroyed');
 assert.equal(resolveShipCritical(t,1,d[0],1).trial.condition.effects.initiativeLoss,1);
});
test('combined drive provides actual rating, stops when destroyed and accepts manoeuvre allocations without directional restrictions',()=>{
 const t=fresh();assert.equal(effectiveCondition(t,1).freeThrust,9);
 assert.equal(validateManoeuvreThrusters({action:{type:'turn'},oldState:{speed:4},cost:3,allocation:{drive:3},libraryId:h.id}),true);
 assert.throws(()=>validateLcvDriveAllocation(h,{port_thrust:3},3));
 t.condition.damage.tracks.drive.marked=10;
 assert.equal(effectiveCondition(t,1).freeThrust,0);assert.equal(projectTrial(t,1).verifiedEngineThrustLoss,9);
});
test('LCV EW limit, reactor survival and source-specific jump shutoff',()=>{
 assert.equal(validateLcvEW({available:8,offensive:{enemy:6},defensive:2}),true);
 assert.throws(()=>validateLcvEW({available:8,offensive:{enemy:5},defensive:3}));
 const t=fresh();assert.equal(jumpDeactivationStatus(h,t).allowed,true);assert.equal(jumpDeactivationStatus({...h,voluntaryJumpShutdown:undefined},t).allowed,false);
 t.condition.damage.tracks.reactor.marked=9;const e=effectiveCondition(t,1);
 assert.equal(e.shipDestroyed,false);assert.equal(e.powerOff,true);assert.equal(reactorOverloadAllowed(h),false);assert.equal(podLimit(h),0);const pod={status:'deployed',q:0,r:0,speed:0,thrust:6};const target={class:h.class,q:0,r:0,speed:0};assert.equal(podAttachment({pod,target,turn:2,section:'primary',attachedCount:0}).eligible,true);assert.equal(podAttachment({pod,target,turn:2,section:'primary',attachedCount:1}).eligible,false);
});

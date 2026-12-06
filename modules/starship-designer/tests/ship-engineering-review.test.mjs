import test from 'node:test';
import assert from 'node:assert/strict';
import {newDraft,materialiseDraft,designerBases,weaponTemplates,systemTemplates} from '../design/ship-designer.mjs';
import {engineeringReview} from '../engineering/ship-engineering-review.mjs';
import {fixedSystemPower,calculateReactorBudget} from '../../../shared/advanced-ship-state.mjs';
import {extraEWCost} from '../../../shared/preturn.mjs';
const fresh=()=>newDraft('centauri-primus-v3-2e-sf');
const report=(draft=fresh(),scenario={})=>engineeringReview({...materialiseDraft(draft),draft,scenario});
test('all 33 reconciled references retain printed surplus, not absolute output',()=>{
 for(const b of designerBases()){
  const d=newDraft(b.id),r=report(d);
  assert.equal(r.power.demandDelta,0,b.id);assert.equal(r.power.requiredReactorIncrease,0,b.id);
  assert.equal(r.power.unchangedReactorSurplus,r.power.referenceSurplus,b.id);assert.equal(r.approved,false);
 }
});
test('adding and removing mounts changes recoverable demand once',()=>{
 const d=fresh(),t=weaponTemplates().find(w=>w.weaponId==='twin-array');
 d.operations.push({type:'add-mount',templateId:t.id,section:'forward'});
 const {design,base}=materialiseDraft(d),p=fixedSystemPower(design).draft_mount_0,r=report(d);
 assert.ok(p>0);assert.equal(r.power.demandDelta,p);assert.equal(r.power.unchangedReactorSurplus,base.extraPower-p);
 assert.equal(r.power.requiredReactorIncrease,p);assert.ok(r.checks.some(x=>x.code==='surplus-reconciliation'));
 assert.ok(r.checks.some(x=>x.code==='missing-arc'));
 d.operations.push({type:'remove-system',id:'draft_mount_0'});
 assert.equal(report(d).power.demandDelta,0);
});
test('scenario matches authoritative intact reactor budget without mutating draft',()=>{
 const d=fresh(),before=JSON.stringify(d),{design}=materialiseDraft(d);
 const scenario={reactorIncrease:20,purchasedThrust:2,extraEW:1,dedicatedReserve:1,sustainedPower:1},r=report(d,scenario);
 const b=calculateReactorBudget({hull:{...design,extraPower:20,crewQuality:'standard'},purchasedThrust:2,ewPower:extraEWCost(design.sensorStrength,1),sustainedPower:1,tractorPower:1,allowShutdown:true});
 assert.deepEqual(r.power.budget,b);assert.equal(JSON.stringify(d),before);assert.equal(r.approved,false);
 assert.ok(report(d,{purchasedThrust:200}).power.scenarioError);
 assert.throws(()=>report(d,{reactorIncrease:-1}),/Invalid engineering/);
});
test('crew and official reactor bonus separated; dates and invalid purchases checked',()=>{
 const d=fresh();d.enhancements=[{rule:'elite_crew'},{rule:'improved_reactor'}];
 let r=report(d);assert.equal(r.power.crewBonus,2);assert.equal(r.power.reactorBonus,3);assert.equal(r.power.scenarioSurplus,5);
 d.year=2229;r=report(d);assert.equal(r.power.reactorBonus,0);assert.ok(r.checks.some(x=>x.code==='enhancement-ineligible'));
 assert.ok(report(fresh(),{deactivated:['jump_aft_centre']}).power.scenarioError);
 assert.ok(report(fresh(),{deactivated:['sensors'],extraEW:1}).power.scenarioError);
});
test('reactor boxes do not imply output; sensor ratings need review',()=>{
 const d=fresh(),{design}=materialiseDraft(d),s=design.scs.systems.find(s=>s.kind==='reactor');
 d.operations.push({type:'edit-system',id:s.id,field:'boxes',value:s.boxes+2},{type:'edit-system',id:'sensors',field:'iconValue',value:11});
 const r=report(d);assert.equal(r.power.demandDelta,0);assert.ok(r.checks.some(x=>x.code==='reactor-durability'));assert.ok(r.checks.some(x=>x.code==='unquantified-core-change'));
});
test('hangar capacity, fighter compatibility and service dates checked',()=>{
 const d=fresh();d.fighters=[{id:'centauri-sentri-v3-2e-sf',count:12}];let r=report(d);
 assert.equal(r.hangar.fighterCount,12);assert.equal(r.hangar.fighterCapacity,12);
 d.fighters[0].count=13;r=report(d);assert.ok(r.checks.some(x=>x.code==='fighter-capacity'));
 d.fighters=[{id:'centauri-rutarian-v2-2e-sf',count:6}];d.year=2200;r=report(d);assert.ok(r.checks.some(x=>x.code==='hull-before-service'));assert.ok(r.checks.some(x=>x.code==='fighter-before-service'||x.code==='fighter-incompatible'));
});
test('physical geometry and draft combat coverage report blockers',()=>{
 const d=fresh(),{design}=materialiseDraft(d),ids=design.scs.systems.slice(0,2).map(s=>s.id);
 d.layout=ids.map(id=>({id,x:50,y:50,columns:1}));
 const r=report(d);assert.ok(r.checks.some(x=>x.code==='overlapping-tracks'));assert.equal(r.status,'blocked');
 assert.equal(r.approved,false);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {WORTHUS_ID,WORTHUS_SHA,WORTHUS_POWER_POLICY,baseSystemSections,baseOverflowSection,worthusCellPolygon,validateWorthusLayout} from '../shared/worthus-layout.mjs';
import {basePowerNetwork,baseSections,validateStarbaseLayout,baseCalledShot,baseCalledSystemLocation,destroyBaseSection,reconcileBaseReactorDestruction,systemDamageCapacity,weightedDamageMarkers,basePiercingSections} from '../shared/starbase-rules.mjs';
import {initialVorchanDamage,applyVorchanStandardVolley,vorchanPostTurnStructureLoss,damageSystemCandidates,applyFlashSystem} from '../shared/vorchan-damage.mjs';
import {generalSystemPower,calculateReactorBudget,passivePowerChoices,aiSectionReactorShutdown} from '../shared/advanced-ship-state.mjs';
import {newCondition,effectiveCondition} from '../shared/ship-condition.mjs';
import {hangarBayStates} from '../shared/hangar-bays.mjs';
import {scsDamageMarkers} from '../shared/scs-markers.mjs';
import {shipCapabilityReport} from '../scripts/ship-capability-report.mjs';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {baseCalledShotOptions} from '../shared/weapon-targeting.mjs';
const h=getBuiltinShip(WORTHUS_ID),raw=JSON.parse(readFileSync('ship-imports/'+WORTHUS_ID+'/ship.json','utf8'));
const sys=id=>h.scs.systems.find(s=>s.id===id),damage=()=>initialVorchanDamage(h.id),power=()=>generalSystemPower(h);
const plan=(d=damage(),params={})=>basePowerNetwork({hull:h,damage:d,systemPower:power(),...params});
const mark=(d,id,n=systemDamageCapacity(h,sys(id)))=>{d.tracks[id].marked=n;return d;};
test('exact registered WCR source retains four facing charts, shared arcs and 72 true polygons',()=>{
 assert.ok(h.selectable&&h.automaticCombatReady);assert.equal(h.source.sha256,WORTHUS_SHA);assert.equal(validateWorthusLayout(h),true);assert.equal(validateStarbaseLayout(h),true);
 assert.deepEqual(baseSections(h),['forward','port','starboard','aft','primary']);assert.equal(h.scs.systems.length,51);assert.equal(h.scs.systems.reduce((n,s)=>n+systemDamageCapacity(h,s),0),1056);assert.equal(h.weaponMounts.length,28);assert.deepEqual(basePiercingSections(h,'forward').sections,['forward','primary','aft']);
 const shared=h.scs.systems.filter(s=>baseSystemSections(h,s).length===2);assert.equal(shared.length,16);assert.equal(shared.reduce((n,s)=>n+s.boxes,0),72);
 for(const s of shared)for(const b of s.damageBoxes){assert.equal(worthusCellPolygon(h,b).length,4);}
 const altered=structuredClone(raw);altered.sourceMechanics.find(m=>m.id==='worthus-shared-sections').printedData.attachedSectionsBySystem.weapon_1=['forward','aft'];assert.throws(()=>validateWorthusLayout(altered),/shared system/);
 const noPolicy=structuredClone(raw);delete noPolicy.sourceMechanics.find(m=>m.id==='worthus-shared-sections').printedData.implementationPowerPolicy;assert.ok(shipCapabilityReport(noPolicy,{existing:HULL_PROFILES}).activation.blockers.some(x=>x.path==='baseNetwork'));
});
test('normal and called hits use the same shared physical track from either side',()=>{
 assert.deepEqual(damageSystemCandidates('imperial_laser','forward',h.id),['weapon_1','weapon_2']);assert.deepEqual(damageSystemCandidates('imperial_laser','port',h.id),['weapon_1','weapon_3']);
 for(const [section,bearing] of [['forward',330],['port',300]]){assert.equal(baseCalledShot(h,bearing,section,'weapon_1').hitModifier,-16);const loc=baseCalledSystemLocation(h,damage(),{section,systemId:'weapon_1'});assert.equal(loc.section,section);assert.equal(loc.systemId,'weapon_1');}
 assert.throws(()=>baseCalledShot(h,150,'aft','weapon_1'),/selected section/);
 let d=damage();for(const sec of ['forward','port']){const r=applyVorchanStandardVolley({state:d,damage:6,incoming:sec,forcedChart:sec,locationRoll:1,systemChoice:'weapon_1'});assert.equal(r.requiresChoice,false);assert.equal(r.hit.systemId,'weapon_1');d=r.state;}assert.equal(d.tracks.weapon_1.marked,2);
});
test('shared-system overkill follows selected facing structure; destroyed side routes to primary',()=>{
 for(const sec of ['forward','port']){
  const d=mark(damage(),'weapon_1',7);const r=applyVorchanStandardVolley({state:d,damage:14,incoming:sec,forcedChart:sec,locationRoll:1,systemChoice:'weapon_1',armourBypass:true});assert.equal(r.state.tracks.weapon_1.marked,8);assert.equal(r.state.tracks[sec+'_structure'].marked,13);assert.equal(r.state.tracks.primary_structure.marked,0);assert.equal(r.state.tracks[(sec==='port'?'forward':'port')+'_structure'].marked,0);
 }
 const d=destroyBaseSection(h,damage(),'forward');const r=applyVorchanStandardVolley({state:d,damage:10,incoming:'forward',forcedChart:'forward',locationRoll:1,primaryRoll:1,armourBypass:true});assert.equal(r.state.tracks.primary_structure.marked,10);assert.equal(r.state.tracks.weapon_1.marked,0);
 assert.throws(()=>baseOverflowSection(h,sys('weapon_1'),'aft'),/selected facing/);
});
test('one side lost preserves shared gun and fighter bay; two lost destroys exactly their common group',()=>{
 let d=destroyBaseSection(h,damage(),'forward');assert.equal(d.tracks.weapon_1.marked,0);assert.equal(d.tracks.hangar_forward_port.marked,0);assert.equal(d.shipDestroyed,false);
 assert.equal(hangarBayStates(h,{condition:{damage:d,effects:{}}}).find(b=>b.systemId==='hangar_forward_port').capacity,6);
 d=destroyBaseSection(h,d,'port');assert.equal(d.tracks.weapon_1.marked,8);assert.equal(d.tracks.hangar_forward_port.marked,6);assert.equal(d.tracks.weapon_2.marked,0);assert.equal(d.tracks.weapon_3.marked,0);assert.equal(d.shipDestroyed,false);
 assert.equal(hangarBayStates(h,{condition:{damage:d,effects:{}}},{destroyedSystems:['hangar_forward_port']}).find(b=>b.systemId==='hangar_forward_port').capacity,0);
 assert.equal(destroyBaseSection(h,d,'primary').shipDestroyed,true);
 const post=damage();mark(post,'forward_structure');post.destroyedSections=['forward'];let next=vorchanPostTurnStructureLoss(post);assert.equal(next.tracks.weapon_1.marked,0);mark(next,'port_structure');next.destroyedSections=['forward','port'];next=vorchanPostTurnStructureLoss(next);assert.equal(next.tracks.weapon_1.marked,8);
});
test('reactor destruction uses shared loss membership and power cannot transit an isolated side',()=>{
 let d=mark(damage(),'forward_reactor');d=reconcileBaseReactorDestruction(h,d);assert.equal(d.tracks.weapon_1.marked,0);assert.equal(d.tracks.weapon_7.marked,5);assert.equal(d.tracks.forward_structure.marked,108);assert.equal(d.shipDestroyed,false);let next=mark(d,'port_reactor');next=reconcileBaseReactorDestruction(h,next);assert.equal(next.tracks.weapon_1.marked,8);assert.equal(next.shipDestroyed,false);
 const n=plan();assert.equal(n.policy,WORTHUS_POWER_POLICY);assert.equal(n.valid,true);assert.deepEqual(n.sections.map(s=>s.normal),[13,13,13,13,26]);assert.equal(n.sections.reduce((t,s)=>t+s.supply,0),78);assert.equal(Object.values(n.allocations).flatMap(Object.values).reduce((a,b)=>a+b,0),78);
 const reactors=Object.fromEntries(['forward','port','starboard','aft'].map(sec=>[sec+'_reactor',{isolated:true}]));const isolation=plan(damage(),{reactors,deactivated:['weapon_1'],extraDemand:{primary:5}});assert.equal(isolation.valid,false);assert.ok(isolation.shortage>0);
 const damaged=plan(damage(),{reactors:{forward_reactor:{powerLoss:4}},deactivated:['weapon_7']});assert.equal(damaged.valid,true);
 const blocked=plan(damage(),{reactors:{forward_reactor:{powerLoss:10}},deactivated:['weapon_11','weapon_12','weapon_5']});assert.ok(blocked.shortage>0);
 const allLost=plan(next);assert.ok(allLost.shortage>0);assert.ok(!Object.hasOwn(allLost.allocations,'weapon_1'));
});
test('authoritative passive power shedding finds a valid plan after side reactor criticals',()=>{
 const condition=newCondition(h.id);condition.effects.baseReactors={forward_reactor:{powerLoss:10,isolated:true}};const trial={libraryId:h.id,condition};const p=passivePowerChoices(h,trial,1,[],0);assert.equal(p.shutdown,false);assert.ok(p.deactivated.length);const b=calculateReactorBudget({hull:h,baseTrial:trial,deactivated:p.deactivated});assert.equal(b.baseNetwork.valid,true);
});
test('all rotated cells carry exact vertex geometry into canonical damage markers',()=>{
 const d=damage();for(const s of h.scs.systems.filter(s=>baseSystemSections(h,s).length===2))mark(d,s.id);
 const markers=scsDamageMarkers(d,h.id);assert.equal(markers.length,72);assert.ok(markers.every(b=>JSON.stringify(b.polygon)===JSON.stringify(worthusCellPolygon(h,b))));
 const st=sys('forward_structure');assert.equal(weightedDamageMarkers(h,st,13).reduce((n,b)=>n+b.markedDamagePoints,0),13);
});

test('SA10.2D.5: shared reactor policy never receives independent AI shutdown orders',()=>{
 const condition=newCondition(h.id);
 condition.effects.baseReactors={forward_reactor:{powerLoss:10,isolated:true,containmentBreach:true}};
 condition.damage.tracks.forward_reactor.marked=1;
 const trial={libraryId:h.id,condition};
 const valuation=()=>{throw Error('Independent battery valuation used on shared reactor network');};
 for(const threatened of [true,false]){
  assert.deepEqual(aiSectionReactorShutdown(h,trial,[],threatened,valuation),[]);
  const p=passivePowerChoices(h,trial,1,[],0,threatened,valuation);
  assert.deepEqual(p.shutdownReactors??[],[]);
  assert.equal(p.shutdown,false);
  const network=plan(condition.damage,{reactors:condition.effects.baseReactors,deactivated:p.deactivated});
  assert.equal(network.policy,WORTHUS_POWER_POLICY);
  assert.equal(network.valid,true);
 }
 assert.throws(()=>plan(condition.damage,{shutdownReactors:['forward_reactor']}),/Independent shutdown unsupported/);
});

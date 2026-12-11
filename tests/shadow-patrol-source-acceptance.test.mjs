import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {shipWeapon} from '../shared/weapon-catalog.mjs';
import {setClientBattleHulls,hullProfile,HULL_PROFILES} from '../shared/hull-registry.mjs';
import {initialVorchanDamage,vorchanHitToken,applyVorchanStandardVolley,applyFlashSystem} from '../shared/vorchan-damage.mjs';
import {newCondition,projectTrial,effectiveCondition,resolveShipCritical} from '../shared/ship-condition.mjs';
import {phaseAvailability,startFullPhase,startHalfPhase,finishPhase} from '../shared/shadow-phasing.mjs';
import {shadowStage1Issues,assignBioDirections,bioDirectionGroups} from '../shared/shadow-stage1.mjs';
import {dimensionalHullAdmission} from '../shared/first-one-release-policy.mjs';
import {calculateReactorBudget} from '../shared/advanced-ship-state.mjs';
const source=JSON.parse(readFileSync(new URL('../ship-imports-pending/shadow-patrol-cruiser-v1-2e-wa/source-layout-review.json',import.meta.url)));
const id='custom-test:'+source.id;
const hull={...source,id,weapons:[shipWeapon('light-molecular-slicer-beam',1)]};
function scoped(fn){setClientBattleHulls([hull]);try{return fn()}finally{setClientBattleHulls([])}}
const trial=()=>({libraryId:id,condition:newCondition(id),jump:{readyTurn:1},powerAllocation:{turn:1,deactivated:[]},weaponReadiness:{slicer:{1:{lastFiredTurn:-2,lastActivatedTurn:-1}}},movement:{turn:1,engineThrustSpent:0,state:{started:false},thrusterLedger:{}}});
test('printed Patrol Cruiser, physical coordinates, canonical chart and admission',()=>scoped(()=>{
 assert.equal(HULL_PROFILES.some(h=>h.id===source.id),false);assert.equal(hullProfile(id),hull);assert.equal(hull.selectable,false);
 const cells=hull.scs.systems.flatMap(s=>s.damageBoxes);assert.equal(cells.length,180);assert.equal(new Set(cells.map(c=>JSON.stringify(c.rect))).size,180);
 for(const c of cells)assert.ok(Math.abs(c.rect[2]-c.rect[0]-6.75)<.002&&Math.abs(c.rect[3]-c.rect[1]-6.75)<.002);
 for(const side of ['port','starboard'])assert.equal(hull.shadowEquipment.segments.filter(t=>t.side===side).reduce((n,t)=>n+t.capacity,0),80);
 assert.deepEqual(shadowStage1Issues(hull),[]);
 assert.equal(vorchanHitToken({libraryId:id,incoming:'port',locationRoll:19}).choiceType,'shadowReroll');
 assert.deepEqual(vorchanHitToken({libraryId:id,incoming:'aft',locationRoll:20,shadowReroll:19}).candidates,['pilot']);
 assert.equal(dimensionalHullAdmission(hull).allowed,false);
}));
test('source Patrol Cruiser real damage port absorbs after armour, Flash overflow and pilot pain persist',()=>scoped(()=>{
 const state=initialVorchanDamage(id),args={state,turn:1,attackerId:'vorlon',incoming:'port',locationRoll:1,damage:14,weaponOrigin:'first-one'};
 const pending=applyVorchanStandardVolley(args);assert.equal(pending.netDamage,8);assert.ok(pending.choices.includes('segment:port_tendril_1'));
 const hit=applyVorchanStandardVolley({...args,diffuserJournal:['segment:port_tendril_1']});assert.equal(hit.state.tracks.primary_structure.marked,0);assert.equal(hit.state.specialist.diffusers.segments[0].stored,8);
 const flash=applyFlashSystem({state:hit.state,turn:1,attackerId:'vorlon',incoming:'port',systemId:'primary_structure',damage:16,weaponOrigin:'first-one',diffuserJournal:['segment:port_tendril_1']});assert.equal(flash.remaining,8);assert.equal(flash.state.tracks.primary_structure.marked,0);
 const pilot=applyVorchanStandardVolley({...args,damage:8,locationRoll:19,shadowReroll:20,diffuserJournal:['damage']});assert.equal(pilot.state.specialist.pilot.wounds,2);
}));
test('real Bio-Drives have 15 aggregate free thrust; N/A blocks purchase; half phasing reserves six',()=>scoped(()=>{
 const t=trial(),c=effectiveCondition(t,1);assert.equal(c.freeThrust,15);
 assert.throws(()=>calculateReactorBudget({hull,purchasedThrust:1}),/N\/A/);
 assert.deepEqual(bioDirectionGroups(assignBioDirections({ratings:c.thrusterRatings,allocation:{bio_1:2},requested:{bio_1:'aft'}})).aft,['bio_1']);
 const half=startHalfPhase(hull,t,1,['bio_1','bio_2'],c.thrusterRatings,c.freeThrust);
 assert.equal(effectiveCondition(half,1).freeThrust,9);assert.equal(effectiveCondition(half,1).fireModifier,-10);
 assert.equal(finishPhase(hull,half,1,{insideSolid:true}).destroyed,true);
}));
test('full phasing uses canonical diffuser condition and a penetrating drive hit is fatal',()=>scoped(()=>{
 const t=trial();assert.equal(phaseAvailability(hull,t,1).ready,true);
 const blocked=trial();blocked.condition.damage.specialist.diffusers.segments[0].destroyed=true;assert.equal(phaseAvailability(hull,blocked,1).ready,false);assert.equal(phaseAvailability(hull,blocked,1,{mode:'half'}).ready,true);
 const out=startFullPhase(hull,t,1,'out');assert.ok(out.powerAllocation.deactivated.includes('slicer'));
 const hit=applyVorchanStandardVolley({state:out.condition.damage,turn:1,attackerId:'vorlon',incoming:'port',locationRoll:18,damage:7,weaponOrigin:'first-one',diffuserJournal:['damage']});assert.equal(hit.state.shipDestroyed,true);
}));

import {beginSelfRepairTurn,selfRepairOptions,applySelfRepair} from '../shared/self-repair.mjs';
import {restoreCompletedCriticals} from '../shared/critical-repair.mjs';
import {diffuserOptions,dischargeDiffuser} from '../shared/shadow-equipment.mjs';
test('source Patrol repair restores diffuser rating criticals but never destroyed tendrils or pilot pain',()=>scoped(()=>{
 let t=trial();t.condition.damage.tracks.diffuser_port.marked=1;t=projectTrial(t,1);
 const result=resolveShipCritical(t,1,{systemId:'diffuser_port',kind:'damage',excess:0},20,null,['port_tendril_1']);
 t=result.trial;assert.equal(t.condition.repairCriticals?.length,1);const hit=t.condition.repairCriticals[0];
 const diff=()=>t.condition.damage.specialist.diffusers;
 assert.equal(diff().systems[0].dischargeRate,8);assert.equal(diff().segments[1].capacity,18);assert.equal(diff().segments[0].destroyed,true);
 const pain=structuredClone(t.condition.damage.specialist.pilot);
 t.condition=beginSelfRepairTurn(hull,t.condition,1);assert.equal(selfRepairOptions(hull,t.condition,1)[0].criticals.length,0);
 t.condition=beginSelfRepairTurn(hull,t.condition,2);
 t=projectTrial(restoreCompletedCriticals(t,{...structuredClone(t),condition:applySelfRepair(hull,t.condition,2,[{repairSystemId:'self_repair',criticalId:hit.id,points:1}])}),2);
 assert.equal(diff().systems[0].dischargeRate,10);assert.equal(diff().segments[1].capacity,20);assert.equal(diff().segments[0].destroyed,true);assert.deepEqual(t.condition.damage.specialist.pilot,pain);
 assert.equal(phaseAvailability(hull,t,2).ready,false);
}));
test('source Patrol destroyed diffuser cannot absorb or discharge until entirely restored',()=>scoped(()=>{
 let t=trial();t.condition.damage.tracks.diffuser_port.marked=17;t=projectTrial(t,1);
 t.condition=beginSelfRepairTurn(hull,t.condition,2);t.condition=applySelfRepair(hull,t.condition,2,[{repairSystemId:'self_repair',systemId:'diffuser_port',boxes:3}]);t=projectTrial(t,2);
 const d=t.condition.damage.specialist.diffusers;assert.equal(d.systems[0].marked,14);assert.equal(d.systems[0].repairLocked,true);
 assert.deepEqual(diffuserOptions(d,{turn:2,attackerId:'enemy',side:'port'}),[]);
 assert.throws(()=>dischargeDiffuser(d,{turn:2,systemId:'diffuser_port',orders:[]}));
 for(let turn=3;turn<=7;turn++){t.condition=beginSelfRepairTurn(hull,t.condition,turn);const n=Math.min(3,t.condition.damage.tracks.diffuser_port.marked);t.condition=applySelfRepair(hull,t.condition,turn,[{repairSystemId:'self_repair',systemId:'diffuser_port',boxes:n}]);t=projectTrial(t,turn);}
 assert.equal(t.condition.damage.tracks.diffuser_port.marked,0);assert.equal(t.condition.damage.specialist.diffusers.systems[0].repairLocked,undefined);
 assert.equal(diffuserOptions(t.condition.damage.specialist.diffusers,{turn:7,attackerId:'enemy',side:'port'}).length,6);
}));

import {validateShipSchema} from '../scripts/ship-import-schema.mjs';
import {shipCapabilityReport} from '../scripts/ship-capability-report.mjs';
import {reviewedShadowPatrolProfile} from '../shared/shadow-patrol-profile.mjs';
const draft=JSON.parse(readFileSync(new URL('../ship-imports-pending/shadow-patrol-cruiser-v1-2e-wa/source-import-draft.json',import.meta.url)));
test('source Patrol import accepts the printed N/A efficiency and canonical equipment but remains release-blocked',()=>{
 assert.deepEqual(validateShipSchema(draft).issues,[]);
 assert.equal(reviewedShadowPatrolProfile(draft),true);
 const report=shipCapabilityReport(draft,{existing:HULL_PROFILES});
 for(const path of ['faction','engineEfficiency','scs.systems.engine','scs.systems.command','jumpDelay','serviceYear','shadowPatrolProfile','ship.shadow','ship.shadowEquipment'])assert.ok(!report.activation.blockers.some(x=>x.path===path),JSON.stringify(report.activation.blockers));
 assert.ok(report.activation.blockers.some(x=>x.path==='shadowPatrolAcceptance'));
 assert.equal(HULL_PROFILES.some(h=>h.id===draft.id),false);
});
test('source Patrol importer cannot silently approve another hull or inconsistent diffuser state',()=>{
 const fake={...draft,id:'shadow-new-cruiser-v1-2e-wa'};
 assert.equal(validateShipSchema(fake).valid,false);
 assert.equal(reviewedShadowPatrolProfile(fake),false);
 const damaged=structuredClone(draft);damaged.shadowEquipment.segments[0].capacity++;
 assert.equal(reviewedShadowPatrolProfile(damaged),false);
 assert.ok(shipCapabilityReport(damaged,{existing:HULL_PROFILES}).activation.blockers.some(x=>x.path==='shadowPatrolProfile'));
});

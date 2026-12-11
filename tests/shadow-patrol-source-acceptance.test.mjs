import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {shipWeapon} from '../shared/weapon-catalog.mjs';
import {setClientBattleHulls,hullProfile,HULL_PROFILES} from '../shared/hull-registry.mjs';
import {initialVorchanDamage,vorchanHitToken,applyVorchanStandardVolley,applyFlashSystem} from '../shared/vorchan-damage.mjs';
import {newCondition,projectTrial,effectiveCondition} from '../shared/ship-condition.mjs';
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

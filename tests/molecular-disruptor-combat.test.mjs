import test from 'node:test';import assert from 'node:assert/strict';
import {hullProfile,setClientBattleHulls} from '../shared/hull-registry.mjs';
import {shipWeapon,weaponRecord} from '../shared/weapon-catalog.mjs';
import {queueStructureArmourLoss,applyDeferredStructureArmourLoss,facingStructure} from '../shared/deferred-structure-armour.mjs';
import {initialVorchanDamage,applyVorchanStandardVolley} from '../shared/vorchan-damage.mjs';
import {newCondition,finishCriticalUpkeep,finishShipTurn} from '../shared/ship-condition.mjs';
import {adjudicateVorchanShipTier} from '../shared/vorchan-tier-adjudicator.mjs';
const h=hullProfile('minbari-sharlin-v3-2e-sf'),weapon=weaponRecord('molecular-disruptor'),structure=h.scs.systems.find(s=>s.id==='forward_structure');
const queue=(state,attackId,extra={})=>queueStructureArmourLoss(state,{weapon,attackId,targetHull:h,incoming:'forward',...extra});
test('one loss per successful shot, no immediate erosion, idempotent replay, zero floor',()=>{
 const start=initialVorchanDamage(h.id);let state=queue(start,'one');state=queue(state,'one');state=queue(state,'two');assert.equal(state.pendingStructureArmourLoss.length,2);assert.deepEqual(state.armourLoss,start.armourLoss);assert.equal(start.pendingStructureArmourLoss,undefined);
 const result=applyDeferredStructureArmourLoss(state,h);assert.equal(result.state.armourLoss.forward_structure,Math.min(2,structure.armour));assert.equal(result.events.length,2);assert.equal(result.state.pendingStructureArmourLoss,undefined);
 assert.deepEqual(applyDeferredStructureArmourLoss(result.state,h),{state:result.state,events:[]});
 let exhausted={...start,armourLoss:{forward_structure:structure.armour}};exhausted=queue(exhausted,'third');assert.equal(applyDeferredStructureArmourLoss(exhausted,h).events[0].armourLost,0);
});
test('aspect uses physical structure, not hit location or overkill redirect; advanced armour and misses excluded',()=>{
 const start=initialVorchanDamage(h.id),tinashi=hullProfile('minbari-tinashi-v3-2e-sf');
 assert.equal(facingStructure(h,'port',270),'port_structure');assert.equal(facingStructure(tinashi,'port',300),'forward_structure');assert.equal(facingStructure(tinashi,'port',240),'aft_structure');assert.equal(facingStructure(tinashi,'port',270,'aft'),'aft_structure');
 assert.equal(queue(start,'miss',{hit:false}),start);assert.equal(queue(start,'advanced',{targetHull:{...h,advancedArmour:true}}),start);
 assert.equal(queue(start,'advanced-race',{targetHull:{...h,advancedArmour:true},sourceHull:{advancedRace:true}}).pendingStructureArmourLoss.length,1);
 let lost=queue(start,'lost');lost.tracks.forward_structure.marked=structure.boxes;assert.equal(applyDeferredStructureArmourLoss(lost,h).events.length,0);
});
test('critical upkeep consumes the pending loss even with no dice, guided and automatic agree',()=>{
 const n={libraryId:h.id,condition:newCondition(h.id)};n.condition.damage=queue(n.condition.damage,'hit');
 const a=finishCriticalUpkeep(n,3),b=finishShipTurn(n,3,()=>{throw Error('No critical dice required');}).trial;
 assert.deepEqual(a,b);assert.equal(a.condition.damage.armourLoss.forward_structure,1);assert.deepEqual(finishCriticalUpkeep(a,3),a);
});
test('same-turn raking adjudication queues once per shot and consumes armour only in upkeep',()=>{
 const src=structuredClone(h),id='custom-test:molecular-disruptor-fixture',mount=src.weaponMounts[0];src.id=id;src.weaponMounts=[{...mount,weaponId:weapon.id}];src.weapons=[shipWeapon(weapon.id,1)];
 setClientBattleHulls([src]);
 try{
 const shooter={id:'a',owner_id:'a',q:1,r:-1,facing:3,public_state:{libraryId:id},private_state:{trial:{libraryId:id,condition:newCondition(id)}}};
 const target={id:'b',owner_id:'b',q:0,r:0,facing:0,public_state:{libraryId:h.id},private_state:{trial:{libraryId:h.id,condition:newCondition(h.id)}}};
 const shots=[1,2].map(i=>({id:'hit'+i,shipId:'a',targetId:'b',mountId:mount.id,gun:1,order:i,mode:'Raking',hit:true,blockers:[],collateralAspect:{direction:'forward',relative:0}}));
 const roll=h.hitCharts.forward.find(x=>x[2]==='forward_structure'||x[2]==='side_structure')[0],dice=shots.map(a=>({attackId:a.id,damageDice:[5,5],subVolleys:Array.from({length:4},()=>({locationRoll:roll}))}));
 const r=adjudicateVorchanShipTier({ships:[shooter,target],attacks:shots,rollJournal:dice});
 assert.equal(r.complete,true);assert.equal(r.states.b.pendingStructureArmourLoss.length,2);assert.equal(r.states.b.armourLoss?.forward_structure??0,0);
 assert.ok(r.outcomes.every(o=>o.trace[0].currentArmour===structure.armour));assert.deepEqual(adjudicateVorchanShipTier({ships:[shooter,target],attacks:shots,rollJournal:dice}),r);
 assert.equal(applyDeferredStructureArmourLoss(r.states.b,h).state.armourLoss.forward_structure,2);
 }finally{setClientBattleHulls([]);}
});

import {initialiseBattle} from '../shared/battle-initialisation.mjs';
import {rateReadiness} from '../shared/weapon-rate-of-fire.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
test('four-turn Disruptor begins a battle fully charged and rearms in four turns',()=>{
 const src=structuredClone(h),id='custom-test:disruptor-charge-fixture',mount=src.weaponMounts[0];src.id=id;src.weaponMounts=[{...mount,weaponId:weapon.id}];src.weapons=[shipWeapon(weapon.id,1)];
 setClientBattleHulls([src]);try{
 const row=(id,owner,lib)=>({id,owner_id:owner,label:id,q:4,r:4,facing:0,speed:0,private_state:{trial:{...newVorchanTrialState(id,owner,4,4,0),libraryId:lib,shipDataRevision:hullProfile(lib).dataRevision}}});
 const s=initialiseBattle([row('a','a',id),row('b','b','centauri-vorchan-v3-2e-sf')],[{user_id:'a'},{user_id:'b'}]);const hist=s.ships[0].private_state.trial.weaponReadiness[mount.id][1];assert.equal(rateReadiness({weapon,history:hist,turn:1}).ready,true);
 const fired={...hist,lastFiredTurn:1};assert.equal(rateReadiness({weapon,history:fired,turn:4}).ready,false);assert.equal(rateReadiness({weapon,history:fired,turn:5}).ready,true);
 }finally{setClientBattleHulls([]);}
});

test('registered Tigara md_4 and md_5 reduce armour only at the critical step',()=>{
 const id='minbari-tigara-v2-2e-sf',src=hullProfile(id);
 assert.deepEqual(src.weapons.find(x=>x.id===weapon.id).modes,['Raking']);
 const shooter={id:'a',owner_id:'a',q:1,r:-1,facing:3,public_state:{libraryId:id},private_state:{trial:{libraryId:id,condition:newCondition(id)}}};
 const target={id:'b',owner_id:'b',q:0,r:0,facing:0,public_state:{libraryId:h.id},private_state:{trial:{libraryId:h.id,condition:newCondition(h.id)}}};
 const shots=['md_4','md_5'].map((mountId,i)=>({id:'tigara:'+mountId,shipId:'a',targetId:'b',mountId,gun:1,order:i+1,mode:'Raking',hit:true,blockers:[],collateralAspect:{direction:'forward',relative:0}}));
 const roll=h.hitCharts.forward.find(x=>x[2]==='forward_structure')[0],dice=shots.map(a=>({attackId:a.id,damageDice:[5,5],subVolleys:Array.from({length:4},()=>({locationRoll:roll}))}));
 const r=adjudicateVorchanShipTier({ships:[shooter,target],attacks:shots,rollJournal:dice});assert.equal(r.complete,true);
 assert.equal(r.states.b.pendingStructureArmourLoss.length,2);assert.equal(r.states.b.armourLoss?.forward_structure??0,0);
 assert.ok(r.outcomes.every(o=>o.trace[0].currentArmour===structure.armour));
 const trial={libraryId:h.id,condition:{...newCondition(h.id),damage:r.states.b}};
 assert.equal(finishCriticalUpkeep(trial,1).condition.damage.armourLoss.forward_structure,2);
});

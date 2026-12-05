import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile,setClientBattleHulls} from '../shared/hull-registry.mjs';
import {shipWeapon,weaponRecord} from '../shared/weapon-catalog.mjs';
import {newCondition,resolveShipCritical} from '../shared/ship-condition.mjs';
import {weaponCritical} from '../shared/vorchan-criticals.mjs';
import {beginGuidedCombat,advanceGuidedCombat} from '../shared/guided-combat.mjs';
import {adjudicateVorchanShipTier} from '../shared/vorchan-tier-adjudicator.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
const h=hullProfile('minbari-sharlin-v3-2e-sf'),id='custom-test:converter-fixture',weapon=weaponRecord('antimatter-converter');
function fixture(){
 const src=structuredClone(h),mount=src.weaponMounts[0];src.id=id;src.weaponMounts=[{...mount,weaponId:weapon.id}];src.weapons=[shipWeapon(weapon.id,1)];setClientBattleHulls([src]);return mount.id;
}
test('Antimatter critical table and state do not accumulate duplicate penalties',()=>{
 const mount=fixture();try{
 const c=(roll,marked)=>weaponCritical({libraryId:id,systemId:mount,roll,marked});
 assert.deepEqual(c(12,1).effects,[]);assert.deepEqual(c(13,1).effects,['antimatter_range_plus_3']);assert.deepEqual(c(18,1).effects,['antimatter_x_minus_2']);
 let trial={...newVorchanTrialState('a','p1',1,-1,3),libraryId:id,condition:newCondition(id)};
 trial.condition.damage.tracks[mount].marked=1;
 trial=resolveShipCritical(trial,1,{systemId:mount,kind:'weapon'},13).trial;
 trial=resolveShipCritical(trial,1,{systemId:mount,kind:'weapon'},18).trial;
 const repeated=resolveShipCritical(trial,2,{systemId:mount,kind:'weapon'},13);
 assert.deepEqual(repeated.result.effects,[]);
 assert.equal(repeated.trial.condition.effects.weapons[mount].antimatterRangeReduced,true);
 assert.equal(repeated.trial.condition.effects.weapons[mount].antimatterDamageReduced,true);
 }finally{setClientBattleHulls([]);}
});
test('guided Converter firing and replay agree without separate damage dice',()=>{
 const mount=fixture();try{
 const unit=(uid,owner,lib,q,r,facing,offensive={})=>({id:uid,owner_id:owner,q,r,facing,speed:0,public_state:{libraryId:lib},private_state:{trial:{...newVorchanTrialState(uid,owner,q,r,facing),libraryId:lib,condition:newCondition(lib),ewAllocation:{turn:1,offensive,defensive:0},weaponReadiness:uid==='a'?{[mount]:{1:{lastFiredTurn:-2,lastActivatedTurn:-2}}}:{}}}});
 const ships=[unit('a','p1',id,1,-1,3,{b:4}),unit('b','p2',h.id,0,0,0),unit('c','p1',h.id,0,0,0)];
 const shot={shipId:'a',targetId:'b',mountId:mount,gun:1,role:'offensive',order:1,mode:'Flash'};
 let s={turn:1,phase:'fire_resolution',journal:[],declarations:[{playerId:'p1',fire:{shots:[shot]}}],defences:[{playerId:'p2',defence:{assignments:[]},directions:{}}]};
 assert.equal(beginGuidedCombat(s,ships),true);
 let finalStates;const stages=[];
 for(let i=0;s.resolution&&i<100;i++){
 const r=s.resolution;stages.push(r.stage);
 if(r.stage==='flash_result')finalStates=structuredClone(r.states);
 const type=r.stage.endsWith('_roll')?'combat-roll':r.stage.endsWith('_result')?'combat-ok':'combat-choice';
 const location=h.hitCharts[r.flashPending?.chart??'forward'].find(x=>x[2]===(r.flashPending?.chart==='primary'?'primary_structure':'forward_structure'))?.[0]??1;
 advanceGuidedCombat(s,r.actorId,{type,stage:r.stage,attackId:r.attack.id,value:r.flashPending?.choices?.[0]??r.candidates[0]},()=>r.stage==='attack_roll'?10:location);
 s=JSON.parse(JSON.stringify(s));
 }
 assert.equal(s.resolution,null);assert.ok(stages.includes('flash_roll'));assert.ok(finalStates);assert.deepEqual(s.dice[0].damageDice,[]);
 const r=adjudicateVorchanShipTier({ships:s.fireSnapshot,attacks:s.attacks,rollJournal:s.dice,defenderChoices:s.choices,turn:1});
 assert.equal(r.complete,true);assert.deepEqual(r.states,finalStates);assert.ok(r.states.b.tracks.forward_structure.marked>0);
 }finally{setClientBattleHulls([]);}
});

test('registered Tigara mount ac_1 fires Flash and replays without separate damage dice',()=>{
 const mount='ac_1';try{
 const unit=(uid,owner,lib,q,r,facing,offensive={})=>({id:uid,owner_id:owner,q,r,facing,speed:0,public_state:{libraryId:lib},private_state:{trial:{...newVorchanTrialState(uid,owner,q,r,facing),libraryId:lib,condition:newCondition(lib),ewAllocation:{turn:1,offensive,defensive:0},weaponReadiness:uid==='a'?{[mount]:{1:{lastFiredTurn:-2,lastActivatedTurn:-2}}}:{}}}});
 const ships=[unit('a','p1','minbari-tigara-v2-2e-sf',1,-1,3,{b:4}),unit('b','p2',h.id,0,0,0),unit('c','p1',h.id,0,0,0)];
 const shot={shipId:'a',targetId:'b',mountId:mount,gun:1,role:'offensive',order:1,mode:'Flash'};
 let s={turn:1,phase:'fire_resolution',journal:[],declarations:[{playerId:'p1',fire:{shots:[shot]}}],defences:[{playerId:'p2',defence:{assignments:[]},directions:{}}]};
 assert.equal(beginGuidedCombat(s,ships),true);
 let finalStates;const stages=[];
 for(let i=0;s.resolution&&i<100;i++){
 const r=s.resolution;stages.push(r.stage);
 if(r.stage==='flash_result')finalStates=structuredClone(r.states);
 const type=r.stage.endsWith('_roll')?'combat-roll':r.stage.endsWith('_result')?'combat-ok':'combat-choice';
 const location=h.hitCharts[r.flashPending?.chart??'forward'].find(x=>x[2]===(r.flashPending?.chart==='primary'?'primary_structure':'forward_structure'))?.[0]??1;
 advanceGuidedCombat(s,r.actorId,{type,stage:r.stage,attackId:r.attack.id,value:r.flashPending?.choices?.[0]??r.candidates[0]},()=>r.stage==='attack_roll'?10:location);
 s=JSON.parse(JSON.stringify(s));
 }
 assert.equal(s.resolution,null);assert.ok(stages.includes('flash_roll'));assert.ok(finalStates);assert.deepEqual(s.dice[0].damageDice,[]);
 const r=adjudicateVorchanShipTier({ships:s.fireSnapshot,attacks:s.attacks,rollJournal:s.dice,defenderChoices:s.choices,turn:1});
 assert.equal(r.complete,true);assert.deepEqual(r.states,finalStates);assert.ok(r.states.b.tracks.forward_structure.marked>0);
 }finally{}
});

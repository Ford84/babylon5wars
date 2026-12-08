import test from 'node:test';
import assert from 'node:assert/strict';
import {weaponRecord} from '../shared/weapon-catalog.mjs';
import {requiresGuidedShipDamage} from '../shared/ship-damage-dice.mjs';
import {newSentriFlight} from '../shared/centauri-combat-data.mjs';
import {electroPulseUnitEligible,electroPulseCandidates,replayElectroPulseHit,applyBattleElectroPulseDropouts} from '../shared/electro-pulse-resolution.mjs';
import {adjudicateVorchanShipTier} from '../shared/vorchan-tier-adjudicator.mjs';
import {beginGuidedCombat,guidedCombatView,advanceGuidedCombat} from '../shared/guided-combat.mjs';
const fighter=()=>({...newSentriFlight(),id:'f',kind:'fighter-flight',owner_id:'b',status:'deployed',q:1,r:0,facing:0});
const shooter={id:'s',owner_id:'a',public_state:{libraryId:'minbari-tinashi-v3-2e-sf'},private_state:{trial:{libraryId:'minbari-tinashi-v3-2e-sf',condition:{damage:{tracks:{}},effects:{weapons:{ep_10:{damageLoss:2}}}}}}};
const a={id:'s:ep:1',shipId:'s',targetId:'f',mountId:'ep',gun:1,order:1,mode:'Special',hit:true,blockers:[]};
test('registered special card forces guided processing without conventional damage',()=>{
 assert.equal(weaponRecord('electro-pulse-gun').class,'Electromagnetic');
 assert.equal(requiresGuidedShipDamage(a),true);
 assert.equal(electroPulseUnitEligible(fighter()),true);
 assert.equal(electroPulseUnitEligible({kind:'ship'}),false);
});
test('guided queue chooses an individual fighter before rolling',()=>{
 const f=fighter(),s={turn:2,journal:[],declarations:[{playerId:'a',fire:{shots:[{...a,role:'offensive'}]}}]};
 assert.equal(beginGuidedCombat(s,[shooter,f]),true);
 assert.equal(guidedCombatView(s).stage,'ep_choice');
 assert.throws(()=>advanceGuidedCombat(s,'b',{type:'combat-choice',stage:'ep_choice',attackId:a.id,value:1},()=>1));
 assert.throws(()=>advanceGuidedCombat(s,'a',{type:'combat-choice',stage:'ep_choice',attackId:a.id,value:7},()=>1));
 advanceGuidedCombat(s,'a',{type:'combat-choice',stage:'ep_choice',attackId:a.id,value:2},()=>{throw Error('No dice yet');});
 assert.equal(s.resolution.stage,'attack_roll');assert.equal(s.dice[0].epSlot,2);
});
test('special tier journal replays effect without physical damage and defers dropout',()=>{
 const f=fighter();f.fighters[0].damage=10;f.fighters[0].destroyed=true;
 assert.deepEqual(electroPulseCandidates(f,f),[2,3,4,5,6]);
 const r=adjudicateVorchanShipTier({ships:[shooter,f],attacks:[{...a,mountId:'ep_10'}],rollJournal:[{attackId:a.id,epSlot:2,epCriticalRoll:3}],initialDamage:{s:{tracks:{}},f}});
 assert.equal(r.complete,true);assert.equal(r.epEffects.length,1);assert.equal(r.states.f.fighters[1].droppedOut,false);
 const s={turn:2,fighterFlights:[r.states.f],shuttles:[],electroPulseDropouts:{turn:2,shots:[],index:0,effects:r.epEffects,applied:false}},events=[];
 applyBattleElectroPulseDropouts(s,(_,type,event)=>events.push({type,event}));
 assert.equal(s.fighterFlights[0].fighters[1].droppedOut,true);assert.equal(s.fighterFlights[0].fighters[1].damage,0);
 applyBattleElectroPulseDropouts(s,()=>{throw Error('duplicate application');});assert.equal(events.length,1);
 assert.equal(replayElectroPulseHit({source:shooter,target:f,state:f,attack:{...a,mountId:'ep_10'},journal:{epSlot:2,epCriticalRoll:2}}).effect,false);
 assert.throws(()=>replayElectroPulseHit({source:shooter,target:f,state:f,attack:{...a,mountId:'ep_10'},journal:{epSlot:1,epCriticalRoll:6}}));
});

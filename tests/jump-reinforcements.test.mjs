import test from 'node:test';import assert from 'node:assert/strict';
import {createBattle,battleView,executeBattle,requiredActors} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {prepareReinforcementFormation,settleReinforcementClosure,deployArrivedReinforcements,arrivalBlocked,reinforcementOwners} from '../shared/jump-reinforcements.mjs';
import {entryOptions,settleJumpClosure} from '../shared/jump-operations.mjs';
import {effectiveCondition,newCondition} from '../shared/ship-condition.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {initialWeaponHistory} from '../shared/weapon-resolution.mjs';
import {vortexDisruptorOptions,validateVortexOrders,settleVortexOrders,finishVortexTransits} from '../shared/shadow-vortex-battle.mjs';
import {physicalMountArc} from '../shared/weapon-targeting.mjs';
import {advanceHex} from '../shared/movement-rules.mjs';
import {defaultCommand} from './fixtures/vorlon-heavy-fighter-guided.mjs';
const players=[{user_id:'p1'},{user_id:'p2'}],rows=()=>[['a','p1',3,10],['b','p2',15,10],['reserve','p1',5,5]].map(([id,owner_id,q,r])=>({id,owner_id,label:id,q,r,facing:1,speed:id==='reserve'?2:0,private_state:{trial:newVorchanTrialState(id,owner_id,q,r,1)}}));
const group={shipIds:['reserve'],generatorId:'reserve',arrivalTurn:2,q:10,r:16,facing:1,historical:true};
const make=(orders=[group])=>createBattle(rows(),players,'standard',{operations:true,scenario:{jumpReinforcements:orders}});
test('historical roster reserve forms on preceding turn, transits on arrival turn, deploys once next turn',()=>{
 let s=make();assert.equal(s.ships.length,2);assert.deepEqual(reinforcementOwners(s),['p1']);assert.equal(s.jumpReinforcements.ships[0].id,'reserve');assert.equal(battleView(s,'p2').ships.some(u=>u.id==='reserve'),false);
 const noDice=()=>{throw Error('Exact arrival must not roll scatter')};
 prepareReinforcementFormation(s,noDice);assert.equal(s.jumpPoints[0].status,'forming');assert.equal(s.jumpPoints[0].vortexRole,'exit');
 settleReinforcementClosure(s);settleJumpClosure(s);assert.equal(s.jumpPoints[0].status,'open');s.turn=2;
 s=JSON.parse(JSON.stringify(s));prepareReinforcementFormation(s,noDice);assert.equal(s.jumpReinforcements.groups[0].status,'transit');assert.equal(s.ships.length,2);assert.equal(entryOptions(s,s.ships[0]).length,0);
 finishVortexTransits(s);settleReinforcementClosure(s);assert.equal(s.jumpPoints[0].status,'closed');assert.equal(s.jumpReinforcements.groups[0].status,'arrived');assert.equal(s.ships.length,2);
 s.turn=3;deployArrivedReinforcements(s);deployArrivedReinforcements(s);const u=s.ships.find(u=>u.id==='reserve');assert.deepEqual([u.q,u.r,u.facing,u.speed],[10,16,1,2]);assert.equal(u.private_state.trial.jump.readyTurn,18);assert.deepEqual(u.private_state.trial.dimensionalArrivalPenalty,{turn:3,penalty:0});assert.equal(s.ships.length,3);assert.equal(s.jumpReinforcements.ships.length,0);
});
test('invalid setup rejects duplicate or enemy roster, unavailable generator, and an absent deployed side',()=>{
 for(const bad of [{...group,shipIds:['reserve','b']},{...group,shipIds:['reserve','reserve']},{...group,generatorId:'a'},{...group,shipIds:['a','reserve']},{...group,arrivalTurn:1}])assert.throws(()=>make([bad]),/reinforcement|Reinforcement|deployed|generator/);
});
test('scattered arrival preserves speed and applies next-turn initiative penalty',()=>{
 const s=make([{...group,historical:false}]),values=[3,2,2];prepareReinforcementFormation(s,sides=>{const v=values.shift();assert.ok(v<=sides);return v;});
 const actual=s.jumpReinforcements.groups[0].actual;assert.equal(actual.initiativePenalty,2);settleReinforcementClosure(s);s.turn=2;prepareReinforcementFormation(s,()=>1);settleReinforcementClosure(s);s.turn=3;deployArrivedReinforcements(s);const u=s.ships.find(u=>u.id==='reserve'),t=u.private_state.trial;assert.equal(t.dimensionalArrivalPenalty.penalty,2);assert.equal(effectiveCondition(t,4).initiativeModifier-effectiveCondition(t,3).initiativeModifier,2);
});
test('real battle advances through both scheduled formation and closure without reserve orders or targets',()=>{
 let s=make(),n=0,roll=0;const die=k=>++roll%k+1;
 while(s.turn<3&&s.status==='active'&&n++<350){const actor=requiredActors(s)[0];assert.ok(actor,s.phase);const action=defaultCommand(s,actor);s=executeBattle(s,actor,action,die);if(s.turn<3)assert.ok(!s.ships.some(u=>u.id==='reserve'));}
 assert.equal(s.turn,3);assert.ok(s.ships.some(u=>u.id==='reserve'));assert.equal(s.jumpReinforcements.groups[0].status,'deployed');
});
test('Disruptor targets incoming exit vortex, not reserve hull; a successful hit destroys ordinary arrivals',()=>{
 const s=make(),h=hullProfile('shadow-cruiser-v2-2e-sf'),shadow={id:'shadow',owner_id:'p2',q:12,r:12,facing:0,speed:0,public_state:{libraryId:h.id},private_state:{trial:{libraryId:h.id,condition:newCondition(h.id),powerAllocation:{turn:2,deactivated:[]},weaponReadiness:initialWeaponHistory(1,h.id)}}};
 const m=h.weaponMounts.find(m=>m.weaponId==='vortex-disruptor'),xy=Array.from({length:6},(_,i)=>advanceHex(shadow,i)).find(p=>physicalMountArc({shooter:shadow,target:p,arc:m.arc}).allowed);assert.ok(xy);
 shadow.private_state.trial.weaponReadiness[m.id][1]={lastFiredTurn:-3,lastActivatedTurn:-3};s.ships.push(shadow);s.jumpReinforcements.groups[0].desired={...xy,facing:1};
 prepareReinforcementFormation(s,()=>100);settleReinforcementClosure(s);s.turn=2;prepareReinforcementFormation(s,()=>1);
 const p=s.jumpPoints[0],o=vortexDisruptorOptions(s,shadow).find(x=>x.pointId===p.id);assert.ok(o);
 s.declarations=[{fire:{vortexOrders:validateVortexOrders(s,shadow,[{mountId:m.id,pointId:p.id}])}}];settleVortexOrders(s,()=>1);finishVortexTransits(s);settleReinforcementClosure(s);assert.equal(s.jumpReinforcements.groups[0].status,'destroyed');assert.deepEqual(s.jumpReinforcements.groups[0].losses,['reserve']);s.turn=3;deployArrivedReinforcements(s);assert.ok(!s.ships.some(u=>u.id==='reserve'));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {createBattle} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {hullProfile,HULL_PROFILES} from '../shared/hull-registry.mjs';
import {aiObservation} from '../shared/battle-ai.mjs';
import {shipAIRole,aiRolePreferences} from '../shared/battle-ai-roles.mjs';
import {aiVorlonPower,aiVorlonFire} from '../shared/battle-ai-vorlon.mjs';
import {aiHangarCommand,aiFighterMovement,aiFighterOrders} from '../shared/battle-ai-carrier.mjs';
import {prepareVorlonAllocation,settleVorlonMovement,capacitorCharge} from '../shared/vorlon-power.mjs';
import {prepareModernFire} from '../shared/vorlon-combat-bridge.mjs';
import {effectiveCondition} from '../shared/ship-condition.mjs';
import {newSentriFlight} from '../shared/centauri-combat-data.mjs';
import {newFighterMovement,moveFighter} from '../shared/small-craft-movement.mjs';
import {planFighterLaunches} from '../shared/partial-fighter-launch.mjs';
const players=[{user_id:'p1'},{user_id:'bot'}];
function battle(id){
 const rows=[{id:'a',owner_id:'p1',label:'Target',q:9,r:10,facing:4},{id:'b',owner_id:'bot',label:'AI',q:6,r:10,facing:1}].map(x=>{
  const libraryId=x.id==='b'?id:'centauri-vorchan-v3-2e-sf';
  return {...x,speed:0,private_state:{trial:{...newVorchanTrialState(x.id,x.owner_id,x.q,x.r,x.facing),libraryId,shipDataRevision:hullProfile(libraryId).dataRevision}}};
 });
 return createBattle(rows,players,'standard',{operations:id==='civilian-freedom-station-2258',combatFlow:'automatic',scenario:{vorlonStartingChargePolicy:'full'}});
}
test('role selection uses hull capabilities and printed functional roles',()=>{
 assert.equal(shipAIRole(hullProfile('centauri-primus-v3-2e-sf')),'battlecruiser');
 assert.equal(shipAIRole(hullProfile('vorlon-light-cruiser-v2-2e-sf')),'capacitor');
 const scout=HULL_PROFILES.find(h=>h.elint&&!h.powerModel);
 assert.ok(scout);assert.equal(shipAIRole(scout),'scout');
 const civilian=HULL_PROFILES.find(h=>h.faction==='Civilian'&&shipAIRole(h)==='civilian');assert.ok(civilian);assert.equal(shipAIRole(civilian),'civilian');
 const p=battle('centauri-primus-v3-2e-sf');
 assert.ok(aiRolePreferences(p.ships[1],1).offensiveFraction>.75);
});
test('Vorlon AI keeps weapons powered and pays only legal modern fire orders',()=>{
 const s=battle('vorlon-light-cruiser-v2-2e-sf'),ship=s.ships[1],h=hullProfile(ship.private_state.trial.libraryId),t=ship.private_state.trial;
 const o=aiObservation(s,'bot',ship,'power');
 const cmd=aiVorlonPower(o,{type:'power',shutdown:true});
 assert.equal(cmd.shutdown,false);
 const prep=prepareVorlonAllocation({hull:h,trial:t,turn:1,condition:effectiveCondition(t,1),shutdown:cmd.shutdown});
 ship.private_state.trial=settleVorlonMovement(h,{...t,vorlonPower:prep.state,powerAllocation:prep.allocation},1);
 const before=capacitorCharge(ship.private_state.trial.vorlonPower);
 const fire=aiVorlonFire(aiObservation(s,'bot',ship,'fire'),{type:'fire',fire:{shots:[]}},'a',{validateOrders:orders=>{
  try{prepareModernFire({ship,ships:s.ships,trial:ship.private_state.trial,turn:1,orders});return true;}catch(e){if(e instanceof RangeError)return false;throw e;}
 }});
 assert.ok(fire.fire.vorlonOrders.length>0);
 const plan=prepareModernFire({ship,ships:s.ships,trial:ship.private_state.trial,turn:1,orders:fire.fire.vorlonOrders});
 assert.ok(capacitorCharge(plan.trial.vorlonPower)<before);
 assert.equal(capacitorCharge(ship.private_state.trial.vorlonPower),before);
 const ids=fire.fire.vorlonOrders.flatMap(x=>x.mountIds??[]);
 assert.equal(ids.length,new Set(ids).size);
 const hidden=aiObservation(s,'bot',ship,'fire');hidden.enemies=hidden.enemies.map(e=>({...e,contactOnly:true}));
 assert.deepEqual(aiVorlonFire(hidden,{type:'fire',fire:{shots:[]}},'a').fire.vorlonOrders,[]);
});
test('fighter launch respects the actual hangar rate, losses and availability',()=>{
 const s=battle('centauri-primus-v3-2e-sf'),ship=s.ships[1];
 const o={available:true,rate:3,lossRequired:0,fighterAboard:[{id:'flight',activeSlots:[1,2,3,4,5,6]}]};
 const baseline={type:'hangar',loss:[]};
 const cmd=aiHangarCommand(ship,o,baseline,true);
 assert.equal(cmd.launchFighterSlots.length,3);
 assert.equal(planFighterLaunches(o,cmd).slots.length,3);
 assert.deepEqual(aiHangarCommand(ship,{...o,available:false},baseline,true),baseline);
 assert.deepEqual(aiHangarCommand(ship,{...o,lossRequired:1},baseline,true),baseline);
 assert.deepEqual(aiHangarCommand(ship,o,baseline,false),baseline);
});
test('fighter movement pursues a visible enemy through the normal reducer',()=>{
 const s=battle('centauri-primus-v3-2e-sf'),f={...newSentriFlight(),id:'f',kind:'fighter-flight',owner_id:'bot',status:'deployed',q:5,r:10,facing:1,motionFacing:1,speed:0};
 newFighterMovement(f,1);
 const o=aiObservation(s,'bot',null,'move');
 const cmd=aiFighterMovement(o,f,{type:'movement-done'});
 assert.equal(cmd.type,'move');assert.equal(cmd.action.type,'speed');
 assert.ok(moveFighter(f,cmd.action).speed>0);
 assert.deepEqual(aiFighterMovement({...o,enemies:[]},f,{type:'movement-done'}),{type:'movement-done'});
});
test('fighter weapon orders require an observable enemy and legal geometry',()=>{
 const s=battle('centauri-primus-v3-2e-sf'),f={...newSentriFlight(),id:'f',kind:'fighter-flight',owner_id:'bot',status:'deployed',q:8,r:10,facing:1,motionFacing:1,speed:0};
 newFighterMovement(f,1);
 const o=aiObservation(s,'bot',null,'fighter-orders');
 const orders=aiFighterOrders(o,[f]);
 assert.ok(orders.length>0);assert.ok(orders.every(x=>x.targetId==='a'&&x.attackerId==='f'));
 assert.deepEqual(aiFighterOrders(o,[f],{validateOrder:()=>false}),[]);
 assert.deepEqual(aiFighterOrders({...o,enemies:[]},[f]),[]);
});

import {stationFighterTarget} from '../shared/battle-ai-carrier.mjs';
test('station fighters prioritise nearby hostile flights and avoid distant pursuit',()=>{
 const home={id:'home',q:0,r:0},flight={q:1,r:0},ship={id:'ship',q:2,r:0},fighter={id:'fighter',kind:'fighter-flight',q:4,r:0},far={id:'far',kind:'fighter-flight',q:40,r:0};
 assert.equal(stationFighterTarget(flight,[ship,fighter,far],home).id,'fighter');
 assert.equal(stationFighterTarget(flight,[far],home).id,'home');
 assert.equal(stationFighterTarget(flight,[ship,fighter],null).id,'ship');
});

test('armed station launches its available fighter patrol without a visible target',()=>{
 const ship=battle('civilian-freedom-station-2258').ships[1],baseline={type:'hangar',loss:[]};
 const options={available:true,rate:48,lossRequired:0,fighterAboard:Array.from({length:8},(_,i)=>({id:'flight'+i,activeSlots:[1,2,3,4,5,6]}))};
 const cmd=aiHangarCommand(ship,options,baseline,false);
 assert.equal(cmd.launchFighterSlots.length,48);
 assert.equal(new Set(cmd.launchFighterSlots).size,48);
 assert.equal(aiHangarCommand(ship,{...options,rate:6},baseline,false).launchFighterSlots.length,6);
 assert.deepEqual(aiHangarCommand(ship,{...options,available:false},baseline,false),baseline);
 assert.deepEqual(aiHangarCommand(ship,{...options,fighterAboard:[]},baseline,false),baseline);
 const blocked=aiHangarCommand(ship,options,baseline,false,{validateTransfer:order=>!order.launchFighterSlots?.some(id=>id.startsWith('flight0:'))});
 assert.equal(blocked.launchFighterSlots.length,42);
});

import {fighterDefensiveReserve} from '../shared/fighter-defensive-fire.mjs';
import {launchFighterGroup} from '../shared/partial-fighter-launch.mjs';
test('hangar-launched fighters cannot intercept until the following turn',()=>{
 const ship=battle('civilian-freedom-station-2258').ships[1];
 const f={...newSentriFlight(),id:'patrol',kind:'fighter-flight',owner_id:'bot',carrierId:ship.id,status:'aboard'};
 const state={turn:1,fighterFlights:[f]};
 assert.throws(()=>fighterDefensiveReserve(f,1),RangeError);
 const launched=launchFighterGroup(state,ship,{flightId:f.id,slots:[1,2,3,4,5,6]},()=>{});
 assert.equal(launched.launchedTurn,1);
 assert.throws(()=>fighterDefensiveReserve(launched,1),RangeError);
 assert.ok(fighterDefensiveReserve(launched,2).groups.length>0);
 assert.ok(fighterDefensiveReserve({...launched,launchedTurn:0},1).groups.length>0);
});

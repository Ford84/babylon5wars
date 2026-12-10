import test from 'node:test';
import assert from 'node:assert/strict';
import {aiFighterOrders,aiHangarCommand} from '../shared/battle-ai-carrier.mjs';
import {aiVorlonAdjust} from '../shared/battle-ai-vorlon.mjs';
import {newFighterFlight} from '../shared/centauri-combat-data.mjs';
import {fighterFlightData} from '../shared/fighter-catalog.mjs';
import {fighterOrderKeys} from '../shared/fighter-weapons.mjs';
import {commitFighterOrders} from '../shared/fighter-orders.mjs';
import {fighterTargeting} from '../shared/fighter-targeting.mjs';
import {aiObservation} from '../shared/battle-ai.mjs';
const A='vorlon-assault-fighter-v2-2e-sf2',H='vorlon-heavy-fighter-v2-2e-sf';
function flight(id,owner,q,type=A){return {...newFighterFlight(type,type===A?1:6),id,kind:'fighter-flight',owner_id:owner,q,r:5,facing:owner==='bot'?1:4,motionFacing:1,speed:0,status:'deployed'};}
const o={actorId:'bot',turn:1,enemies:[],enemyFighters:[flight('enemy','p1',7,H)],friendlyPositions:[]};
test('Assault AI chooses compatible shot slots and can fight fighters',()=>{
 const f=flight('a','bot',5),data=fighterFlightData(A),orders=aiFighterOrders(o,[f]);
 assert.ok(orders.length>0);assert.ok(orders.every(x=>x.targetId==='enemy'));
 const keys=orders.flatMap(x=>fighterOrderKeys(f,data,x.weaponId));assert.equal(keys.length,new Set(keys).size);assert.ok(keys.length<=4);
 const committed=commitFighterOrders([f,...o.enemyFighters],{},'bot',orders,(a,b,order)=>fighterTargeting(a,b,{weaponId:order.weaponId}),1,[]);
 assert.equal(committed.bot.length,orders.length);
 assert.deepEqual(aiFighterOrders({...o,enemyFighters:o.enemyFighters.map(x=>({...x,contactOnly:true}))},[f]),[]);
 assert.deepEqual(aiFighterOrders(o,[f],{validateOrder:()=>false}),[]);
});
test('petal policy opens safe fighters and closes damaged or close-range craft',()=>{
 const f=flight('a','bot',5),base={type:'self-repair',shipId:f.id,allocations:[]},option={fighterPetals:true,petalsOpen:false};
 assert.equal(aiVorlonAdjust({...o,enemyFighters:[]},base,option,f).petalsOpen,true);
 assert.equal(aiVorlonAdjust(o,base,option,f).petalsOpen,false);
 f.fighters[0].damage=12;
 assert.equal(aiVorlonAdjust({...o,enemyFighters:[]},base,option,f).petalsOpen,false);
 assert.deepEqual(aiVorlonAdjust(o,base,{},f),base);
});
test('observation omits enemy private orders, ammunition and telepath state',()=>{
 const e=flight('enemy','p1',7);e.weaponHistory={primary:1};e.telepath={rating:15};e.fighters[0].ammunition={secret:9};
 const obs=aiObservation({ships:[],fighterFlights:[e],turn:1,phase:'fighter_orders',scenario:{},approaches:{}},'bot',null,'fighter-orders');
 assert.equal(obs.enemyFighters.length,1);const x=obs.enemyFighters[0];assert.equal(x.telepath,undefined);assert.equal(x.weaponHistory,undefined);assert.equal(x.fighters[0].ammunition,undefined);
});
test('carrier validates damaged individual recovery rather than counting boxes as craft',()=>{
 const f=flight('a','bot',5);f.fighters[0].damage=15;
 const ship={private_state:{trial:{libraryId:'vorlon-light-carrier-v2-2e-sf'}}},base={type:'hangar',loss:[]};
 const options={available:true,rate:1,lossRequired:0,fighterAboard:[],fighterSupport:{recover:[{id:'a:1',flightId:'a',slot:1,boxes:2,individual:true}]}};
 const cmd=aiHangarCommand(ship,options,base,true,{ownFlights:[f],validateTransfer:()=>true});
 assert.deepEqual(cmd.recoverFighters,['a:1']);
 assert.deepEqual(aiHangarCommand(ship,options,base,true,{ownFlights:[f],validateTransfer:()=>false}),base);
 assert.deepEqual(aiHangarCommand(ship,{...options,autonomousShuttleOperation:{kind:'carrier-transfer'}},base,true,{ownFlights:[f]}),base);
});

import {aiFighterMovement} from '../shared/battle-ai-carrier.mjs';
import {newFighterMovement,moveFighter} from '../shared/small-craft-movement.mjs';
test('wounded fighter can pursue friendly carrier instead of enemy',()=>{
 const f=flight('a','bot',5);f.fighters[0].damage=15;newFighterMovement(f,1);
 const carrier={q:3,r:5,speed:0,facing:4,motionFacing:4};
 const cmd=aiFighterMovement({...o,mapPreset:'standard'},f,{type:'movement-done'},{recoveryCarrier:carrier});
 assert.equal(cmd.type,'move');assert.doesNotThrow(()=>moveFighter(f,cmd.action));
});

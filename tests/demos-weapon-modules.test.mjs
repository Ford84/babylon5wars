import test from 'node:test';
import assert from 'node:assert/strict';
import {arrayBarrelCount,independentGunCount,arrayBarrelCritical} from '../shared/array-weapons.mjs';
import {weaponRecord} from '../shared/weapon-catalog.mjs';
import {BALLISTIC_TORPEDO,newBallisticLauncher,updateBallisticPower,commitBallisticLaunch,ballisticImpact,ballisticInterception,saturationHits,rollBallisticShipSalvo,rollBallisticDamage} from '../shared/ballistic-weapons.mjs';
import {executeWithDice} from '../shared/battle-dice.mjs';
const source={id:'D',owner_id:'p1',q:0,r:0};
const target={id:'G',owner_id:'p2',q:20,r:0};
const geometry=()=>({arcAllowed:true,losClear:true,jammed:false});
const orders=[{targetId:'G',mode:'saturation',count:3}];
const launch=(overrides={})=>commitBallisticLaunch({state:newBallisticLauncher(),turn:1,source,mountId:'torpedo',orders,targets:[target],geometry,...overrides});
test('Heavy Array uses printed card and shares twin independent barrels',()=>{
 const w=weaponRecord('heavy-array');assert.equal(w.powerRequired,4);assert.equal(w.firingOptions[0].shots,2);assert.deepEqual(w.fireControl,[4,3,2]);assert.equal(w.rangePenaltyPerHex,-1);assert.equal(w.intercept,-2);assert.deepEqual(w.firingOptions[0].damageDice,{count:2,sides:10,bonus:6,perHex:0});
 assert.equal(independentGunCount('heavy-array'),2);assert.equal(independentGunCount('twin-array'),2);assert.equal(independentGunCount('plasma-accelerator'),1);assert.equal(arrayBarrelCount('guardian-array'),0);
});
test('both arrays lose one barrel on modified critical 20 and mount on second',()=>{
 for(const id of ['twin-array','heavy-array']){
  assert.equal(arrayBarrelCritical(id,19),null);
  const first=arrayBarrelCritical(id,20);assert.deepEqual(first,{gun:2,destroyedGuns:[2],mountDestroyed:false});
  assert.deepEqual(arrayBarrelCritical(id,23,first.destroyedGuns),{gun:1,destroyedGuns:[2,1],mountDestroyed:true});
 }
});
test('torpedoes start full, spend charges once, refill one per powered turn',()=>{
 const {state,salvos}=launch();assert.equal(state.stored,3);assert.equal(salvos[0].count,3);
 assert.throws(()=>launch({state}),/already committed/);
 let next=updateBallisticPower(state,{turn:2,powered:true});assert.equal(next.stored,4);
 next=updateBallisticPower(next,{turn:2,powered:true});assert.equal(next.stored,4);
 next=updateBallisticPower(next,{turn:3,powered:false});assert.equal(next.stored,0);
 next=updateBallisticPower(next,{turn:4,powered:true});assert.equal(next.stored,1);
 for(let turn=5;turn<=10;turn++)next=updateBallisticPower(next,{turn,powered:true});
 assert.equal(next.stored,6);
 assert.equal(updateBallisticPower(next,{turn:10,powered:true,destroyed:true}).stored,0);
});
test('power update cannot unlock a committed same-turn launch',()=>{
 const {state}=launch();const updated=updateBallisticPower(state,{turn:1,powered:true});assert.throws(()=>launch({state:updated}),/already committed/);
});
test('salvos commit atomically and cannot split attacks on same ship',()=>{
 const state=newBallisticLauncher();
 assert.throws(()=>launch({state,orders:[...orders,...orders]}),/Combine/);
 assert.throws(()=>launch({state:newBallisticLauncher({stored:2})}),/Insufficient/);
 assert.throws(()=>launch({orders:[{...orders[0],mode:'normal'}]}),/fighter flight/);
 assert.equal(state.stored,6);
});
test('launch checks arc, line of sight, jammer range and hostile ownership',()=>{
 assert.throws(()=>launch({geometry:()=>({arcAllowed:false,losClear:true,jammed:false})}),/geometry/);
 assert.throws(()=>launch({geometry:()=>({arcAllowed:true,losClear:false,jammed:false})}),/geometry/);
 assert.throws(()=>launch({geometry:()=>({arcAllowed:true,losClear:true,jammed:true})}),/range/);
 assert.equal(launch({targets:[{...target,q:12}],geometry:()=>({arcAllowed:true,losClear:true,jammed:true})}).salvos.length,1);
 assert.throws(()=>launch({targets:[{...target,owner_id:'p1'}]}),/enemy/);
});
test('impact range uses launch hex, ignores subsequent shooter movement, misses retreat',()=>{
 const {salvos:[s]}=launch();assert.equal(ballisticImpact(s,{...target,q:25}).eligible,true);
 assert.equal(ballisticImpact(s,{...target,q:26}).eligible,false);
 assert.equal(ballisticImpact(s,{...target,withdrawn:true}).eligible,false);
 assert.deepEqual(s.origin,{q:0,r:0});
});
test('official saturation example: four -2 intercepts do not degrade; 16 or less',()=>{
 const {total}=ballisticInterception([1,2,3,4].map(n=>({gunId:String(n),base:-2})));assert.equal(total,-8);
 for(const [roll,hits] of [[17,0],[16,1],[13,1],[12,2],[9,2],[8,3],[1,3]])assert.equal(saturationHits({count:3,targetNumber:24+total,roll}),hits);
 assert.throws(()=>ballisticInterception([{gunId:'a',base:-2},{gunId:'a',base:-2}]),/repeated/);
});
test('each torpedo is a separate damage volley; range misses consume no dice',()=>{
 const {salvos:[s]}=launch();let calls=0;
 const die=sides=>{calls++;return sides===20?8:5;};
 const result=rollBallisticShipSalvo({salvo:s,target,targetNumber:16,die});assert.equal(result.hits,3);assert.equal(calls,1);
 for(let hitIndex=1;hitIndex<=result.hits;hitIndex++){const d=rollBallisticDamage({salvo:s,hitIndex,die});assert.equal(d.damage,10);assert.equal(d.independentArmour,true);}
 assert.equal(calls,7);assert.equal(rollBallisticShipSalvo({salvo:s,target:{...target,q:26},targetNumber:20,die}).hits,0);assert.equal(calls,7);
});
test('interactive dice owned by launcher player even when defender submits command',()=>{
 const {salvos:[s]}=launch();const execute=(base,actor,action,die)=>({...base,result:rollBallisticShipSalvo({salvo:s,target,targetNumber:16,die}),journal:[]});
 let state=executeWithDice({turn:1,phase:'fire_resolution',interactiveDice:true,journal:[]},'p2',{type:'resolve-ballistic'},()=>8,execute);
 assert.equal(state.diceRequest.actorId,'p1');assert.equal(state.diceRequest.label,'Ballistic Torpedo Attack');
 assert.throws(()=>executeWithDice(state,'p2',{type:'dice-roll',requestId:state.diceRequest.id},()=>8,execute),/owner/);
 state=executeWithDice(state,'p1',{type:'dice-roll',requestId:state.diceRequest.id},()=>8,execute);
 state=executeWithDice(state,'p1',{type:'dice-ok',requestId:state.diceRequest.id},()=>1,execute);
 assert.equal(state.result.roll,8);assert.equal(state.result.hits,3);assert.equal(state.diceRequest,null);
});
test('fighter spread can launch but cannot enter the ship-only resolver',()=>{
 const flight={...target,kind:'fighter-flight'};
 const {salvos:[s]}=launch({targets:[flight],orders:[{...orders[0],mode:'normal'}]});
 assert.throws(()=>rollBallisticShipSalvo({salvo:s,target:flight,targetNumber:16,die:()=>1}),/fighter-specific/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {createBattle,executeResearchStep,executeBattle,requiredActors} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {seededDie} from '../scripts/ai-battle-simulation.mjs';
import {hullProfile,hullWeapon} from '../shared/hull-registry.mjs';
import {calculateReactorBudget,fixedSystemPower,passivePowerChoices} from '../shared/advanced-ship-state.mjs';
import {newCondition,effectiveCondition} from '../shared/ship-condition.mjs';
import {applyVorchanStandardVolley} from '../shared/vorchan-damage.mjs';
import {weaponReadiness} from '../shared/weapon-readiness.mjs';
import {targetFireControlIndex,weaponRangePenalty} from '../shared/weapon-targeting.mjs';

const id='tfs-system-monitor-v2-2e-sf2';
const hull=hullProfile(id);
const shot=(mountId='w_01')=>({shipId:'a',targetId:'b',mountId,gun:1,role:'offensive',order:1});

function battle(facing=1){
 const players=[{user_id:'p1'},{user_id:'p2'}];
 const rows=[{id:'a',owner_id:'p1',label:'Monitor',q:7,r:10,facing},{id:'b',owner_id:'p2',label:'Opponent',q:11,r:10,facing:4}].map(x=>({...x,speed:0,private_state:{trial:{...newVorchanTrialState(x.id,x.owner_id,x.q,x.r,x.facing),...(x.id==='a'?{libraryId:id,shipDataRevision:1}:{})}}}));
 const die=seededDie(42);
 let s=createBattle(rows,players,'standard',{combatFlow:'automatic',initialDie:die});
 const send=(p,c,d=die)=>{s=executeBattle(s,p,c,d)};
 const trial=()=>s.ships.find(x=>x.id==='a').private_state.trial;
 function prepare(deactivated=['w_11','w_12','w_13','w_14']){
  send('p1',{type:'power',deactivated});
  send('p2',{type:'power'});
  for(const p of ['p1','p2'])send(p,{type:'initiative'});
  send('p1',{type:'ew',offensive:{b:8}});
  send('p2',{type:'ew',offensive:{a:8}});
  for(const p of s.moveOrder)send(p,{type:'movement-done'});
  assert.equal(s.phase,'fire_commit');
 }
 function fire(shots,incoming=[]){
  for(let i=0;s.phase==='fire_commit'&&i<2;i++){
   const p=requiredActors(s)[0];
   if(p==='p1'&&shots==='ai')s=executeResearchStep({...s,opponentBehaviour:'basic'},p,null,die);
   else send(p,{type:'fire',fire:{shots:p==='p1'?shots:incoming}},n=>n===10?7:n===20?3:1);
  }
 }
 function finish(){
  const events=[];
  for(let i=0;s.phase==='fire_resolution'&&s.status!=='finished'&&i<150;i++){
   s=executeResearchStep({...s,journal:[]},requiredActors(s)[0],null,n=>n===10?7:3);
   events.push(...s.journal);
  }
  assert.ok(s.phase==='power'||s.status==='finished');
  return events;
 }
 return {finish,prepare,fire,send,trial,state:()=>s};
}
const cannons=hull.weaponMounts.filter(m=>m.weaponId==='particle-cannon');
test('Monitor cannon power and independent armour and damage tracks',()=>{
 assert.equal(cannons.length,10);
 for(const m of cannons){
  const w=hullWeapon(id,m.id);
  assert.equal(w.verification.registeredForShipFire,true);
  assert.equal(fixedSystemPower(hull)[m.id],7);
  assert.equal(calculateReactorBudget({hull,deactivated:[m.id]}).availablePower,3);
  const condition=newCondition(id);
  const result=applyVorchanStandardVolley({state:condition.damage,damage:12,incoming:m.section,
   locationRoll:7,systemChoice:m.id});
  assert.equal(result.state.tracks[m.id].marked,8);
  condition.damage=result.state;
  assert.deepEqual(effectiveCondition({libraryId:id,condition},1).destroyedSystems,[m.id]);
 }
});
for(const m of cannons)test(m.id+' fires independently and rearms on turn three',()=>{
 const b=battle(m.mountNumber>=6?4:1);
 b.prepare();
 b.fire([shot(m.id)]);
 const events=b.finish();
 const [a]=events.find(e=>e.type==='weapons_fired').attacks;
 assert.equal(a.mountId,m.id);
 assert.equal(a.mode,'Raking');
 assert.equal(a.breakdown.rangePenalty,-2);
 assert.equal(a.breakdown.fireControl,5);
 assert.deepEqual(a.damageDice,[7,7]);
 assert.equal(a.damage,29);
 assert.deepEqual(events.filter(e=>e.type==='raking_damage_assigned').map(e=>e.damage),[10,10,9]);
 for(const c of cannons)assert.equal(b.trial().weaponReadiness[c.id][1].lastFiredTurn===1,c.id===m.id);
 b.prepare();
 for(const c of cannons){
  const status=weaponReadiness({trial:b.trial(),mountId:c.id,turn:2,gun:1,mode:'Raking'});
  assert.equal(status.ready,c.id!==m.id);
 }
 assert.throws(()=>b.fire([shot(m.id)]),/rearming/);
 b.fire([]);
 b.prepare();
 b.fire([shot(m.id)]);
 assert.equal(b.state().resolution.attack.mountId,m.id);
});
for(const facing of [1,4])test('AI fires the five cannons in arc at facing '+facing,()=>{
 const b=battle(facing);
 b.prepare(facing===4?['w_15','w_16','w_17','w_18']:undefined);
 b.fire('ai');
 const shots=b.state().declarations.find(d=>d.playerId==='p1').fire.shots;
 assert.deepEqual(shots.map(x=>x.mountId).sort(),facing===4?['w_06','w_07','w_08','w_09','w_10']:['w_01','w_02','w_03','w_04','w_05']);
 const attacks=b.finish().filter(e=>e.type==='weapons_fired').flatMap(e=>e.attacks);
 assert.deepEqual(attacks.map(a=>a.mountId),shots.map(x=>x.mountId));
 assert.ok(attacks.every(a=>a.mode==='Raking'&&a.damage===29));
});
test('A destroyed cannon and a powered-down neighbour cannot fire',()=>{
 const b=battle();
 b.trial().condition.damage.tracks.w_02.marked=8;
 b.prepare(['w_03']);
 assert.throws(()=>b.fire([shot('w_02')]),/destroyed/i);
 assert.throws(()=>b.fire([shot('w_03')]),/deactivat|power/i);
 assert.throws(()=>b.fire([shot('w_10')]),/arc/i);
 b.fire([shot()]);
 b.finish();
});
test('A defensive cannon intercepts once and starts its own recharge',()=>{
 const b=battle();
 b.prepare();
 const reserve={shipId:'a',mountId:'w_01',gun:1,role:'defensive'};
 const incoming={shipId:'b',mountId:'plasma_forward',gun:1,role:'offensive',chargeTurns:3,targetId:'a',order:1};
 b.fire([reserve],[incoming]);
 b.send('p1',{type:'defence',assignments:[{...reserve,attackId:'b:plasma_forward:1'}]},n=>n);
 const events=[...b.state().journal,...b.finish()];
 const [a]=events.find(e=>e.type==='weapons_fired').attacks;
 assert.equal(a.intercept.total,-1);
 assert.equal(b.trial().weaponReadiness.w_01[1].lastFiredTurn,1);
 b.prepare();
 assert.throws(()=>b.fire([reserve]),/rearming/);
});
test('Printed fire control and range steps include odd hex distances',()=>{
 const w=hullWeapon(id,'w_01');
 assert.deepEqual(['capital','medium','fighter'].map(k=>w.fireControl[targetFireControlIndex(k)]),[5,4,2]);
 assert.deepEqual([0,1,2,3,4,5].map(range=>weaponRangePenalty({
  range,penaltyPerStep:w.rangePenaltyPerHex,hexesPerStep:w.rangeHexesPerStep
 })),[0,-1,-1,-2,-2,-3]);
});

test('Monitor printed deficit and additional reactor losses are cumulative',()=>{
 assert.equal(hull.extraPower,-4);
 assert.throws(()=>calculateReactorBudget({hull}),/shortage/i);
 for(const reactorLoss of [0,1,2,3]){
  const b=calculateReactorBudget({hull,deactivated:['w_01'],reactorLoss});
  assert.equal(b.availablePower,3-reactorLoss);
  assert.equal(b.reactorShutdown,false);
 }
 assert.throws(()=>calculateReactorBudget({hull,deactivated:['w_01'],reactorLoss:4}),/shortage/i);
 assert.equal(calculateReactorBudget({hull,deactivated:['w_01','w_02'],reactorLoss:4}).availablePower,6);
});
test('Monitor cannot spend more than released reactor power',()=>{
 assert.throws(()=>calculateReactorBudget({hull,deactivated:['w_01'],ewPower:4}),/insufficient/i);
 assert.equal(calculateReactorBudget({hull,deactivated:['w_01'],ewPower:3}).unusedPower,0);
 assert.throws(()=>calculateReactorBudget({hull,deactivated:['w_01'],destroyedSystems:['w_01']}),/destroyed/i);
});
test('Monitor unresolved shortage shuts reactor down without creating spare power',()=>{
 const b=calculateReactorBudget({hull,allowShutdown:true});
 assert.equal(b.reactorShutdown,true);
 assert.equal(b.shortage,4);
 assert.equal(b.availablePower,0);
 assert.throws(()=>calculateReactorBudget({hull,allowShutdown:true,ewPower:1}),/insufficient/i);
});
test('Monitor passive AI power allocation covers printed deficit and damage',()=>{
 for(const reactorLoss of [0,1,4,7,14]){
  const trial=battle().trial();
  const choices=passivePowerChoices(hull,trial,1,['w_01'],reactorLoss);
  assert.equal(choices.shutdown,false);
  assert.ok(!choices.deactivated.includes('w_01'));
  const budget=calculateReactorBudget({hull,...choices,destroyedSystems:['w_01'],reactorLoss});
  assert.ok(budget.availablePower>=0);
  assert.equal(budget.reactorShutdown,false);
 }
});

import {enableOperations} from '../shared/operations-initialisation.mjs';
test('Monitor ordinary shuttles retain printed stats and independent condition on reinitialisation',()=>{
 const b=battle();
 const s=b.state();
 enableOperations(s);
 const craft=s.shuttles.filter(c=>c.carrierId==='a');
 assert.equal(craft.length,2);
 assert.notEqual(craft[0].id,craft[1].id);
 for(const c of craft){
  assert.equal(c.stats.boxes,9);
  assert.equal(c.stats.thrust,4);
  assert.equal(c.stats.armour,0);
  assert.deepEqual(c.stats.defence,{forward:8,aft:8,port:9,starboard:9});
 }
 craft[0].damage=9;craft[0].status='destroyed';
 craft[1].damage=3;
 enableOperations(s);
 assert.deepEqual(s.shuttles.filter(c=>c.carrierId==='a').map(c=>[c.status,c.damage]),[['destroyed',9],['aboard',3]]);
});
test('Monitor destroyed hangar destroys both aboard ordinary shuttles',()=>{
 const b=battle();
 const s=b.state();
 enableOperations(s);
 b.trial().condition.damage.tracks.hangar.marked=hull.scs.systems.find(x=>x.id==='hangar').boxes;
 enableOperations(s);
 const craft=s.shuttles.filter(c=>c.carrierId==='a');
 assert.equal(craft.length,2);
 assert.ok(craft.every(c=>c.status==='destroyed'&&c.damage===9));
});

import {fighterPurchase} from '../shared/fleet-setup.mjs';
import {GORITH_FLIGHT_DATA} from '../shared/fighter-catalog.mjs';
test('Monitor purchased Gorith flight enters the operational battle alongside both shuttles',()=>{
 const b=battle(),s=b.state();
 const p=fighterPurchase(hull,{[GORITH_FLIGHT_DATA.id]:1},{},{preview:true});
 b.trial().fighterComplement=p.flights;
 delete s.fighterFlights;
 enableOperations(s);
 const flights=s.fighterFlights.filter(f=>f.carrierId==='a');
 assert.equal(flights.length,1);
 assert.equal(flights[0].flightType,GORITH_FLIGHT_DATA.id);
 assert.equal(flights[0].fighters.length,6);
 assert.equal(flights[0].status,'aboard');
 assert.equal(s.shuttles.filter(c=>c.carrierId==='a').length,2);
 enableOperations(s);
 assert.equal(s.fighterFlights.filter(f=>f.carrierId==='a').length,1);
});

import {applyHangar,hangarOptions} from '../shared/carrier-operations.mjs';
test('Monitor ordinary shuttle launch and recovery retain individual damage',()=>{
 const b=battle(),s=b.state(),ship=s.ships.find(x=>x.id==='a');
 enableOperations(s);
 const craft=s.shuttles.filter(c=>c.carrierId==='a'),c=craft[0];
 c.damage=2;
 assert.ok(hangarOptions(s,ship).aboard.includes(c.id));
 applyHangar(s,ship,{launch:[c.id]});
 assert.equal(c.status,'deployed');
 assert.equal(c.damage,2);
 Object.assign(c,{q:ship.q,r:ship.r,speed:ship.speed});
 s.turn++;
 assert.ok(hangarOptions(s,ship).recover.includes(c.id));
 applyHangar(s,ship,{recover:[c.id]});
 assert.equal(c.status,'aboard');
 assert.equal(c.damage,2);
 assert.equal(craft[1].status,'aboard');
});

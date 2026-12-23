import test from 'node:test';
import assert from 'node:assert/strict';
import {executeWithDice,diceRequestView} from '../shared/battle-dice.mjs';
import {rollDice,scopedDice,rollDie} from '../shared/dice.mjs';
import {createBattle,executeBattle,battleView,requiredActors} from '../shared/automated-battle.mjs';
import {PRIMUS} from '../shared/primus.mjs';
import {newSentriFlight} from '../shared/centauri-combat-data.mjs';
import {finishFighterExchange} from '../shared/fighter-combat.mjs';
import {prepareFighterShipAttack} from '../shared/fighter-ship-combat.mjs';
import {advanceFighterShipTier} from '../shared/fighter-ship-tier.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
const restored=s=>JSON.parse(JSON.stringify(s));
function harness(execute,random=()=>1){
 let s={interactiveDice:true,combatFlow:'guided',turn:1,phase:'test',journal:[],secret:'private orders'};
 return {get state(){return s;},set state(n){s=n;},step:(actor,c)=>s=executeWithDice(s,actor,c,random,execute),roll(){const r=s.diceRequest;return this.step(r.actorId,{type:'dice-roll',requestId:r.id});},ok(){const r=s.diceRequest;return this.step(r.actorId,{type:'dice-ok',requestId:r.id});}};
}
test('dice port validates pools and preserves plain injected RNG compatibility',()=>{
 assert.deepEqual(rollDice(()=>3,6,2),[3,3]);
 for(const n of [0,1,1.5,1001])assert.throws(()=>rollDie(n),RangeError);
 assert.throws(()=>rollDice(()=>7,6),RangeError);
 assert.throws(()=>rollDice(()=>1,6,0),RangeError);
 assert.deepEqual(rollDice(scopedDice(()=>2,{label:'Damage'}),6,2),[2,2]);
});
test('pending rolls survive JSON reload, enforce owner/request/stage, and use server values only',()=>{
 let randomCalls=0;
 const h=harness((s,p,c,die)=>({...s,damage:die(10),journal:[]}),()=>{randomCalls++;return 7;});
 h.step('one',{type:'damage'});assert.equal(randomCalls,0);assert.equal(h.state.damage,undefined);
 const id=h.state.diceRequest.id;h.state=restored(h.state);
 assert.throws(()=>h.step('two',{type:'dice-roll',requestId:id}),RangeError);
 assert.throws(()=>h.step('one',{type:'dice-roll',requestId:'stale'}),RangeError);
 assert.throws(()=>h.step('one',{type:'dice-ok',requestId:id}),RangeError);
 assert.throws(()=>h.step('one',{type:'damage'}),RangeError);
 h.step('one',{type:'dice-roll',requestId:id,values:[10]});assert.deepEqual(h.state.diceRequest.values,[7]);
 assert.equal(h.state.damage,undefined);assert.equal(randomCalls,1);
 assert.throws(()=>h.roll(),RangeError);h.state=restored(h.state);h.ok();
 assert.equal(h.state.damage,7);assert.equal(randomCalls,1);assert.equal(h.state.diceTransaction,null);
 assert.throws(()=>h.step('one',{type:'dice-roll',requestId:id}),RangeError);
});
test('one damage pool rolls together; a follow-on opponent check uses its owner without replaying dice',()=>{
 let calls=0;
 const h=harness((s,p,c,die)=>{
  const damage=rollDice(scopedDice(die,{actorId:'one',label:'Damage',formula:'2D6+4'}),6,2);
  const dropout=scopedDice(die,{actorId:'two',label:'Drop-Out'})(10);
  return {...s,damage,dropout,journal:[]};
 },()=>{calls++;return 3;});
 h.step('one',{type:'attack'});assert.equal(h.state.diceRequest.count,2);h.roll();h.ok();
 assert.equal(calls,2);assert.equal(h.state.diceRequest.actorId,'two');
 const view=diceRequestView(h.state);assert.equal(JSON.stringify(view).includes('private orders'),false);
 h.roll();h.ok();assert.deepEqual(h.state.damage,[3,3]);assert.equal(h.state.dropout,3);assert.equal(calls,3);
});
test('existing explicit Roll commands resolve once; secondary owner rolls still pause',()=>{
 const h=harness((s,p,c,die)=>{
  const initiative=die(20),tie=scopedDice(die,{actorId:'two',label:'Tie-Break'})(20);
  return {...s,initiative,tie,journal:[]};
 });
 h.step('one',{type:'initiative'});assert.equal(h.state.diceRequest.actorId,'two');h.roll();h.ok();assert.equal(h.state.initiative,1);
});
test('passive dice resolve without waiting and real command errors propagate',()=>{
 const h=harness((s,p,c,die)=>({...s,value:scopedDice(die,{actorId:'bot',label:'Bot Attack'})(20),journal:[]}));
 h.state.passivePlayerId='bot';h.step('one',{type:'attack'});assert.equal(h.state.value,1);assert.equal(h.state.diceRequest,null);
 const bad=harness(()=>{throw new RangeError('Invalid fire order');});assert.throws(()=>bad.step('one',{type:'attack'}),/Invalid fire order/);
});
function fighterBattle(){
 const rows=['p1','p2'].map((p,i)=>({id:p,owner_id:p,label:p,q:4+i*3,r:4,facing:i?4:1,speed:0,private_state:{trial:{libraryId:PRIMUS.id,shipDataRevision:PRIMUS.dataRevision}}}));
 const s=createBattle(rows,[{user_id:'p1'},{user_id:'p2'}],'standard',{operations:true,interactiveDice:true});
 s.phase='fire_commit';s.fighterFlights=['p1','p2'].map((p,i)=>({...newSentriFlight(),id:'f'+i,owner_id:p,carrierId:p,label:'Sentri '+p,kind:'fighter-flight',status:'deployed',q:4+i*3,r:4,facing:i?4:1,motionFacing:i?4:1,speed:0}));
 s.fighterOrders={p1:[{attackerId:'f0',targetId:'f1'}],p2:[{attackerId:'f1',targetId:'f0'}]};
 s.flyerOrders={};s.closeCombatEW={};return s;
}
test('real fighter tier waits for attacker dice, survives reload and preserves simultaneous return fire',()=>{
 let s=fighterBattle(),calls=0;const die=()=>{calls++;return 1;};
 for(const p of ['p1','p2'])s=executeBattle(s,p,{type:'fire',shipId:p,fire:{shots:[]}},die);
 assert.equal(s.diceRequest.label,'Fighter Flight Attack');assert.equal(s.diceRequest.actorId,'p1');assert.equal(calls,0);
 assert.deepEqual(requiredActors(s),['p1']);
 const view=battleView(s,'p2');assert.equal(view.ships[0].private_state,undefined);assert.equal(view.diceTransaction,undefined);assert.equal(view.needsAction,false);
 const labels=[];for(let i=0;s.diceRequest&&i<100;i++){
  s=restored(s);const r=s.diceRequest;labels.push(r.label);
  s=executeBattle(s,r.actorId,{type:r.values?'dice-ok':'dice-roll',requestId:r.id},die);
 }
 assert.equal(s.diceRequest,null);assert.equal(s.phase,'fighter_attack_result');assert.equal(s.fighterExchange.attacks.length,2);
 assert.ok(labels.includes('Fighter Weapon Damage'));assert.ok(s.fighterExchange.attacks.every(a=>a.result.hits>0));
 assert.equal(s.fighterFlights[0].fighters[0].damage,0);assert.equal(s.fighterFlights[1].fighters[0].damage,0);
 assert.equal(s.fighterResultQueue.length,2);
});
test('fighter drop-out waits for the damaged flight owner and skips undamaged fighters',()=>{
 const f={...newSentriFlight(),id:'flight',owner_id:'defender',status:'deployed'};
 f.fighters[0].damage=8;f.fighters[0].lastDamagedTurn=1;
 const exchange={flights:[f],turn:1,attacks:[],attackIndex:0,damageLog:[]};
 let calls=0;const h=harness((s,p,c,die)=>({...s,result:finishFighterExchange(exchange,die),journal:[]}),()=>{calls++;return 10;});
 h.step('attacker',{type:'fighter-damage'});assert.equal(h.state.diceRequest.actorId,'defender');assert.equal(h.state.diceRequest.sides,10);
 h.roll();h.ok();assert.equal(calls,1);assert.equal(h.state.result.flights[0].fighters[0].droppedOut,true);
 assert.equal(h.state.result.flights[0].fighters[1].droppedOut,false);
});
for(const location of [8,19])test('fighter ship damage requests primary only when the location needs it: '+location,()=>{
 const state=fighterBattle(),ship=state.ships[1],flight={...state.fighterFlights[0],fighters:newSentriFlight(1).fighters};
 // Use small, valid damage dice after the attack and location rolls.
 const rngCalls=[];let step=0;
 const execute=(s,p,c,die)=>({...s,attack:prepareFighterShipAttack(flight,ship,{turn:1,defenderDirection:'forward'},die),journal:[]});
 let s={interactiveDice:true,combatFlow:'guided',turn:1,phase:'test',journal:[]};
 const rng=sides=>{rngCalls.push(sides);step++;return step===2?location:1;};
 s=executeWithDice(s,'p1',{type:'attack'},rng,execute);
 while(s.diceRequest){const r=s.diceRequest;assert.notEqual(r.label,'Fighter Primary Location');s=executeWithDice(restored(s),r.actorId,{type:r.values?'dice-ok':'dice-roll',requestId:r.id},rng,execute);}
 assert.equal(s.attack.shots.length,1);assert.equal(s.attack.shots[0].volleys[0].primaryRoll,null);
 const tier={attacks:[{...s.attack,attackerId:flight.id,defenderId:'p2'}],attackIndex:0,groupIndex:0};
 const damage=newCondition(PRIMUS.id).damage;
 const h=harness((s,p,c,die)=>({...s,result:advanceFighterShipTier(tier,{[ship.id]:damage},{},die),journal:[]}),()=>1);
 h.step('p2',{type:'fighter-ship-damage'});
 if(location===19){assert.equal(h.state.diceRequest.label,'Primary Hit Location');assert.equal(h.state.diceRequest.actorId,'p1');h.roll();h.ok();}
 else assert.equal(h.state.diceRequest,null);
 assert.ok(h.state.result);assert.equal(rngCalls.filter(n=>n===20).length,2);
});

test('adding public presentation metadata preserves old saved dice checkpoints',()=>{
 const base={interactiveDice:true,combatFlow:'guided',turn:1,phase:'test',journal:[]};
 const old=(s,p,c,die)=>({...s,first:scopedDice(die,{label:'First'})(20),second:scopedDice(die,{label:'Second'})(10),journal:[]});
 const upgraded=(s,p,c,die)=>({...s,first:scopedDice(die,{label:'First',presentation:{lines:['First']}})(20),second:scopedDice(die,{label:'Second',presentation:{lines:['Second']}})(10),journal:[]});
 let s=executeWithDice(base,'p1',{type:'test'},()=>7,old);
 s=executeWithDice(s,'p1',{type:'dice-roll',requestId:s.diceRequest.id},()=>7,old);
 s=executeWithDice(restored(s),'p1',{type:'dice-ok',requestId:s.diceRequest.id},()=>{throw Error('Must not reroll');},upgraded);
 assert.equal(diceRequestView(s).presentation.lines[0],'Second');
 assert.equal(s.diceTransaction.rolls.length,1);
 s=executeWithDice(s,'p1',{type:'dice-roll',requestId:s.diceRequest.id},()=>4,upgraded);
 s=executeWithDice(s,'p1',{type:'dice-ok',requestId:s.diceRequest.id},()=>{throw Error('Must not reroll');},upgraded);
 assert.equal(s.first,7);assert.equal(s.second,4);
});

test('automatic CSS research uses public checkpoints but private rolls never create a request or serial gap',()=>{
 let calls=0;
 const initial={interactiveDice:true,combatFlow:'automatic',cssInteractiveResearch:1,turn:1,phase:'fire_resolution',journal:[]};
 const execute=(s,p,c,die)=>({...s,publicRoll:scopedDice(die,{actorId:'p1',label:'Attack Roll'})(20),secretRoll:scopedDice(die,{privateTo:'p2',label:'Private CSS Adjudication'})(10),second:scopedDice(die,{actorId:'p2',label:'Weapon Damage'})(6),journal:[]});
 const step=(s,p,c)=>executeWithDice(s,p,c,()=>{calls++;return 1;},execute);
 let s=step(initial,'p1',{type:'defence'});assert.equal(s.diceRequest.id,'1');assert.equal(calls,0);
 s=step(s,'p1',{type:'dice-roll',requestId:'1'});
 s=step(restored(s),'p1',{type:'dice-ok',requestId:'1'});assert.equal(s.diceRequest.id,'2');assert.equal(calls,2);assert.equal(s.diceRequest.actorId,'p2');
 assert.equal(JSON.stringify(diceRequestView(s)).includes('Private CSS'),false);
 s=step(s,'p2',{type:'dice-roll',requestId:'2'});
 s=step(restored(s),'p2',{type:'dice-ok',requestId:'2'});assert.equal(calls,3);assert.equal(s.secretRoll,1);assert.equal(s.diceRequest,null);assert.equal(s.diceSerial,2);
 assert.equal(step({...initial,cssInteractiveResearch:undefined},'p1',{type:'defence'}).diceRequest,undefined);
});

test('interrupted ballistic choice replays its original allocation once across saved dice checkpoints',()=>{
 let calls=0;
 const pending={actorId:'defender',attackId:'salvo',hitIndex:0,choices:['W04','W05']};
 const initial={interactiveDice:true,combatFlow:'guided',turn:1,phase:'fire_resolution',journal:[],ballisticPending:pending,ammunition:5,damage:0};
 const execute=(base,actor,command,die)=>{
  assert.equal(actor,'defender');assert.equal(command.type,'ballistic-choice');
  assert.equal(command.attackId,'salvo');assert.equal(command.value,'W04');
  const next=structuredClone(base);
  next.damage+=scopedDice(die,{actorId:'attacker',label:'Primary Hit Location'})(20);
  next.damage+=scopedDice(die,{actorId:'defender',label:'Critical Check'})(10);
  next.ballisticPending=null;next.allocation=command.value;
  next.journal=[{type:'ballistic_damage_resolved'}];return next;
 };
 const step=(s,p,c)=>executeWithDice(restored(s),p,c,()=>{calls++;return 4;},execute);
 let s=step(initial,'defender',{type:'ballistic-choice',attackId:'salvo',hitIndex:0,value:'W04'});
 assert.equal(s.diceRequest.actorId,'attacker');assert.equal(s.damage,0);
 assert.throws(()=>step(s,'defender',{type:'ballistic-choice',attackId:'salvo',hitIndex:0,value:'W05'}),/current dice owner/);
 s=step(s,'attacker',{type:'dice-roll',requestId:s.diceRequest.id});
 s=step(s,'attacker',{type:'dice-ok',requestId:s.diceRequest.id});
 assert.equal(s.diceRequest.actorId,'defender');assert.equal(calls,1);assert.equal(s.damage,0);
 s=step(s,'defender',{type:'dice-roll',requestId:s.diceRequest.id});
 const id=s.diceRequest.id;
 s=step(s,'defender',{type:'dice-ok',requestId:id});
 assert.equal(calls,2);assert.equal(s.damage,8);assert.equal(s.ammunition,5);
 assert.equal(s.allocation,'W04');assert.equal(s.ballisticPending,null);
 assert.equal(s.diceRequest,null);assert.equal(s.diceTransaction,null);
 assert.equal(s.journal.filter(e=>e.type==='ballistic_damage_resolved').length,1);
 assert.throws(()=>step(s,'defender',{type:'dice-ok',requestId:id}),/No dice request/);
});

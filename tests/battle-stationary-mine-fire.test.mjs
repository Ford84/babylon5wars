import test from 'node:test';
import assert from 'node:assert/strict';
import {createBattle,executeBattle,battleView,requiredActors} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {currentMover} from '../shared/small-craft-state.mjs';
import {validateMineShots,mineShotOptions,resolveStationaryMineFire} from '../shared/battle-stationary-mine-fire.mjs';
import {mineAttackNumber} from '../shared/specialist-warfare.mjs';
const players=[{user_id:'p1'},{user_id:'p2'}];
const rows=[{id:'a',owner_id:'p1',label:'Alpha',q:1,r:1,facing:1},{id:'b',owner_id:'p2',label:'Beta',q:14,r:14,facing:4}].map(x=>({...x,private_state:{trial:newVorchanTrialState(x.id,x.owner_id,x.q,x.r,x.facing)}}));
const config={research:true,combatResearch:true,fields:[{ownerId:'p2',budget:120,zone:[{q:11,r:1}],mines:[{id:'mine:rakir',cardId:'rakir',q:11,r:1,targetRanges:{capital:1,medium:1}}]}]};
const step=(s,p,c,n=1)=>executeBattle(JSON.parse(JSON.stringify(s)),p,c,()=>n);
function ready(){
 let s=createBattle(rows,players,'standard',{operations:true,minefieldResearch:config,combatFlow:'automatic'});s.ships[0].speed=6;
 for(const p of ['p1','p2'])s=step(s,p,{type:'power'});
 s=step(s,'p1',{type:'initiative'},2);s=step(s,'p2',{type:'initiative'},19);
 s=step(s,'p1',{type:'ew',mineDetection:8});s=step(s,'p2',{type:'ew'});
 for(const p of ['p1','p2'])s=step(s,p,{type:'jump',open:false});
 let n=0;
 while(s.phase!=='fire_commit'&&s.turn===1&&n++<20){
  const actor=requiredActors(s)[0];let command;
  if(s.phase==='movement'){const mover=currentMover(s),remaining=mover.private_state.trial.movement.state.remaining;command=remaining?{type:'move',action:{type:'advance',hexes:remaining}}:{type:'movement-done'};}
  else if(s.phase==='combat_pivot')command={type:'combat-pivot-done'};
  else if(s.phase==='close_combat_ew')command={type:'close-combat-ew',allocation:{}};
  else if(s.phase==='fighter_orders')command={type:'fighter-orders',orders:[],flyerOrders:[]};
  else assert.fail('Unexpected phase '+s.phase);
  s=step(s,actor,command);
 }
 assert.equal(s.phase,'fire_commit');assert.equal(s.ships[0].q,7);
 assert.equal(s.minefield.mines[0].destroyed,false);
 return s;
}
function orderFor(s){
 const options=battleView(s,'p1').minefield.fireOptions;
 assert.ok(options.length,'detected mine must offer a legal ship gun');
 const chosen=options.find(o=>o.mountId==='plasma_forward')??options[0];
 const {mountId,gun,mineId,rateOfFireTurns}=chosen;
 return {mountId,gun,mineId,...(rateOfFireTurns!==undefined?{rateOfFireTurns}:{})};
}
test('real ship fire order targets detected stationary mine, spends one gun, and resolves before ordinary ship damage',()=>{
 let s=ready();const order=orderFor(s);
 const own=battleView(s,'p1').minefield.fireOptions;
 assert.ok(own.every(o=>o.mineId==='mine:rakir'&&!Object.hasOwn(o,'targetNumber')&&!Object.hasOwn(o,'signature')&&!Object.hasOwn(o,'kind')));
 assert.deepEqual(battleView(s,'p2').minefield.fireOptions,[]);
 const before=s.ships[0].private_state.trial.weaponReadiness[order.mountId][order.gun].lastFiredTurn;
 assert.ok(before<1);
 s=step(s,'p1',{type:'fire',fire:{shots:[],mineShots:[order]}});
 let journal=[...s.journal];
 while(s.turn===1&&s.phase==='fire_commit'){s=step(s,requiredActors(s)[0],{type:'fire',fire:{shots:[]}});journal.push(...s.journal);}
 if(s.turn===1&&s.phase==='fire_resolution'&&!s.combatStarted){for(let n=0;n<2&&s.phase==='fire_resolution'&&!s.combatStarted;n++){s=step(s,requiredActors(s)[0],{type:'defence',assignments:[],directions:{}});journal.push(...s.journal);}}
 assert.equal(s.minefield.mines[0].destroyed,true);
 assert.equal(s.ships[0].private_state.trial.weaponReadiness[order.mountId][order.gun].lastFiredTurn,1);
 assert.ok(journal.some(x=>x.type==='stationary_mine_fire'&&x.hit&&x.damage>0));
 assert.deepEqual(battleView(s,'p1').minefield.contacts,[]);
});
test('server rejects hidden, launched, duplicate, unauthorised and client-supplied mine damage orders',()=>{
 const s=ready(),ship=s.ships[0],order=orderFor(s),f=s.minefield;
 assert.throws(()=>validateMineShots(s,ship,[{...order,damage:999}]),/Invalid mine shot/);
 assert.throws(()=>validateMineShots(s,ship,[order,order]),/only be declared once/);
 assert.throws(()=>validateMineShots(s,ship,[order],[{...order,role:'defensive'}]),/only be declared once/);
 const saved=structuredClone(f.seen);delete f.seen.p1;
 assert.deepEqual(mineShotOptions(s,ship),[]);assert.throws(()=>validateMineShots(s,ship,[order]),/detected stationary/);
 f.seen=saved;f.mines[0].launched=true;assert.throws(()=>validateMineShots(s,ship,[order]),/detected stationary/);
 f.mines[0].launched=false;ship.private_state.trial.weaponReadiness[order.mountId][order.gun].lastFiredTurn=s.turn;assert.throws(()=>validateMineShots(s,ship,[order]),/Gun not ready|rearming/);
});
test('general and specific EW are cumulative, but only specific lock removes doubled range; fighter-only FC uses minus four',()=>{
 const mine={kind:'proximity',signature:4};
 const base={mine,rangePenalty:-3,fireControl:[2,2,4],visible:true};
 assert.equal(mineAttackNumber(base),4);
 assert.equal(mineAttackNumber({...base,generalLock:6}),10);
 assert.equal(mineAttackNumber({...base,generalLock:6,specificEW:1}),14);
 assert.equal(mineAttackNumber({...base,fireControl:[null,null,4]}),2);
});
test('miss consumes charge, resolution replay does not roll twice, and prior ballistic damage cancels lost guns',()=>{
 const s=ready(),ship=s.ships[0],order=orderFor(s);
 s.declarations=[{playerId:'p1',fire:{shots:[],mineShots:validateMineShots(s,ship,[order])}}];s.phase='fire_resolution';
 resolveStationaryMineFire(s,()=>20);assert.equal(s.minefield.mines[0].destroyed,false);
 assert.equal(ship.private_state.trial.weaponReadiness[order.mountId][order.gun].lastFiredTurn,1);
 const saved=JSON.parse(JSON.stringify(s));resolveStationaryMineFire(saved,()=>{throw Error('unexpected reroll')});
 const b=ready(),u=b.ships[0],o=orderFor(b);b.declarations=[{playerId:'p1',fire:{shots:[],mineShots:validateMineShots(b,u,[o])}}];b.phase='fire_resolution';
 u.private_state.trial.powerAllocation.deactivated.push(o.mountId);resolveStationaryMineFire(b,()=>{throw Error('destroyed gun may not fire')});
 assert.equal(b.minefield.mines[0].destroyed,false);assert.ok(u.private_state.trial.weaponReadiness[o.mountId][o.gun].lastFiredTurn<1);
});

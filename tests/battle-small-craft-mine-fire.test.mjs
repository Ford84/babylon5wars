import test from 'node:test';
import assert from 'node:assert/strict';
import {createBattle,executeBattle,battleView} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {newFighterFlight} from '../shared/centauri-combat-data.mjs';
import {LARISI} from '../shared/combat-flyers.mjs';
import {smallCraftMineOptions,validateSmallCraftMineOrders,resolveSmallCraftMineFire} from '../shared/battle-small-craft-mine-fire.mjs';
const players=[{user_id:'p1'},{user_id:'p2'}];
const rows=[{id:'a',owner_id:'p1',label:'Alpha',q:1,r:1,facing:1},{id:'b',owner_id:'p2',label:'Beta',q:14,r:14,facing:4}].map(x=>({...x,private_state:{trial:newVorchanTrialState(x.id,x.owner_id,x.q,x.r,x.facing)}}));
const config={research:true,combatResearch:true,dewActivationResearch:true,dewShipCombatResearch:true,mixedCombatResearch:true,fields:[{ownerId:'p2',budget:180,zone:[{q:11,r:1},{q:12,r:1},{q:13,r:1}],mines:[{id:'hidden',cardId:'rakir',q:13,r:1,targetRanges:{medium:1}},{id:'mine',cardId:'acar-a',q:11,r:1,targetRanges:{medium:5}},{id:'explosive',cardId:'rakir',q:12,r:1,targetRanges:{medium:1}}]}]};
function fixture(){
 const s=createBattle(rows,players,'standard',{operations:true,minefieldResearch:config,combatFlow:'automatic'});
 s.phase='fighter_orders';s.fighterOrders={};s.flyerOrders={};s.capturedPilotOrders={};s.locks={};s.unitLocks={};s.unitPhaseLocks={};
 const f={...newFighterFlight('centauri-sentri-v3-2e-sf',3),id:'flight',label:'Sentri',kind:'fighter-flight',owner_id:'p1',carrierId:'a',status:'deployed',q:10,r:1,facing:1,speed:0,movement:{turn:1,remaining:0,complete:true}};
 const c=s.shuttles.find(x=>x.owner_id==='p1');
 Object.assign(c,{status:'deployed',craftType:LARISI.id,stats:structuredClone(LARISI),q:10,r:1,facing:1,speed:0,movement:{turn:1,remaining:0,complete:true},weaponHistory:{}});
 s.fighterFlights=[f];s.minefield.seen={p1:{mine:{firstSeenTurn:1},explosive:{firstSeenTurn:1}}};s.minefield.turn=1;s.minefield.general={flight:{mine:2}};
 return {s,f,c};
}
const fighterOrder={attackerId:'flight',mineId:'mine',weaponId:'primary'};
test('only detected stationary enemy mines are offered; ordinary fighter and armed shuttle arcs are checked',()=>{
 const {s,f,c}=fixture();const opts=smallCraftMineOptions(s,'p1');
 assert.ok(opts.some(o=>o.attackerId===f.id&&o.mineId==='mine'&&o.weaponId==='primary'));
 assert.ok(opts.some(o=>o.attackerId===c.id&&o.mineId==='mine'&&o.gun===1));
 assert.ok(opts.every(o=>o.mineId!=='hidden'&&!Object.hasOwn(o,'signature')&&!Object.hasOwn(o,'toHit')));
 assert.throws(()=>validateSmallCraftMineOrders(s,'p1',[{...fighterOrder,mineId:'hidden'}]),/detected stationary/);
 assert.throws(()=>validateSmallCraftMineOrders(s,'p2',[fighterOrder]),/active craft/);
 f.facing=4;assert.throws(()=>validateSmallCraftMineOrders(s,'p1',[fighterOrder]),/firing arc/);
 f.facing=1;s.minefield.mines.find(m=>m.id==='mine').destroyed=true;assert.throws(()=>validateSmallCraftMineOrders(s,'p1',[fighterOrder]),/detected stationary/);
});
test('fighter mine orders share weapon reservations with attacks and defensive fire; shuttle guns cannot be reused',()=>{
 const {s,c}=fixture(),flyer={attackerId:c.id,mineId:'mine',gun:1};
 assert.throws(()=>validateSmallCraftMineOrders(s,'p1',[fighterOrder],[{attackerId:'flight',role:'defensive',weaponId:'primary'}]),/only be committed once/);
 assert.throws(()=>validateSmallCraftMineOrders(s,'p1',[fighterOrder,fighterOrder]),/only be committed once/);
 assert.throws(()=>validateSmallCraftMineOrders(s,'p1',[flyer],[],[{attackerId:c.id,gun:1,targetId:'b'}]),/only be committed once/);
 assert.deepEqual(validateSmallCraftMineOrders(s,'p1',[fighterOrder,flyer]),[fighterOrder,flyer]);
});
test('actual fighter order command commits privately and both shots settle once across saved state',()=>{
 let {s,c}=fixture();const flyer={attackerId:c.id,mineId:'mine',gun:1};
 const accepted=executeBattle(s,'p1',{type:'fighter-orders',orders:[],flyerOrders:[],smallCraftMineOrders:[fighterOrder,flyer]},()=>1);
 assert.deepEqual(accepted.smallCraftMineOrders.p1,[fighterOrder,flyer]);
 s=JSON.parse(JSON.stringify(accepted));s.phase='fire_resolution';
 const events=[];const die=(n,ctx)=>{events.push(ctx?.label);return ctx?.label==='Small Craft Mine Attack'?1:n;};
 resolveSmallCraftMineFire(s,die);
 const shots=s.journal.filter(x=>x.type==='small_craft_mine_fire');assert.equal(shots.length,2);
 assert.equal(s.fighterFlights[0].weaponHistory.primary,1);assert.equal(s.shuttles.find(x=>x.id===c.id).weaponHistory[1],1);
 assert.equal(s.minefield.mines.find(m=>m.id==='mine').destroyed,true);
 const saved=JSON.parse(JSON.stringify(s));resolveSmallCraftMineFire(saved,()=>{throw Error('unexpected reroll')});assert.deepEqual(saved,s);
});
test('general detection surplus is local, doubles range penalty without a specific lock, and a destroyed earlier-tier mine cannot be fired on',()=>{
 const {s,f}=fixture();s.smallCraftMineOrders={p1:[fighterOrder]};const a=structuredClone(s),b=structuredClone(s);delete b.minefield.general.flight;
 resolveSmallCraftMineFire(a,()=>20);resolveSmallCraftMineFire(b,()=>20);
 const shot=x=>x.journal.find(e=>e.type==='small_craft_mine_fire');assert.equal(shot(a).toHit-shot(b).toHit,2);
 const dead=structuredClone(s);dead.minefield.mines.find(m=>m.id==='mine').destroyed=true;resolveSmallCraftMineFire(dead,()=>{throw Error('destroyed target reroll')});assert.equal(dead.fighterFlights[0].weaponHistory?.primary,undefined);
});

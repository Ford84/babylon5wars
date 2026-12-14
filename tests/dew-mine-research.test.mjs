import test from 'node:test';
import assert from 'node:assert/strict';
import {createBattle,executeBattle,battleView} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {recordDewMovementEnd,closeDewActivationResearchTurn} from '../shared/battle-dew-mines.mjs';
import {CENTAURI_MINE_CARDS} from '../shared/minefield-scenario.mjs';
import {mineMovementEnd} from '../shared/mine-attack-lifecycle.mjs';
import {dewWeaponProfile,prepareDewFire,rollDewFire} from '../shared/dew-mine-fire.mjs';
import {effectiveMineSignature,mineDamage} from '../shared/specialist-warfare.mjs';
const players=[{user_id:'p1'},{user_id:'p2'}];
const rows=[{id:'a',owner_id:'p1',label:'Alpha',q:1,r:1,facing:1},{id:'b',owner_id:'p2',label:'Beta',q:14,r:14,facing:4}].map(x=>({...x,private_state:{trial:newVorchanTrialState(x.id,x.owner_id,x.q,x.r,x.facing)}}));
const config={research:true,dewActivationResearch:true,fields:[{ownerId:'p2',budget:120,zone:[{q:11,r:1}],mines:[{id:'hidden-acar',cardId:'acar-a',q:11,r:1,targetRanges:{capital:5,medium:5}}]}]};
const make=(cfg=config)=>createBattle(rows,players,'standard',{operations:true,minefieldResearch:cfg});
const step=(s,p,c,n=5)=>executeBattle(JSON.parse(JSON.stringify(s)),p,c,()=>n);
const raw=(cardId='acar-a')=>({...CENTAURI_MINE_CARDS[cardId],cardId,id:'m',side:'p2',q:8,r:8,targetRanges:{capital:5,medium:5,fighter:1},active:false,destroyed:false,marked:0});
const target=(extra={})=>({id:'a',side:'p1',q:5,r:8,targetClass:'capital',...extra});
const activate=(cardId='acar-a',turn=1)=>mineMovementEnd(raw(cardId),target(),turn).mine;
const context={turn:1,targetId:'a',targetClass:'capital',baseDefence:16,defensiveEW:3};
test('actual movement ending, not crossing, activates the first DEW target; no roster or trigger parameters leak',()=>{
 let s=make();s.ships[0].speed=6;
 for(const p of ['p1','p2'])s=step(s,p,{type:'power'});
 s=step(s,'p1',{type:'initiative'},2);s=step(s,'p2',{type:'initiative'},19);
 s=step(s,'p1',{type:'ew'});s=step(s,'p2',{type:'ew'});
 for(const p of ['p1','p2'])s=step(s,p,{type:'jump',open:false});
 assert.equal(s.phase,'movement');assert.deepEqual(battleView(s,'p1').minefield.contacts,[]);
 s=step(s,'p1',{type:'move',action:{type:'advance',hexes:5}});
 assert.equal(s.ships[0].q,6);assert.equal(s.minefield.mines[0].active,false);assert.deepEqual(battleView(s,'p1').minefield.contacts,[]);
 s=step(s,'p1',{type:'move',action:{type:'advance',hexes:1}});
 if(!s.minefield.mines[0].active)s=step(s,'p1',{type:'movement-done'});
 const m=s.minefield.mines[0];assert.equal(m.active,true);assert.equal(m.pending.targetId,'a');assert.equal(m.pending.targetClass,'capital');assert.equal(m.lastFiredTurn,undefined);assert.equal(effectiveMineSignature(m),1);
 assert.deepEqual(battleView(s,'p1').minefield.contacts,[{id:'hidden-acar',q:11,r:1,active:true}]);
 assert.equal(JSON.stringify(battleView(s,'p1').minefield).includes('targetRanges'),false);
 const saved=JSON.parse(JSON.stringify(s));assert.deepEqual(recordDewMovementEnd(saved,saved.ships[0]),[]);assert.equal(saved.minefield.mines[0].pending.targetId,'a');
 closeDewActivationResearchTurn(saved);assert.equal(saved.minefield.mines[0].pending,undefined);assert.equal(saved.minefield.mines[0].active,true);
});
test('DEW activation-only flag cannot silently admit explosive combat or non-DEW mines',()=>{
 assert.throws(()=>make({...config,combatResearch:true}),/separate/);
 const invalid=structuredClone(config);invalid.fields[0].mines[0].cardId='karan';assert.throws(()=>make(invalid),/DEW-only/);
 const ordinary=structuredClone(config);delete ordinary.dewActivationResearch;ordinary.combatResearch=true;assert.throws(()=>make(ordinary),/DEW combat remains outside/);
});
test('Acar weapon profiles reuse original cards and fastest printed arming, not captor mechanics',()=>{
 const a=dewWeaponProfile('acar-a'),b=dewWeaponProfile('acar-b');
 assert.deepEqual([a.weaponId,a.rechargeTurns,a.fireControl,a.rangePenaltyPerHex,a.accuracy],['particle-projector',2,[2,2,1],-1,3]);
 assert.deepEqual([b.weaponId,b.rechargeTurns,b.fireControl,b.rangePenaltyPerHex,b.accuracy],['light-particle-beam',1,[3,3,3],-2,4]);
 for(const p of [a,b]){assert.equal(p.arcDegrees,360);assert.equal(p.defensiveFire,false);assert.equal(p.interceptable,true);assert.equal(p.category,'particle');assert.deepEqual(p.damageDice,{count:1,sides:10,bonus:4,perHex:0});}
 assert.throws(()=>dewWeaponProfile('karan'),/Unknown reviewed/);
});
test('DEW conventional fire uses ordinary degrading interception and source weapon damage',()=>{
 const mine=activate(),def={...context,intercepts:[{gunId:'a:1',base:-3},{gunId:'a:2',base:-3}]};
 const a=prepareDewFire(mine,def);assert.equal(a.range,3);assert.equal(a.interception.total,-5);assert.equal(a.toHit,10);
 assert.equal(prepareDewFire(mine,{...def,lockOn:false}).toHit,7);
 const calls=[],r=rollDewFire(mine,def,n=>{calls.push(n);return n===20?10:6;});
 assert.deepEqual(calls,[20,10]);assert.equal(r.hit,true);assert.equal(r.damage,10);assert.equal(r.mine.destroyed,false);assert.equal(r.mine.lastFiredTurn,1);assert.equal(r.mine.pending,undefined);assert.equal(r.damageOrder.weaponCategory,'particle');assert.equal(mine.lastFiredTurn,undefined);
 assert.equal(mineMovementEnd(r.mine,target(),2),null);assert.ok(mineMovementEnd(r.mine,target(),3));
 const b=rollDewFire(activate('acar-b'),context,n=>n);assert.equal(b.fired,true);assert.equal(b.hit,false);assert.ok(mineMovementEnd(b.mine,target(),2));
});
test('impossible DEW fire spends no readiness or dice; destroyed mine cannot prepare a shot',()=>{
 const mine=activate(),r=rollDewFire(mine,{...context,defensiveEW:30},()=>{throw Error('unexpected die');});
 assert.equal(r.fired,false);assert.equal(r.roll,null);assert.equal(r.mine.lastFiredTurn,undefined);assert.ok(mineMovementEnd(r.mine,target(),2));
 const damaged=mineDamage(mine,6);assert.equal(damaged.destroyed,true);assert.throws(()=>prepareDewFire(damaged,context),/No current/);
 assert.throws(()=>prepareDewFire(mine,{...context,targetId:'b'}),/No current/);
});

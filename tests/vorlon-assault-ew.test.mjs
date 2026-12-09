import test from 'node:test';
import assert from 'node:assert/strict';
import {newFighterFlight,resolveFlightAttack} from '../shared/centauri-combat-data.mjs';
import {fighterFlightData} from '../shared/fighter-catalog.mjs';
import {elintAttackEffects,ewKey,individualFighterLoans,disruptionQueue} from '../shared/elint.mjs';
import {fighterAttackModifiers} from '../shared/fighter-targeting.mjs';
import {normaliseFighterExchange,fighterExchangePrompt} from '../shared/fighter-combat.mjs';
const A='vorlon-assault-fighter-v2-2e-sf2',H='vorlon-heavy-fighter-v2-2e-sf',S='vorlon-scout-v2-2e-sf';
function flight(id,owner,q,type=A){return {...newFighterFlight(type,type===A?1:6),id,owner_id:owner,kind:'fighter-flight',status:'deployed',q,r:5,facing:0};}
function scout(id,owner,q,offensive={},defensive={}){return {id,owner_id:owner,q,r:5,facing:0,public_state:{libraryId:S},private_state:{trial:{libraryId:S,ewAllocation:{turn:1,offensive,defensive:0,elint:{defensive}}}}};}
test('each individual uses a full lock-on key and full rate non-stacking offensive support',()=>{
 const a=flight('a','p1',5),b=flight('b','p2',8),c=flight('c','p1',5);
 const x=scout('x','p1',4,{a:1,b:8}),y=scout('y','p1',4,{a:1,b:6});
 const units=[a,b,c,x,y],args={shooter:a,target:b,units,initial:units,baseDefence:10};
 assert.notEqual(ewKey(a),ewKey(c));
 const e=elintAttackEffects(args);assert.equal(e.offensive,4);assert.equal(e.offensiveScoutId,'x');assert.equal(e.ownOffensive,0);
 assert.equal(elintAttackEffects({...args,shooter:c}).offensive,0);
 assert.equal(elintAttackEffects({...args,initial:units.map(u=>u.id==='x'||u.id==='y'?{...u,q:80}:u)}).offensive,0);
 assert.equal(elintAttackEffects({...args,disruptions:[{scoutId:'y',targetId:'a',removed:{b:9}}]}).offensive,4);
});
test('loaned defensive EW applies against individual craft and does not duplicate offensive bonus',()=>{
 const a=flight('a','p1',5),b=flight('b','p2',8),x=scout('x','p1',4,{a:1,b:8}),y=scout('y','p2',9,{}, {b:6});
 const units=[a,b,x,y],context={units,initial:units};
 assert.deepEqual(individualFighterLoans({attacker:a,target:b,defence:2,turn:1,context}),{loanedOffensiveEW:4,loanedDefensiveEW:2});
 const w=fighterFlightData(A).weapon,args={attacker:a,target:b,weapon:w,range:3,defence:10,targetSizeIndex:2};
 const ordinary=fighterAttackModifiers(args),supported=fighterAttackModifiers({...args,ewContext:context});
 assert.equal(supported.ew.offensive,ordinary.ew.offensive);assert.equal(supported.ew.elintOffensive,4);assert.equal(supported.ew.elintDefensive,-3);
 assert.equal(supported.chanceToHit,ordinary.chanceToHit+1);
});
test('incoming individual damage resolves automatically; ordinary flight still chooses slot',()=>{
 const a=flight('a','p1',5),b=flight('b','p2',8),ordinary=flight('h','p2',8,H);
 const attack=target=>({attackId:'attack',attackerId:a.id,targetId:target.id,defenderId:target.owner_id,direction:'forward',volleys:[[10],[10]],result:{linked:false},weaponCategory:'particle',weaponOrigin:'first-one'});
 const exchange=target=>({flights:[a,target],attacks:[attack(target)],turn:1,attackIndex:0,volleyIndex:0,damageLog:[]});
 const resolved=normaliseFighterExchange(exchange(b));assert.equal(fighterExchangePrompt(resolved),null);assert.equal(resolved.damageLog.length,2);assert.ok(resolved.flights[1].fighters[0].damage>0);
 assert.ok(fighterExchangePrompt(normaliseFighterExchange(exchange(ordinary))));
 const weapon=fighterFlightData(A).weapon;assert.equal(resolveFlightAttack(a,10,10,weapon).hits,1);assert.equal(resolveFlightAttack(a,10,11,weapon).hits,0);
});

test('scout link disruption and later range prevent ship-rate loans',()=>{
 const a=flight('a','p1',5),b=flight('b','p2',8),x=scout('x','p1',4,{a:1,b:8}),y=scout('y','p2',6,{});const units=[a,b,x,y];
 const args={shooter:a,target:b,units,initial:units,baseDefence:10};
 assert.equal(elintAttackEffects({...args,disruptions:[{scoutId:'y',targetId:'x',removed:{a:1}}]}).offensive,0);
 assert.equal(elintAttackEffects({...args,units:units.map(u=>u.id==='x'?{...u,q:80}:u)}).offensive,0);
});

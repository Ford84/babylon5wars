import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile} from '../shared/hull-registry.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
import {initialiseChameleon,revealChameleon} from '../shared/chameleon-sensors.mjs';
import {cssStagedRow,cssProgrammingOptions,cssOwnerProgramming,programCSSStagedShip,cssStagingShips} from '../shared/chameleon-programming.mjs';
import {cssBattleInspection} from '../worker/chameleon-inspection.mjs';
import {cssResearchPersistenceStatements} from '../worker/chameleon-persistence.mjs';
import {battlePersistenceStatements} from '../worker/battle-persistence.mjs';
const apparent=getBuiltinShip('centauri-vorchan-v3-2e-sf'),capital=hullProfile('centauri-centurion-v2-2e-sf');
const real={...capital,elint:true,chameleonSensors:{sensorSystemId:capital.scs.systems.find(s=>s.kind==='sensor').id}};
const lookup=id=>[real,apparent].find(h=>h.id===id),catalogue=[real,apparent];
const game={id:'game',status:'setup',turn:1,revision:5,host_id:'p1'};
const make=(id,owner,h)=>({id,owner_id:owner,game_id:game.id,label:h.name,q:owner==='p1'?0:12,r:0,facing:0,speed:0,public_state_json:JSON.stringify({libraryId:h.id,combatPoints:999}),private_state_json:JSON.stringify({trial:{libraryId:h.id}})});
const rows=[make('a','p1',apparent),make('b','p2',real)];
const command={shipId:'b',expectedRevision:5,disguiseHullId:apparent.id,preferences:[real.chameleonSensors.sensorSystemId,'forward']};
const program=(overrides={})=>programCSSStagedShip({game,row:rows[1],actorId:'p2',command,lookup,catalogue,...overrides});
test('owner-only programming validates reviewed hulls, revision and defender preferences',()=>{
 assert.equal(cssStagedRow(rows[1],lookup),true);assert.equal(cssStagedRow(rows[0],lookup),false);
 assert.deepEqual(cssProgrammingOptions(real,catalogue).map(h=>h.id),[apparent.id]);
 assert.equal(cssOwnerProgramming(rows,'p1',lookup,catalogue).length,0);
 assert.equal(cssOwnerProgramming(rows,'p2',lookup,catalogue)[0].programmed,false);
 const saved=program();
 assert.equal(saved.trial.chameleonDisguiseHullId,apparent.id);
 assert.deepEqual(saved.trial.chameleonDefenderPreferences,command.preferences);
 assert.equal(JSON.parse(rows[1].private_state_json).trial.chameleonDisguiseHullId,undefined);
 assert.throws(()=>program({actorId:'p1'}),/own eligible/);
 assert.throws(()=>program({game:{...game,status:'active'}}),/locked/);
 assert.throws(()=>program({command:{...command,expectedRevision:4}}),/stale/);
 assert.throws(()=>program({command:{...command,disguiseHullId:real.id}}),/eligible/);
 assert.throws(()=>program({command:{...command,preferences:['forged']}}),/preferences/);
 assert.throws(()=>program({command:{...command,damage:{}}}),/Invalid/);
 assert.equal(program({command:{...command,disguiseHullId:null}}).trial.chameleonDisguiseHullId,null);
});
test('blind staging hides opposing real hull, cost and private programme even from host',()=>{
 const saved=[rows[0],{...rows[1],private_state_json:JSON.stringify(program())}];
 const host=cssStagingShips(saved,'p1'),owner=cssStagingShips(saved,'p2');
 assert.equal(host[1].label,'Unidentified Vessel');assert.deepEqual(host[1].public_state,{});
 assert.equal(host[1].private_state,undefined);
 assert.equal(JSON.stringify(host).includes(real.id),false);
 assert.equal(owner[1].private_state.trial.chameleonDisguiseHullId,apparent.id);
 assert.equal(owner[0].public_state.libraryId,undefined);
});
function state(){
 const ships=rows.map((r,i)=>({id:r.id,owner_id:r.owner_id,label:r.label,q:r.q,r:r.r,facing:r.facing,speed:r.speed,public_state:JSON.parse(r.public_state_json),private_state:{trial:{libraryId:i?real.id:apparent.id,condition:newCondition(i?real.id:apparent.id)}}}));
 ships[1].private_state.trial.chameleon={...initialiseChameleon(real,apparent,newCondition(apparent.id).damage),combatJournal:[{turn:1,marker:'owner-only-journal'}]};
 return {turn:1,phase:'movement',status:'active',mapPreset:'standard',mapEnvironment:'normal-space',ships,journal:[],diceTransaction:{secret:'private-tape'}};
}
const members=[{user_id:'p1',display_name:'Host',role:'host'},{user_id:'p2',display_name:'Guest',role:'player'}];
test('inspection and export select viewer-specific hull/SCS, no raw snapshot or host override',async()=>{
 const s=state(),request=(viewer,route,method='GET')=>cssBattleInspection({req:new Request('https://example.test/api/games/game'+(route?'/'+route:''),{method}),db:null,game:{...game,status:'active'},members,user:{id:viewer},route,state:s});
 const enemy=await (await request('p1')).json(),own=await (await request('p2')).json();
 assert.equal(enemy.ships[1].public_state.libraryId,apparent.id);
 assert.equal(enemy.ships[1].public_state.damage.libraryId,apparent.id);
 assert.equal(own.ships[1].public_state.libraryId,real.id);
 assert.equal(JSON.stringify(enemy).includes(real.id),false);
 assert.equal(JSON.stringify(enemy).includes('owner-only-journal'),false);
 assert.equal(JSON.stringify(own).includes('owner-only-journal'),true);
 assert.equal(JSON.stringify(own).includes('private-tape'),false);
 assert.deepEqual(await (await request('p1','export')).json(),enemy);
 assert.equal((await request('p1','ship-image')).status,409);
 assert.equal((await request('not-a-member')).status,403);
 assert.equal((await request('p2','battle-command','POST')).status,409);
 s.ships[1].private_state.trial.chameleon=revealChameleon(s.ships[1].private_state.trial.chameleon,'proximity',1);
 assert.equal((await (await request('p1')).json()).ships[1].public_state.libraryId,real.id);
});
test('research persistence keeps real identity in authoritative snapshot only and filters event data',()=>{
 const s=state(),db={prepare:sql=>({bind:(...values)=>({sql,values})})};
 const events=[{turn:1,phase:'movement',type:'power_committed',secret:'owner-only-journal'},{turn:1,phase:'movement',type:'ship_moved',shipId:'b',q:12,r:0,facing:0,speed:0,secret:real.id}];
 const args={gameId:game.id,state:s,revision:6,stored:{revision:5},events,actorId:'p2'};
 assert.throws(()=>battlePersistenceStatements(db,args),/CSS persistence/);
 const statements=cssResearchPersistenceStatements(db,args),[snapshot,...publicWrites]=statements;
 assert.ok(snapshot.sql.includes('battle_states'));
 assert.ok(JSON.stringify(snapshot).includes(real.id));
 assert.ok(JSON.stringify(snapshot).includes('private-tape'));
 assert.equal(JSON.stringify(publicWrites).includes(real.id),false);
 assert.equal(JSON.stringify(publicWrites).includes('owner-only-journal'),false);
 assert.equal(publicWrites.filter(x=>x.sql.includes('INSERT INTO events')).length,1);
 assert.equal(publicWrites.filter(x=>x.sql.includes('UPDATE ships')).length,2);
});
test('restricted event inspection does not return historical private payloads',async()=>{
 const data=[{id:'1',turn:1,phase_id:'movement',event_type:'power_committed',public_json:JSON.stringify({type:'power_committed',allocation:{secret:true}})},{id:'2',turn:1,phase_id:'movement',event_type:'ship_moved',public_json:JSON.stringify({type:'ship_moved',turn:1,phase:'movement',shipId:'b',q:12,secret:true})}];
 const db={prepare:()=>({bind:()=>({all:async()=>({results:data})})})};
 const res=await cssBattleInspection({req:new Request('https://example.test/events'),db,game,members,user:{id:'p1'},route:'events',state:state()});
 const events=await res.json();
 assert.equal(events.length,1);assert.equal(events[0].id,'2');assert.equal(JSON.stringify(events).includes('secret'),false);
});

import {cssPublicEvents} from '../shared/chameleon-privacy.mjs';
test('observable launch and recovery logs do not disclose private aboard fragment or servicing',()=>{
 const base={turn:2,phase:'hangar',shipId:'b'};
 const e=cssPublicEvents([
  {...base,type:'fighter_flight_launched',flightId:'deployed-1',from:'secret-aboard',count:6,slots:[1,2,3,4,5,6],q:4,r:4,facing:0,speed:0},
  {...base,type:'fighters_recovered',flightId:'secret-landing',from:'deployed-1',count:6},
  {...base,type:'fighter_ammunition_reloaded',remaining:100},
  {...base,type:'fighter_lost_in_hangar',flightId:'secret-lost'}
 ]);
 assert.equal(e.length,2);assert.equal(e[1].flightId,'deployed-1');assert.ok(!JSON.stringify(e).includes('secret'));assert.equal(e[0].slots,undefined);
 assert.deepEqual(cssPublicEvents(e),e);
});

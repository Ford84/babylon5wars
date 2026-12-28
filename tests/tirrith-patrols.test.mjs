import test from 'node:test';
import assert from 'node:assert/strict';
import {MAP_PRESETS,boardContains} from '../shared/battle-setup.mjs';
import {hexDistance} from '../shared/phases.mjs';
import {TFS_FIGHTER_IDS} from '../shared/fighter-catalog.mjs';
import {tirrithStationHex,tirrithGateHex} from '../shared/tirrith-layout.mjs';
import {TIRRITH_PATROL_ROSTER,generateTirrithPatrols,tirrithPatrolRoute,advanceTirrithPatrols,tirrithPatrolContacts,tirrithPatrolMarkers,finishTirrithPatrolTurn} from '../shared/tirrith-patrols.mjs';
import {registerTirrithStation} from '../shared/tirrith-system.mjs';
import station from '../shared/ships/civilian/civilian-freedom-station-2258.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {createBattle} from '../shared/automated-battle.mjs';

test('route follows adjacent legal hexes between the fixed installations',()=>{
 const route=tirrithPatrolRoute();
 assert.deepEqual(route[0],tirrithStationHex());
 assert.deepEqual(route.at(-1),tirrithGateHex());
 assert.equal(route.length,117);
 route.forEach((h,i)=>{
  assert.ok(boardContains(MAP_PRESETS.tirrith_system,h));
  if(i)assert.equal(hexDistance(h,route[i-1]),1);
 });
});
test('generation supports either patrol alone or both and preserves exact fighter counts',()=>{
 const onlyCarrier=generateTirrithPatrols('station-owner',()=>0);
 const onlyFighter=generateTirrithPatrols('station-owner',(()=>{const xs=[0,0.9,0,0];return ()=>xs.shift()??0;})());
 const both=generateTirrithPatrols('station-owner',()=>0.9);
 assert.deepEqual(onlyCarrier.patrols.map(p=>p.mode),['patrol','standby']);
 assert.deepEqual(onlyFighter.patrols.map(p=>p.mode),['standby','patrol']);
 assert.deepEqual(both.patrols.map(p=>p.mode),['patrol','patrol']);
 const [,doubleV,gorith,starSnake]=TFS_FIGHTER_IDS;
 assert.deepEqual(TIRRITH_PATROL_ROSTER[0].escorts,[gorith,starSnake]);
 assert.equal(Object.values(TIRRITH_PATROL_ROSTER[0].carried)[0]*6,24);
 assert.deepEqual(TIRRITH_PATROL_ROSTER[1].escorts,[gorith,doubleV,starSnake]);
 assert.throws(()=>generateTirrithPatrols(null),/owner/);
});
test('patrols move at fixed speed, reverse before installations and leave standby in place',()=>{
 const s=generateTirrithPatrols('p',()=>0);
 const [moving,standby]=s.patrols,original={...standby};
 moving.index=2;moving.direction=-1;
 advanceTirrithPatrols(s);
 assert.equal(moving.index,4);assert.equal(moving.direction,1);
 assert.deepEqual(standby,original);
 for(let i=0;i<100;i++)advanceTirrithPatrols(s);
 assert.ok(moving.index>0&&moving.index<116);
});
test('actual hostile fire near the fighter patrol transfers six-fighter flights to station owner once',()=>{
 const state=generateTirrithPatrols('p1',()=>0);
 const p=state.patrols[1],battle={tirrithPatrols:state,turn:3,phase:'adjust',journal:[],
  ships:[{id:'a',owner_id:'p1',q:p.q,r:p.r},{id:'b',owner_id:'p2',q:p.q,r:p.r}],attacks:[{shipId:'b',targetId:'a'}],fighterFlights:[]};
 assert.equal(tirrithPatrolContacts(state,{...battle,attacks:[]}).length,0);
 finishTirrithPatrolTurn(battle);
 assert.equal(p.status,'transferred');
 assert.equal(battle.fighterFlights.length,3);
 assert.ok(battle.fighterFlights.every(f=>f.owner_id==='p1'&&f.fighters.length===6&&f.status==='deployed'));
 finishTirrithPatrolTurn(battle);
 assert.equal(battle.fighterFlights.length,3);
 assert.equal(tirrithPatrolMarkers(state).length,1);
});
test('missing carrier hull is reported and never substituted or duplicated',()=>{
 const state=generateTirrithPatrols('p1',()=>0),p=state.patrols[0];
 const battle={tirrithPatrols:state,turn:2,phase:'adjust',journal:[],ships:[
  {id:'a',owner_id:'p1',q:p.q,r:p.r},{id:'b',owner_id:'p2',q:p.q,r:p.r}],attacks:[{shipId:'b',targetId:'a'}],fighterFlights:[]};
 finishTirrithPatrolTurn(battle);finishTirrithPatrolTurn(battle);
 assert.equal(p.status,'en-route');assert.equal(p.awaitingCarrier,true);
 assert.equal(battle.journal.filter(j=>j.type==='tirrith_patrol_carrier_pending').length,1);
 assert.equal(battle.fighterFlights.length,3);
 assert.ok(battle.fighterFlights.every(f=>f.id.startsWith(state.patrols[1].id)));
});
test('Tirrith battle initializes patrols with the selected station controller',()=>{
 const players=[{user_id:'p1'},{user_id:'p2'}];
 const enemy={id:'enemy',owner_id:'p2',label:'Enemy',q:60,r:45,facing:1,speed:0,
  private_state:{trial:newVorchanTrialState('enemy','p2',60,45,1)}};
 const rows=registerTirrithStation([enemy],players,'tirrith_system',{ownerId:'p1'},station);
 const s=createBattle(rows,players,'tirrith_system',{operations:true,initialDie:()=>10});
 assert.equal(s.tirrithPatrols.ownerId,'p1');assert.equal(s.tirrithPatrols.patrols.length,2);
 assert.equal(tirrithPatrolMarkers(s.tirrithPatrols).length,2);
});

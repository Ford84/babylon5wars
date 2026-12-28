import test from 'node:test';
import assert from 'node:assert/strict';
import {MAP_PRESETS,boardContains} from '../shared/battle-setup.mjs';
import {hexDistance} from '../shared/phases.mjs';
import {TFS_FIGHTER_IDS,DELTA_V_SOURCE,DELTA_V_BEAM_SOURCE,DOUBLE_V_SOURCE,fighterAllowedInHangar} from '../shared/fighter-catalog.mjs';
import {carrierHullForTrial} from '../shared/hangar-bays.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {tirrithStationHex,tirrithGateHex} from '../shared/tirrith-layout.mjs';
import {TIRRITH_PATROL_ROSTER,generateTirrithPatrols,tirrithPatrolRoute,advanceTirrithPatrols,tirrithPatrolContacts,tirrithPatrolMarkers,finishTirrithPatrolTurn} from '../shared/tirrith-patrols.mjs';
import {registerTirrithStation} from '../shared/tirrith-system.mjs';
import station from '../shared/ships/civilian/civilian-freedom-station-2258.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {createBattle} from '../shared/automated-battle.mjs';
import {deployTirrithCarrier} from '../shared/tirrith-patrol-deployment.mjs';
import {TIRRITH_CARRIER_ID} from '../shared/tirrith-patrols.mjs';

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
 state.patrols[0].status='transferred';
 const p=state.patrols[1],battle={tirrithPatrols:state,turn:3,phase:'adjust',journal:[],
  ships:[{id:'a',owner_id:'p1',q:p.q,r:p.r},{id:'b',owner_id:'p2',q:p.q,r:p.r}],attacks:[{shipId:'b',targetId:'a'}],fighterFlights:[]};
 assert.equal(tirrithPatrolContacts(state,{...battle,attacks:[]}).length,0);
 finishTirrithPatrolTurn(battle);
 assert.equal(p.status,'transferred');
 assert.equal(battle.fighterFlights.length,3);
 assert.ok(battle.fighterFlights.every(f=>f.owner_id==='p1'&&f.fighters.length===6&&f.status==='deployed'));
 finishTirrithPatrolTurn(battle);
 assert.equal(battle.fighterFlights.length,3);
 assert.equal(tirrithPatrolMarkers(state).length,0);
});
test('carrier contact deploys the registered hull, five Delta-V rails and separate escorts once',()=>{
 const state=generateTirrithPatrols('p1',()=>0),p=state.patrols[0];
 const battle={tirrithPatrols:state,turn:5,phase:'adjust',mapEnvironment:'normal-space',
  scenario:{terrainType:'clear-space',terrainHazards:[]},journal:[],ships:[
  {id:'a',owner_id:'p1',q:p.q,r:p.r},{id:'b',owner_id:'p2',q:p.q,r:p.r}],fighterFlights:[],shuttles:[],
  attacks:[{shipId:'b',targetId:'a'}]};
 const deploy=(b,p,o)=>deployTirrithCarrier(b,p,o,()=>10);
 finishTirrithPatrolTurn(battle,deploy);
 const carrier=battle.ships.find(u=>u.public_state?.libraryId===TIRRITH_CARRIER_ID);
 assert.ok(carrier);assert.equal(carrier.owner_id,'p1');assert.equal(carrier.speed,4);
 const base=hullProfile(TIRRITH_CARRIER_ID),restricted=carrierHullForTrial(base,carrier.private_state.trial);
 assert.ok(fighterAllowedInHangar(restricted,DELTA_V_SOURCE));
 assert.equal(fighterAllowedInHangar(restricted,DELTA_V_BEAM_SOURCE),false);
 assert.equal(fighterAllowedInHangar(restricted,DOUBLE_V_SOURCE),false);
 assert.ok(fighterAllowedInHangar(base,DOUBLE_V_SOURCE));
 const aboard=battle.fighterFlights.filter(f=>f.carrierId===carrier.id);
 assert.equal(aboard.reduce((n,f)=>n+f.fighters.length,0),24);
 assert.ok(aboard.every(f=>f.flightType==='raider-delta-v-v2-2e-rpp'&&f.status==='aboard'));
 const counts=Object.fromEntries(aboard.map(f=>[f.hangarBayId,f.fighters.length]));
 assert.deepEqual(counts,{rail_1:6,rail_2:6,rail_3:6,rail_4:3,rail_5:3});
 const escorts=battle.fighterFlights.filter(f=>f.id.startsWith(p.id+'-escort-'));
 assert.deepEqual(escorts.map(f=>f.flightType),[TFS_FIGHTER_IDS[2],TFS_FIGHTER_IDS[3]]);
 assert.ok(escorts.every(f=>f.owner_id==='p1'&&f.fighters.length===6&&f.status==='deployed'));
 assert.equal(battle.shuttles.filter(s=>s.carrierId===carrier.id).length,2);
 assert.equal(p.status,'transferred');
 finishTirrithPatrolTurn(battle,deploy);
 assert.equal(battle.ships.filter(u=>u.id===carrier.id).length,1);
});
test('carrier deployment failure leaves patrol and battle unchanged',()=>{
 const state=generateTirrithPatrols('p1',()=>0),p=state.patrols[0];
 const battle={tirrithPatrols:state,turn:2,phase:'adjust',journal:[],ships:[
  {id:'a',owner_id:'p1',q:p.q,r:p.r},{id:'b',owner_id:'p2',q:p.q,r:p.r}],attacks:[{shipId:'b',targetId:'a'}],fighterFlights:[]};
 assert.throws(()=>finishTirrithPatrolTurn(battle,()=>{throw new Error('unavailable');}),/unavailable/);
 assert.equal(p.status,'en-route');assert.equal(battle.ships.length,2);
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

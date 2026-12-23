import test from 'node:test';
import assert from 'node:assert/strict';
import {battleView,createBattle,executeBattle,requiredActors} from '../shared/automated-battle.mjs';
import {runPassiveActions} from '../shared/battle-passive.mjs';
import {applyFleetPreset} from '../shared/fleet-presets.mjs';
import {validateFleet} from '../shared/fleet-setup.mjs';
import {VARLA_PRIDO} from '../shared/churio-ships.mjs';
import {PRIMUS} from '../shared/primus.mjs';
import {activeFighterFlights,activeShuttles,shuttleCombatUnit} from '../shared/vorchan-operations.mjs';
import {fighterShipPreview} from '../shared/fighter-ship-combat.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';

const players=[{user_id:'a',role:'host'},{user_id:'b',role:'player'}];
const enemy={ownerId:'b',catalogId:PRIMUS.id,q:17,r:10,facing:0,speed:1,fighterFlights:{}};
const positions=[[14,13],[12,17],[12,19],[12,21],[12,23],[10,19],[10,21]];
const units=s=>[...s.ships,...activeShuttles(s).map(shuttleCombatUnit),...activeFighterFlights(s)]
 .map(u=>({...u,sameHexPrevious:s.approaches?.[u.id]??{}}));

// Use the existing legal defaults for phases outside this scenario's orders.
function defaultCommand(state,actor,view){
 let action;
 runPassiveActions({...state,passivePlayerId:actor},undefined,{
  requiredActors:s=>action?[]:requiredActors(s),
  attackShips:units,
  ccewEligible:s=>s.ships.filter(ship=>view.closeCombatOptions.some(o=>o.shipId===ship.id)),
  executeCommand:(s,id,command)=>{action=command;return {...s,journal:[]};},
 });
 return action;
}

for(const solo of [false,true])test(`complete House Churio ${solo?'solo':'multiplayer'} battle with Sentri and shared dice`,()=>{
 const fleet=applyFleetPreset([enemy],players,'a','standard','free','house-churio').map((e,i)=>i?{
  ...e,q:positions[i-1][0],r:positions[i-1][1],facing:0,speed:0,
 }:e);
 const rows=validateFleet(fleet,players,'standard').map((e,i)=>{
  const hull=getBuiltinShip(e.catalogId);
  return {id:i?'churio-'+i:'enemy',label:e.vesselName??hull.name,owner_id:e.ownerId,q:e.q,r:e.r,facing:e.facing,speed:e.speed,
   private_state:{trial:{libraryId:hull.id,shipDataRevision:hull.dataRevision,fighterFlights:e.fighterFlights}}};
 });
 const members=solo?players.map(p=>p.user_id==='b'?{...p,role:'passive'}:p):players;
 let s=createBattle(rows,members,'standard',{operations:true,interactiveDice:true,passivePlayerId:solo?'b':null});
 const events=[];
 let ownershipChecked=false,hiddenChecked=false,steps=0;
 const die=(sides,context)=>sides===20&&context?.label?.includes('Initiative')?10:sides===20?1:Math.min(sides,4);
 while(s.status==='active'&&steps++<600){
  const actor=requiredActors(s)[0];
  assert.ok(actor,`No actor at turn ${s.turn}, ${s.phase}`);
  if(solo)assert.equal(actor,'a');
  const view=battleView(s,actor);
  let action=defaultCommand(s,actor,view);
  const target=s.ships.find(x=>x.id==='enemy');
  if(s.diceRequest&&!ownershipChecked){
   const other=actor==='a'?'b':'a';
   assert.throws(()=>executeBattle(s,other,action,die));
   ownershipChecked=true;
  }
  if(!s.diceRequest&&actor==='a'){
   if(action.type==='hangar'&&action.shipId==='churio-1')action.launchFighters=view.hangars[action.shipId].fighterAboard.slice(0,s.turn===1?2:1).map(x=>x.id);
   if(action.type==='fire'&&action.shipId==='churio-1'&&s.turn===1){
    action.fire.shots=[{shipId:action.shipId,mountId:'twin_13',gun:1,targetId:target.id,role:'offensive',order:1}];
   }
   if(action.type==='fighter-orders'){
    action.orders=activeFighterFlights(s).filter(f=>f.owner_id===actor&&fighterShipPreview(f,target,{turn:s.turn}).allowed)
     .map(f=>({attackerId:f.id,targetId:target.id}));
   }
  }
  try{s=executeBattle(JSON.parse(JSON.stringify(s)),actor,action,die);}
  catch(error){throw new Error(`Turn ${s.turn} ${s.phase}, ${actor}: ${JSON.stringify(action)}`,{cause:error});}
  if(s.phase==='fire_commit'&&s.declarations.some(d=>d.playerId==='a'&&d.fire.shots.length)){
   assert.ok(!battleView(s,'b').declarations.some(d=>d.playerId==='a'));
   hiddenChecked=true;
  }
  events.push(...s.journal);
 }
 assert.equal(s.status,'finished');
 assert.equal(s.winner,'a');
 assert.equal(s.turn,3);
 assert.equal(s.ships.find(x=>x.id==='churio-1').public_state.libraryId,VARLA_PRIDO.id);
 assert.ok(ownershipChecked&&hiddenChecked);
 assert.ok(events.some(e=>e.type==='weapons_fired'&&e.attacks.some(a=>a.mountId==='twin_13'&&a.hit)));
 assert.ok(events.some(e=>e.type==='fighter_ship_attacks'&&e.attacks.length));
 assert.deepEqual(events.filter(e=>e.type==='fighter_flight_launched').map(e=>e.count),[6,6,1]);
 assert.equal(events.some(e=>e.type==='passive_action_completed'&&e.playerId==='b'),solo);
});

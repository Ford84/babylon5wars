import test from 'node:test';
import assert from 'node:assert/strict';
import {fighterFlightData,setFighterScopeResolver} from '../shared/fighter-catalog.mjs';
import {newFighterFlight,resolveFighterVolleys} from '../shared/centauri-combat-data.mjs';
import {fighterOperationalStats,resolveFighterCritical} from '../shared/fighter-support.mjs';
import {commitFighterShieldOrders,fighterShieldState} from '../shared/fighter-shield-configuration.mjs';
import {createBattle,executeBattle} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';

// Synthetic equipment, excluded from the catalogue and fleet selection.
test('ship power commits uniform fighter shields through the battle dispatcher',()=>{
 const id='custom-test:confederation-shield-flight',base=fighterFlightData('centauri-sentri-v3-2e-sf');
 const data={...structuredClone(base),id,fighterShield:{verified:true,armourDelta:2,thrustBonus:3,
  activeDefence:Object.fromEntries(Object.entries(base.defence).map(([k,v])=>[k,v-1]))}};
 setFighterScopeResolver(()=>new Map([[id,data]]));
 try{
  let battle=createBattle([{id:'a',owner_id:'p1',q:3,r:10,facing:0},{id:'b',owner_id:'p2',q:6,r:7,facing:3}]
   .map(x=>({...x,private_state:{trial:newVorchanTrialState(x.id,x.owner_id,x.q,x.r,x.facing)}})),
   [{user_id:'p1'},{user_id:'p2'}],'standard');
  const f={...newFighterFlight(id,2),id:'flight',owner_id:'p1',kind:'fighter-flight',status:'deployed',q:3,r:10,facing:0};
  battle.fighterFlights=[f];
  assert.throws(()=>executeBattle(battle,'p2',{type:'power',fighterShieldOrders:{flight:false}}),/shield order/);
  battle=executeBattle(battle,'p1',{type:'power',fighterShieldOrders:{flight:false}});
  const off=battle.fighterFlights[0],stats=fighterOperationalStats(off);
  assert.equal(stats.freeThrust,base.freeThrust+3);
  assert.deepEqual(stats.defence,base.defence);
  assert.equal(resolveFighterVolleys(off,{slot:1,direction:'forward',volleys:[10]}).results[0].currentArmour,base.armour.forward-2);
  assert.throws(()=>commitFighterShieldOrders([off],'p1',1,{flight:true},fighterFlightData),/shield order/);
  const forced={...off,flightCriticals:{specialLost:true}};
  assert.equal(fighterShieldState(forced,data).forced,true);
  assert.equal(fighterOperationalStats(forced).freeThrust,base.freeThrust);
  assert.equal(resolveFighterVolleys(forced,{slot:2,direction:'forward',volleys:[10]}).results[0].currentArmour,base.armour.forward-2);
  const damaged=structuredClone(off);damaged.fighters[0].lastDamagedTurn=1;
  const critical=resolveFighterCritical(damaged,1,()=>12);
  assert.equal(critical.result.effect,'special');
  assert.equal(fighterShieldState(critical.flight,data).forced,true);
  assert.equal(fighterOperationalStats(critical.flight).freeThrust,base.freeThrust);
  commitFighterShieldOrders([off],'p1',2,{flight:true},fighterFlightData);
  assert.equal(fighterOperationalStats(off).freeThrust,base.freeThrust);
  assert.deepEqual(fighterOperationalStats(off).defence,data.fighterShield.activeDefence);
 }finally{setFighterScopeResolver(()=>null);}
});

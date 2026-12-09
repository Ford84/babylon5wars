import test from 'node:test';
import assert from 'node:assert/strict';
import {newFighterFlight,resolveFighterVolleys} from '../shared/centauri-combat-data.mjs';
import {fighterFlightData} from '../shared/fighter-catalog.mjs';
import {fighterOperationalStats} from '../shared/fighter-support.mjs';
import {repairActors,repairOptionsForOwner,commitRepairOrders} from '../shared/battle-self-repair.mjs';
import {newFighterMovement,moveFighter} from '../shared/small-craft-movement.mjs';
import {tacticalFighterModel,tacticalFighterModelKey,fighterModel} from '../shared/ship-assets.mjs';
import {hasFighterPetals} from '../shared/vorlon-fighter-petals.mjs';
const heavy='vorlon-heavy-fighter-v2-2e-sf',assault='vorlon-assault-fighter-v2-2e-sf2',sentri='centauri-sentri-v3-2e-sf';
const flight=(type=heavy,id='f',owner='p1')=>({...newFighterFlight(type,type===assault?1:6),id,label:id,owner_id:owner,kind:'fighter-flight',status:'deployed',q:0,r:0,facing:0,motionFacing:0});
test('owner commits one flight-wide petal adjustment in adjust phase; legacy saves closed',()=>{
 const f=flight(),s={status:'active',phase:'movement',turn:1,ships:[],fighterFlights:[f,flight(sentri,'s'),{...flight(heavy,'aboard'),status:'aboard'},flight(heavy,'enemy','p2')],journal:[]};
 const order={shipId:'f',allocations:[],petalsOpen:true};
 assert.throws(()=>commitRepairOrders(s,'p1',order));s.phase='adjust';
 assert.deepEqual(repairActors(s),['p1','p2']);assert.equal(repairOptionsForOwner(s,'p1').length,1);
 assert.equal(repairOptionsForOwner(s,'p1')[0].petalsOpen,false);
 assert.throws(()=>commitRepairOrders(s,'p2',order));
 assert.throws(()=>commitRepairOrders(s,'p1',{...order,allocations:[{}]}));
 commitRepairOrders(s,'p1',order);assert.equal(f.vorlonPetalsOpen,true);
 assert.throws(()=>commitRepairOrders(s,'p1',order));assert.equal(repairOptionsForOwner(s,'p1').length,0);
 s.turn++;commitRepairOrders(s,'p1',{...order,petalsOpen:false});assert.equal(f.vorlonPetalsOpen,false);
});
test('reviewed Heavy and staged Assault Fighter gain defence and thrust, lose side armour only',()=>{
 for(const type of [heavy,assault]){
  const d=fighterFlightData(type),closed=flight(type),open={...closed,vorlonPetalsOpen:true};
  assert.ok(hasFighterPetals(d));assert.equal(fighterOperationalStats(open).freeThrust,d.freeThrust+2);
  assert.deepEqual(fighterOperationalStats(open).defence,Object.fromEntries(Object.entries(d.defence).map(([k,v])=>[k,v+1])));
  if(d.shieldedDefence)assert.equal(fighterOperationalStats(open).shieldedDefence.port,d.shieldedDefence.port+1);
  for(const direction of ['forward','aft','port','starboard']){
   const attack={slot:1,direction,volleys:[8],weaponCategory:'particle',firstOneWeapon:true};
   const a=resolveFighterVolleys(closed,attack).results[0],b=resolveFighterVolleys(open,attack).results[0];
   assert.equal(b.currentArmour,a.currentArmour-(['port','starboard'].includes(direction)?2:0));
  }
 }
 const f=flight(sentri);assert.deepEqual(fighterOperationalStats({...f,vorlonPetalsOpen:true}),fighterOperationalStats(f));
});
test('open fighter model retains formation, ID and scale with separate cache key',()=>{
 const f=flight(),a=tacticalFighterModel(f),b=tacticalFighterModel({...f,vorlonPetalsOpen:true});
 assert.equal(a.url,fighterModel(heavy).url);assert.equal(b.url,'/models/ships/vorlon-heavy-fighter-open.glb.gz');assert.equal(a.id,b.id);assert.equal(a.mapSize,b.mapSize);assert.deepEqual(a.formation,b.formation);
 assert.notEqual(tacticalFighterModelKey(f),tacticalFighterModelKey({...f,vorlonPetalsOpen:true}));assert.deepEqual(tacticalFighterModel({...flight(sentri),vorlonPetalsOpen:true}),fighterModel(sentri));
});

test('actual movement budget increases by two and returns to normal when closed',()=>{
 const closed=flight(),open={...closed,vorlonPetalsOpen:true};
 newFighterMovement(closed,2);newFighterMovement(open,2);
 assert.throws(()=>moveFighter(closed,{type:'speed',change:16}));
 assert.equal(moveFighter(open,{type:'speed',change:16}).movement.spent,16);
 assert.throws(()=>moveFighter(open,{type:'speed',change:17}));
 const reclosed={...open,vorlonPetalsOpen:false};newFighterMovement(reclosed,3);
 assert.throws(()=>moveFighter(reclosed,{type:'speed',change:16}));
});

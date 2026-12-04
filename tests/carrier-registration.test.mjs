import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuiltinShip,listBuiltinShips} from '../shared/ship-catalog.mjs';
import {hullModel} from '../shared/ship-assets.mjs';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {thrusterGroups,validateManoeuvreThrusters} from '../shared/manoeuvre-thrusters.mjs';
import {boardingPurchase} from '../shared/breaching-pod-rules.mjs';
import {fighterPurchase,validateFleetHangarAllocation} from '../shared/fleet-setup.mjs';
import {combatFlyerPurchase} from '../shared/flyer-shuttle.mjs';
const expected=[["amar",450,4,13],["balvarin",560,7,18],["balvarix",650,7,18],["decurion",700,7,13]];
const id=s=>'centauri-'+s+'-v2-2e-sf';
test('actual four registered carriers remain valid and disabled, with no substituted model',()=>{
 for(const [slug,points,mounts,rate] of expected){
  const h=getBuiltinShip(id(slug));assert.ok(h,slug);
  assert.equal(h.combatPoints,points);assert.equal(h.weaponMounts.length,mounts);
  assert.equal(h.hangarRate,rate);assert.equal(h.hangar.bays.length,3);
  assert.equal(h.selectable,false);assert.equal(h.automaticCombatReady,false);
  assert.equal(h.verification.importerExecuted,true);assert.equal(h.verification.sourceReviewed,false);
  assert.equal(validateShipRecord(h).valid,true);
  assert.equal(hullModel(h.id).format,'token');assert.equal(hullModel(h.id).url,undefined);
  const publicHull=listBuiltinShips().find(x=>x.id===h.id);
  assert.deepEqual(publicHull.hangar,h.hangar);assert.equal(publicHull.selectable,false);
 }
});
test('Balvarin and Balvarix side retros decelerate but cannot supply lateral slide thrust',()=>{
 for(const slug of ['balvarin','balvarix']){
  const libraryId=id(slug),h=getBuiltinShip(libraryId),g=thrusterGroups(libraryId);
  assert.ok(g.forward.includes('port_retro_thrust'));assert.ok(g.forward.includes('starboard_retro_thrust'));
  assert.ok(!g.port.includes('port_retro_thrust'));assert.ok(!g.starboard.includes('starboard_retro_thrust'));
  assert.equal(h.scs.systems.find(s=>s.id==='port_retro_thrust').section,'port');
  assert.deepEqual(h.hitLocationOverrides.port.side_retro_thrust,['port_retro_thrust']);
  const check=(action,allocation)=>validateManoeuvreThrusters({libraryId,action,allocation,cost:2,oldState:{speed:5}});
  assert.equal(check({type:'speed',change:-1},{port_retro_thrust:2}),true);
  assert.throws(()=>check({type:'slide',direction:1},{port_retro_thrust:2}),/not eligible/);
 }
});
test('actual Decurion carries 24 Larisi and two dedicated pods without replacing ordinary shuttles',()=>{
 const h=getBuiltinShip(id('decurion')),b=boardingPurchase(h,{dedicated:2},0,24);
 assert.equal(b.count,2);assert.equal(b.points,80);assert.equal(b.shuttles,0);
 assert.equal(Object.keys(validateFleetHangarAllocation(h,{flights:[]},combatFlyerPurchase(h,24),b)).length,28);
});

import {initialiseBattle} from '../shared/battle-initialisation.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {applyHangar,hangarOptions} from '../shared/vorchan-operations.mjs';
import {carrierBayOccupants} from '../shared/carrier-bay-operations.mjs';
import {unitInitiative} from '../shared/initiative-sequence.mjs';
const SENTRI='centauri-sentri-v3-2e-sf';
const row=(slug,owner,index=0)=>{
 const h=slug==='vorchan'?getBuiltinShip('centauri-vorchan-v3-2e-sf'):getBuiltinShip(id(slug));
 const shipId=slug+'-'+index,q=3+index,r=10,facing=0;
 const trial={...newVorchanTrialState(shipId,owner,q,r,facing),libraryId:h.id,shipDataRevision:h.dataRevision,
 ...(h.hangar.fighters?{fighterFlights:{[SENTRI]:h.hangar.fighters/6}}:{}),
 ...(slug==='decurion'?{combatFlyers:24,boarding:{dedicated:2}}:{})};
 return {id:shipId,owner_id:owner,label:h.name,q,r,facing,speed:0,private_state:{trial}};
};
const players=[{user_id:'p1'},{user_id:'p2'}];
const makeBattle=slugs=>initialiseBattle([...slugs.map((slug,i)=>row(slug,'p1',i)),row('vorchan','p2',5)],players,'standard',{operations:true});
const roundTrip=s=>JSON.parse(JSON.stringify(s));
const launchOrders=(s,ship)=>{
 const o=hangarOptions(s,ship),launch=[],launchFighters=[];
 for(const b of o.bays){
  let remaining=b.rate;
  for(const f of o.fighterAboard.filter(f=>o.occupantBays[f.id+':1']===b.systemId)){
   if(f.count<=remaining){launchFighters.push(f.id);remaining-=f.count;}
  }
  for(const c of b.occupants.filter(c=>c.kind!=='fighter'&&o.aboard.includes(c.id)).slice(0,remaining))launch.push(c.id);
 }
 return {launch,launchFighters};
};
for(const [slug,, ,rate] of expected)test(slug+' actual runtime lifecycle, local damage and recovery',()=>{
 let s=makeBattle([slug]),ship=s.ships[0],h=getBuiltinShip(id(slug));
 const initial=carrierBayOccupants(s,ship).length;assert.equal(initial,h.hangar.bays.reduce((n,b)=>n+b.capacity,0));
 const orders=launchOrders(s,ship),count=orders.launch.length+orders.launchFighters.length*6;assert.equal(count,rate);
 applyHangar(s,ship,orders);assert.equal(ship.private_state.trial.hangarActionTurn,1);
 assert.equal(carrierBayOccupants(s,ship).length,initial-rate);
 s=roundTrip(s);ship=s.ships[0];s.turn=2;
 const options=hangarOptions(s,ship),recover=orders.launch,recoverFighters=options.fighterSupport.recover.filter(c=>orders.launchFighters.includes(c.flightId)).map(c=>c.id);
 const recoveryBays=Object.fromEntries([...recover.map(x=>[x,s.shuttles.find(c=>c.id===x).hangarBayId]),...recoverFighters.map(x=>[x,s.fighterFlights.find(c=>x.startsWith(c.id+':')).hangarBayId])]);
 assert.equal(recover.length+recoverFighters.length,rate);
 assert.throws(()=>applyHangar(roundTrip(s),roundTrip(ship),{recover,recoverFighters,recoveryBays:{}}));
 applyHangar(s,ship,{recover,recoverFighters,recoveryBays});
 assert.equal(carrierBayOccupants(s,ship).length,initial);
 s.turn=3;const side=h.hangar.bays[1].systemId;ship.private_state.trial.condition.damage.tracks[side].marked=1;
 const damaged=hangarOptions(s,ship);assert.equal(damaged.lossRequired,1);
 const casualty=damaged.bays.find(b=>b.systemId===side).occupants[0].id;
 const wrong=damaged.bays.find(b=>b.systemId!==side&&b.occupants.length).occupants[0].id;
 assert.throws(()=>applyHangar(s,ship,{loss:[wrong]}),/losses in/);
 applyHangar(s,ship,{loss:[casualty]});assert.equal(carrierBayOccupants(s,ship).length,initial-1);
 assert.equal(hangarOptions(s,ship).lossRequired,0);
 ship.private_state.trial.movement={state:{pivotTurn:3}};
 assert.equal(hangarOptions(s,ship).available,false);
 assert.equal(unitInitiative({roll:10,printedBonus:0,speed:0,launchedOrLanded:true}).modifiers.hangar,-4);
 assert.equal(unitInitiative({roll:10,printedBonus:0,speed:0,newlyLaunched:true}).modifiers.launch,-10);
});
test('actual Amar flight can recover individual fighters into two physical bays',()=>{
 const s=makeBattle(['amar']),ship=s.ships[0],o=hangarOptions(s,ship);
 applyHangar(s,ship,{launchFighters:o.fighterAboard.map(f=>f.id)});
 s.turn=2;const f=s.fighterFlights.find(x=>x.carrierId===ship.id),ids=f.fighters.map(x=>f.id+':'+x.slot);
 const bays=getBuiltinShip(id('amar')).hangar.bays.filter(b=>b.fighters).map(b=>b.systemId);
 const recoveryBays=Object.fromEntries(ids.map((id,i)=>[id,bays[i<3?0:1]]));
 f.fighters[0].damage=1;
 applyHangar(s,ship,{recoverFighters:ids,recoveryBays});
 const landed=s.fighterFlights.filter(x=>x.carrierId===ship.id&&x.status==='aboard');
 assert.equal(landed.length,2);assert.deepEqual(landed.map(x=>x.hangarBayId).sort(),bays.slice().sort());
 assert.equal(landed.reduce((n,x)=>n+x.fighters.length,0),6);assert.equal(landed.flatMap(x=>x.fighters).reduce((n,x)=>n+x.damage,0),1);
});
test('four carrier fleet runtime assigns and launches independently without exceeding bay rates',()=>{
 const s=makeBattle(expected.map(x=>x[0]));
 assert.equal(s.ships.slice(0,4).reduce((n,x)=>n+carrierBayOccupants(s,x).length,0),117);
 for(const ship of s.ships.slice(0,4))applyHangar(s,ship,launchOrders(s,ship));
 const launched=s.shuttles.filter(x=>x.owner_id==='p1'&&x.status==='deployed').length+s.fighterFlights.filter(x=>x.owner_id==='p1'&&x.status==='deployed').reduce((n,x)=>n+x.fighters.length,0);
 assert.equal(launched,62);assert.equal(s.ships.slice(0,4).reduce((n,x)=>n+carrierBayOccupants(s,x).length,0),55);
});

import {configureCarrierHangar} from '../shared/hangar-bays.mjs';
import {fleetEntryPoints} from '../shared/fleet-setup.mjs';
test('paid conversion preserves physical bays and purchases Larisi or fighters at five points per box',()=>{
 const amar=getBuiltinShip(id('amar')),bay=amar.hangar.bays.find(b=>b.fighters),selection={[bay.systemId]:6};
 const {hull,points}=configureCarrierHangar(amar,selection);
 assert.equal(points,30);assert.equal(hull.hangar.fighters,6);assert.equal(hull.hangar.assaultShuttles,6);
 assert.equal(hull.hangarRate,amar.hangarRate);assert.deepEqual(hull.scs,amar.scs);assert.equal(amar.hangar.fighters,12);
 assert.equal(combatFlyerPurchase(hull,6).points,180);
 assert.equal(fleetEntryPoints({catalogId:amar.id,hangarConversions:selection,combatFlyers:6}),660);
 assert.throws(()=>configureCarrierHangar(amar,{[bay.systemId]:7}),/exceeds/);
 assert.throws(()=>configureCarrierHangar(amar,{unknown:1}),/Unknown/);
 const d=getBuiltinShip(id('decurion')),db=d.hangar.bays.find(b=>b.assaultShuttles),converted=configureCarrierHangar(d,{[db.systemId]:-6});
 assert.equal(converted.points,30);assert.equal(converted.hull.hangar.fighters,6);assert.equal(converted.hull.hangar.assaultShuttles,18);
 assert.equal(fighterPurchase(converted.hull,{[SENTRI]:1}).count,6);
 assert.throws(()=>combatFlyerPurchase(converted.hull,19),/Invalid/);
});
test('converted actual carrier purchases persist through battle initialisation and launch',()=>{
 const a=row('amar','p1'),h=getBuiltinShip(id('amar')),bay=h.hangar.bays.find(b=>b.fighters);
 Object.assign(a.private_state.trial,{hangarConversions:{[bay.systemId]:6},fighterFlights:{[SENTRI]:1},combatFlyers:6});
 let s=initialiseBattle([a,row('vorchan','p2',5)],players,'standard',{operations:true}),ship=s.ships[0];
 assert.equal(ship.public_state.hangarConversions[bay.systemId],6);
 assert.equal(ship.public_state.combatPoints,fleetEntryPoints({catalogId:h.id,hangarConversions:{[bay.systemId]:6},fighterFlights:{[SENTRI]:1},combatFlyers:6}));
 assert.equal(hangarOptions(s,ship).bays.find(b=>b.systemId===bay.systemId).assaultShuttles,6);
 s=roundTrip(s);ship=s.ships[0];const o=launchOrders(s,ship);applyHangar(s,ship,o);
 assert.equal(carrierBayOccupants(s,ship).length,0);
 assert.equal(s.shuttles.filter(c=>c.carrierId===ship.id&&c.craftType==='centauri-larisi-assault-shuttle'&&c.status==='deployed').length,6);
});
test('split flight can recombine across bays after a full turn and preserve damage',()=>{
 const s=makeBattle(['amar']),ship=s.ships[0],o=hangarOptions(s,ship);
 applyHangar(s,ship,{launchFighters:o.fighterAboard.map(f=>f.id)});
 s.turn=2;const f=s.fighterFlights.find(x=>x.carrierId===ship.id),ids=f.fighters.map(x=>f.id+':'+x.slot),bs=getBuiltinShip(id('amar')).hangar.bays.filter(b=>b.fighters).map(b=>b.systemId);
 f.fighters[0].damage=1;applyHangar(s,ship,{recoverFighters:ids,recoveryBays:Object.fromEntries(ids.map((id,i)=>[id,bs[i<3?0:1]]))});
 assert.equal(hangarOptions(s,ship).fighterSupport.combine.length,0);
 s.turn=3;const c=hangarOptions(s,ship).fighterSupport.combine.find(x=>x.bayId===bs[0]);assert.ok(c);
 applyHangar(s,ship,{recombineFlights:[c.id]});
 const landed=s.fighterFlights.filter(x=>x.carrierId===ship.id&&x.status==='aboard');assert.equal(landed.length,1);assert.equal(landed[0].fighters.length,6);assert.equal(landed[0].hangarBayId,bs[0]);assert.equal(landed[0].fighters[0].damage,1);
});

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
test('actual four registered carriers are selectable for manual combat acceptance, with correct models',()=>{
 for(const [slug,points,mounts,rate] of expected){
  const h=getBuiltinShip(id(slug));assert.ok(h,slug);
  assert.equal(h.combatPoints,points);assert.equal(h.weaponMounts.length,mounts);
  assert.equal(h.hangarRate,rate);assert.equal(h.hangar.bays.length,3);
  assert.equal(h.selectable,true);assert.equal(h.automaticCombatReady,true);assert.equal(h.verification.manualAcceptancePending,true);
  assert.equal(h.verification.importerExecuted,true);assert.equal(h.verification.sourceReviewed,true);assert.match(h.verification.sourceReviewScope,/Original Ships of the Fleet/);
  assert.equal(validateShipRecord(h).valid,true);
  const asset={amar:'centauri-amar-painted',balvarin:'centauri-balvarin-painted',balvarix:'centauri-balvarin-painted',decurion:'centauri-centurion-painted'}[slug];assert.equal(hullModel(h.id).format,'glb-gzip');assert.equal(hullModel(h.id).url,'/models/ships/'+asset+'.glb.gz');assert.equal(h.modelDeferred,false);
  const publicHull=listBuiltinShips().find(x=>x.id===h.id);
  assert.deepEqual(publicHull.hangar,h.hangar);assert.equal(publicHull.selectable,true);assert.equal(publicHull.automaticCombatReady,true);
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

import {processFighterRepairs} from '../shared/fighter-repair.mjs';
import {createBattle,executeBattle,battleView,requiredActors} from '../shared/automated-battle.mjs';
import {runPassiveActions} from '../shared/battle-passive.mjs';
import {activeFighterFlights,activeShuttles,shuttleCombatUnit} from '../shared/vorchan-operations.mjs';
import {fighterShipPreview} from '../shared/fighter-ship-combat.mjs';
import {combatFlyerTargeting} from '../shared/flyer-fire.mjs';
import {physicalMountArc} from '../shared/weapon-targeting.mjs';
import {PRIMUS} from '../shared/primus.mjs';
test('optional dropout landing consumes one bay rate; temporary congestion does not destroy waiting fighters',()=>{
 const s=makeBattle(['amar']),ship=s.ships[0],h=getBuiltinShip(id('amar')),o=hangarOptions(s,ship);
 applyHangar(s,ship,{launchFighters:o.fighterAboard.map(f=>f.id)});
 const flights=s.fighterFlights.filter(f=>f.carrierId===ship.id),fighters=flights.flatMap(f=>f.fighters);
 for(const x of fighters.slice(0,7)){x.damage=2;x.droppedOut=true;x.recovery={carrierId:ship.id,arrival:2};}
 s.turn=2;s.scenario.fighterRepair=true;
 const bs=h.hangar.bays.filter(b=>b.fighters).map(b=>b.systemId);
 ship.private_state.trial.powerAllocation={deactivated:[bs[1]]};
 const deps={hangarOptions,live:()=>true,record:()=>{}};
 processFighterRepairs(s,deps);
 assert.equal(carrierBayOccupants(s,ship).filter(c=>c.kind==='fighter').length,6);
 assert.equal(hangarOptions(s,ship).bays.find(b=>b.systemId===bs[0]).rate,0);
 assert.equal(ship.private_state.trial.hangarActionTurn,2);
 const waiting=flights.flatMap(f=>f.fighters).filter(x=>x.droppedOut);assert.equal(waiting.length,1);assert.ok(!waiting[0].destroyed);
 s.turn=3;ship.private_state.trial.powerAllocation={deactivated:[]};processFighterRepairs(s,deps);
 assert.equal(carrierBayOccupants(s,ship).filter(c=>c.kind==='fighter').length,7);
 assert.equal(flights.flatMap(f=>f.fighters).filter(x=>x.droppedOut).length,0);
});
const battleUnits=s=>[...s.ships,...activeShuttles(s).map(shuttleCombatUnit),...activeFighterFlights(s)].map(u=>({...u,sameHexPrevious:s.approaches?.[u.id]??{}}));
function legalDefault(s,actor,view){
 let command;
 runPassiveActions({...s,passivePlayerId:actor},undefined,{
  requiredActors:x=>command?[]:requiredActors(x),
  attackShips:battleUnits,
  ccewEligible:x=>x.ships.filter(ship=>view.closeCombatOptions.some(o=>o.shipId===ship.id)),
  executeCommand:(state,who,action)=>{command=action;return {...state,journal:[]};}
 });
 return command;
}
for(const slugs of [...expected.map(x=>[x[0]]),expected.map(x=>x[0])])test('command-level combat: '+slugs.join(', '),()=>{
 const positions=[[14,13],[15,12],[16,11],[16,12]];
 const rows=slugs.map((slug,i)=>{const r=row(slug,'p1',i);[r.q,r.r]=positions[i];Object.assign(r.private_state.trial,{q:r.q,r:r.r});return r;});
 const enemy={id:'enemy',owner_id:'p2',label:PRIMUS.name,q:17,r:10,facing:0,speed:1,private_state:{trial:{libraryId:PRIMUS.id,shipDataRevision:PRIMUS.dataRevision,fighterFlights:{}}}};
 let s=createBattle([...rows,enemy],players,'standard',{operations:true});
 const events=[],launches=new Map(),fired=new Set(),orderedSmall=new Set();
 let steps=0;
 const die=(sides,context)=>sides===20&&context?.label?.includes('Initiative')?(context.actorId==='p2'?12:8):sides===20?1:Math.min(sides,4);
 while(s.status==='active'&&steps++<1500){
  const actor=requiredActors(s)[0];assert.ok(actor,'No required actor '+s.turn+' '+s.phase);
  const view=battleView(s,actor);let action=legalDefault(s,actor,view);assert.ok(action);
  const target=s.ships.find(x=>x.id==='enemy');
  if(actor==='p1'&&!s.diceRequest){
   if(action.type==='hangar'&&s.turn===1){
    const ship=s.ships.find(x=>x.id===action.shipId),orders=launchOrders(s,ship);Object.assign(action,orders);
    launches.set(ship.id,orders.launch.length+orders.launchFighters.length*6);
   }
   if(action.type==='fire'&&s.turn===1){
    const ship=s.ships.find(x=>x.id===action.shipId),h=getBuiltinShip(ship.public_state.libraryId);
    const mount=h.weaponMounts.find(m=>m.weaponId==='twin-array'&&physicalMountArc({shooter:ship,target,arc:m.arc}).allowed);
    assert.ok(mount,'No forward twin array '+ship.id);
    action.fire.shots=[{shipId:ship.id,mountId:mount.id,gun:1,targetId:target.id,role:'offensive',order:1}];fired.add(ship.id);
   }
   if(action.type==='fighter-orders'&&s.turn===2){
    const eligible=activeFighterFlights(s).filter(f=>f.owner_id===actor&&fighterShipPreview(f,target,{turn:s.turn}).allowed);
    const byCarrier=new Map();for(const f of eligible)if(!byCarrier.has(f.carrierId))byCarrier.set(f.carrierId,f);
    action.orders=[...byCarrier.values()].map(f=>{orderedSmall.add(f.carrierId);return {attackerId:f.id,targetId:target.id};});
    const flyers=activeShuttles(s).filter(f=>f.owner_id===actor&&f.craftType==='centauri-larisi-assault-shuttle'&&combatFlyerTargeting(f,target,{gun:1,turn:s.turn}).allowed);
    if(flyers.length){orderedSmall.add(flyers[0].carrierId);action.flyerOrders=[{attackerId:flyers[0].id,targetId:target.id,gun:1}];}
   }
  }
  try{s=executeBattle(roundTrip(s),actor,action,die);}catch(error){throw Error('Turn '+s.turn+' '+s.phase+' '+actor+': '+JSON.stringify(action),{cause:error});}
  events.push(...s.journal);
 }
 assert.equal(s.status,'finished');assert.equal(s.winner,'p1');assert.equal(s.turn,3);
 assert.equal(launches.size,slugs.length);assert.equal(fired.size,slugs.length);
 for(const [i,slug] of slugs.entries())assert.equal(launches.get(slug+'-'+i),expected.find(x=>x[0]===slug)[3]);
 assert.ok(events.some(e=>e.type==='weapons_fired'&&e.attacks.length));
 assert.ok(orderedSmall.size>0,'No small craft attack orders');
 assert.ok(events.some(e=>e.type==='fighter_ship_attacks'&&e.attacks.length),'No resolved small craft attacks');
});

import {carrierSmallCraftMarkers} from '../shared/scs-markers.mjs';
import {hangarGrappleOptions,recoverHangarGrapple} from '../shared/hangar-grapple.mjs';
test('Decurion dedicated source tracks show exact pod damage, never ordinary shuttle damage',()=>{
 const s=makeBattle(['decurion']),ship=s.ships[0],h=getBuiltinShip(id('decurion'));
 const pods=s.shuttles.filter(c=>c.carrierId===ship.id&&c.podSlot==='dedicated');
 assert.equal(pods.length,2);pods[0].damage=3;pods[1].status='destroyed';
 const all=carrierSmallCraftMarkers(h,ship.id,s.shuttles),p=all.filter(b=>b.craftType==='breachingPods');
 assert.equal(p.length,32);assert.equal(p.filter(b=>b.marked).length,19);
 assert.equal(p.filter(b=>b.craftId===pods[0].id&&b.marked).length,3);
 assert.ok(p.every(b=>b.purchased&&!b.replaced));
 assert.equal(all.filter(b=>b.craftType==='ordinaryShuttles'&&b.marked).length,0);
 assert.deepEqual(p[0].rect,h.smallCraftDamageTracks.breachingPods[0][0].rect);
});
test('internal grapple uses movement timing and compatible vacant physical box, not tractor rate',()=>{
 const s=makeBattle(['amar']),ship=s.ships[0],enemy=s.ships[1],h=getBuiltinShip(id('amar'));
 const target=s.shuttles.find(c=>c.carrierId===enemy.id),bay=h.hangar.bays.find(b=>b.shuttles);
 s.phase='movement';Object.assign(target,{status:'deployed',q:ship.q,r:ship.r,speed:0,damage:2});
 assert.deepEqual(hangarGrappleOptions(s,ship),[]);
 target.disabled=true;
 assert.deepEqual(hangarGrappleOptions(s,ship),[],'all physical bays are full');
 const own=s.shuttles.find(c=>c.carrierId===ship.id);own.status='deployed';
 assert.deepEqual(hangarGrappleOptions(s,ship).map(o=>o.bayId),[bay.systemId]);
 target.speed=1;assert.equal(hangarGrappleOptions(s,ship).length,0);target.speed=0;
 assert.throws(()=>recoverHangarGrapple(s,ship,{craftId:target.id,bayId:'wrong'}),/eligible/);
 ship.private_state.trial.condition.damage.tracks[bay.systemId].marked=1;
 assert.equal(hangarGrappleOptions(s,ship).length,0);
 ship.private_state.trial.condition.damage.tracks[bay.systemId].marked=0;
 recoverHangarGrapple(s,ship,{craftId:target.id,bayId:bay.systemId});
 assert.equal(target.status,'captured');assert.equal(target.capturedBy,ship.id);assert.equal(target.owner_id,'p2');assert.equal(target.damage,2);
 assert.equal(carrierBayOccupants(s,ship).length,13);
 assert.equal(hangarGrappleOptions(s,ship).length,0);
 assert.equal(s.journal.at(-1).type,'hangar_grapple_recovered');
 assert.equal(ship.private_state.trial.hangarActionTurn,undefined);
});

import {initialiseRecoveryObjects,detachDerelictFighter,driftRecoveryObjects,loseRecoveredObjects} from '../shared/recovery-objects.mjs';
test('scenario escape pod recovery succeeds with full bays but not destroyed bays; drift precedes movement',()=>{
 const s=makeBattle(['amar']),ship=s.ships[0],h=getBuiltinShip(id('amar'));
 s.phase='movement';
 initialiseRecoveryObjects(s,[{id:'escape-1',kind:'escape-pod',owner_id:'p2',q:ship.q-1,r:ship.r+1,facing:0,speed:1}]);
 driftRecoveryObjects(s);const pod=s.recoveryObjects[0];assert.equal(pod.q,ship.q);assert.equal(pod.r,ship.r);
 driftRecoveryObjects(s);assert.equal(pod.q,ship.q);
 assert.equal(hangarGrappleOptions(s,ship).length,0);ship.speed=1;ship.facing=0;
 assert.equal(carrierBayOccupants(s,ship).length,13);
 const options=hangarGrappleOptions(s,ship);assert.equal(options.length,3);
 recoverHangarGrapple(s,ship,options[0]);assert.equal(pod.status,'recovered');assert.equal(carrierBayOccupants(s,ship).length,13);
 assert.equal(hangarGrappleOptions(s,ship).length,0);
 initialiseRecoveryObjects(s,[{id:'escape-2',kind:'escape-pod',owner_id:'p1',q:ship.q,r:ship.r,facing:0,speed:1}]);
 for(const b of h.hangar.bays)ship.private_state.trial.condition.damage.tracks[b.systemId].marked=b.capacity;
 assert.equal(hangarGrappleOptions(s,ship).length,0);
});
test('pilot-killed fighter detaches, recovers into a real box, and needs two full turns plus a replacement pilot',()=>{
 const s=makeBattle(['amar']),ship=s.ships[0],h=getBuiltinShip(id('amar'));
 applyHangar(s,ship,{launchFighters:hangarOptions(s,ship).fighterAboard.map(f=>f.id)});
 const f=s.fighterFlights.find(x=>x.carrierId===ship.id);
 f.fighters[0].damage=2;f.fighters[0].pilot='killed';f.fighters[0].droppedOut=true;
 const d=detachDerelictFighter(s,f,f.fighters[0].slot);assert.ok(d);assert.equal(f.fighters.length,5);
 s.turn=2;s.phase='movement';
 const o=hangarGrappleOptions(s,ship).find(x=>x.craftId===d.id);assert.ok(o);
 recoverHangarGrapple(s,ship,o);
 const salvage=s.fighterFlights.find(x=>x.id===d.id+':salvage');
 assert.equal(carrierBayOccupants(s,ship).filter(c=>c.kind==='fighter').length,1);
 assert.equal(salvage.fighters[0].damage,2);
 assert.ok(!hangarOptions(s,ship).fighterAboard.some(x=>x.id===salvage.id));
 assert.equal(hangarOptions(s,ship).fighterSupport.pilots.length,0);
 s.phase='hangar';s.turn=3;assert.equal(hangarOptions(s,ship).fighterSupport.pilots.length,0);
 s.turn=4;const p=hangarOptions(s,ship).fighterSupport.pilots.find(x=>x.flightId===salvage.id);assert.ok(p);
 const reserve=hangarOptions(s,ship).fighterSupport.reserve;
 applyHangar(s,ship,{replacePilots:[p.id]});assert.equal(hangarOptions(s,ship).fighterSupport.reserve,reserve-1);
 assert.equal(salvage.fighters[0].damage,2);assert.equal(salvage.fighters[0].droppedOut,false);
 assert.ok(hangarOptions(s,ship).fighterAboard.some(x=>x.id===salvage.id));
});
test('foreign derelict remains non-combat salvage and occupies a damageable box',()=>{
 const s=makeBattle(['amar']),ship=s.ships[0],h=getBuiltinShip(id('amar'));
 applyHangar(s,ship,{launchFighters:hangarOptions(s,ship).fighterAboard.map(f=>f.id)});
 s.turn=2;s.phase='movement';
 initialiseRecoveryObjects(s,[{id:'enemy-derelict',kind:'derelict-fighter',flightType:SENTRI,owner_id:'p2',q:ship.q,r:ship.r,facing:0,speed:0,damage:3}]);
 const o=hangarGrappleOptions(s,ship).find(x=>x.craftId==='enemy-derelict');assert.ok(o);
 recoverHangarGrapple(s,ship,o);s.turn=5;s.phase='hangar';
 assert.equal(hangarOptions(s,ship).fighterSupport.pilots.length,0);
 assert.equal(hangarOptions(s,ship).fighterAboard.length,0);
 const salvage=s.fighterFlights.find(x=>x.id==='enemy-derelict:salvage');assert.equal(salvage.owner_id,'p2');
 ship.private_state.trial.condition.damage.tracks[o.bayId].marked=h.hangar.bays.find(b=>b.systemId===o.bayId).capacity;
 assert.equal(hangarOptions(s,ship).lossRequired,1);
 applyHangar(s,ship,{loss:[salvage.id+':1']});assert.equal(salvage.status,'destroyed');
 assert.equal(carrierBayOccupants(s,ship).filter(c=>c.kind==='fighter').length,0);
});

import {readFileSync} from 'node:fs';
test('source-reviewed carriers preserve every original ship transcription field, excluding release metadata',()=>{
 for(const [slug] of expected){
  const h=getBuiltinShip(id(slug)),source=JSON.parse(readFileSync(new URL('../ship-imports/'+slug+'/ship.source.v1.json',import.meta.url),'utf8'));
  for(const [key,value] of Object.entries(source))if(!['verification','weapons','selectable','automaticCombatReady'].includes(key))assert.deepEqual(h[key],value,slug+' '+key);
  assert.deepEqual(h.weapons.map(w=>({id:w.id,mounts:w.mounts})),source.weapons);
 }
});
test('source SCS values and typed hangar complements match the independently read originals',()=>{
 const rows=[
 ['amar','heavy_combat',2252,450,130,20,8,6,8,2,[2,2],[1,1],[13,13],12,1,0,0,[1,6,6],291,20],
 ['balvarin','capital',2192,560,240,16,0,0,8,4,[3,3],[3,3],[16,16],36,2,0,0,[6,6,6],488,20],
 ['balvarix','capital',2262,650,240,16,0,0,8,3,[3,3],[3,3],[16,16],36,2,0,0,[6,6,6],499,20],
 ['decurion','capital',2213,700,250,16,2,0,10,3,[3,3],[2,2],[15,17],0,2,24,2,[1,6,6],493,268]];
 for(const [slug,cls,year,cp,ram,jump,init,power,sensors,accel,pivot,roll,def,f,sh,a,p,rates,boxes,craft] of rows){
  const h=getBuiltinShip(id(slug));
  assert.deepEqual([h.class,h.serviceYear,h.combatPoints,h.rammingFactor,h.jumpDelay,h.initiativeBonus,h.extraPower,h.sensorStrength,h.accelerationCost,h.pivotCost,h.rollCost,[h.defence.forward,h.defence.port]], [cls,year,cp,ram,jump,init,power,sensors,accel,pivot,roll,def]);
  assert.equal(h.defence.aft,def[0]);assert.equal(h.defence.starboard,def[1]);assert.deepEqual(h.engineEfficiency,{power:3,thrust:1});
  assert.deepEqual([h.hangar.fighters,h.hangar.shuttles,h.hangar.assaultShuttles,h.hangar.breachingPods],[f,sh,a,p]);
  assert.deepEqual(h.hangar.bays.map(b=>b.launchRate),rates);
  assert.equal(h.scs.systems.reduce((n,s)=>n+s.damageBoxes.length,0),boxes);
  // Amar prints two ten-box shuttle tracks but has capacity for only one shuttle.
  const printed=Object.values(h.smallCraftDamageTracks).flat().reduce((n,t)=>n+t.length,0);assert.equal(printed,craft);
  assert.equal(h.verification.sourceReviewed,true);assert.equal(h.verification.readyForCombat,true);assert.equal(h.verification.manualAcceptancePending,true);
 }
});

import {validateFleet,fleetTotals} from '../shared/fleet-setup.mjs';
test('every enabled carrier passes public fleet validation with its full purchased complement',()=>{
 for(const [slug] of expected){
  const h=getBuiltinShip(id(slug)),fleet=[{catalogId:h.id,ownerId:'p1',q:3,r:10,facing:0,speed:0,...(h.hangar.fighters?{fighterFlights:{[SENTRI]:h.hangar.fighters/6}}:{}),...(slug==='decurion'?{combatFlyers:24,boarding:{dedicated:2}}:{})},{catalogId:'centauri-vorchan-v3-2e-sf',ownerId:'p2',q:8,r:10,facing:3,speed:0}];
  const validated=validateFleet(fleet,players,'standard','free');
  assert.equal(validated[0].catalogId,h.id);assert.equal(validated.length,2);
  assert.ok(fleetTotals(validated,players)[0].ships[0].points>=h.combatPoints);
 }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile} from '../shared/hull-registry.mjs';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {createBattle} from '../shared/automated-battle.mjs';
import {hangarOptions,applyHangar} from '../shared/carrier-operations.mjs';
import {bayFits,hangarBayDefinitions} from '../shared/hangar-bays.mjs';
import {NARN_CARGO_SHUTTLE,cargoFlyerTrackMarkers,isCargoFlyer} from '../shared/cargo-rules.mjs';
import {fighterPurchase,validateFleetHangarAllocation} from '../shared/fleet-setup.mjs';
import {boardingPurchase} from '../shared/breaching-pod-rules.mjs';
import {shuttleBayCraft} from '../shared/carrier-bay-operations.mjs';
import {cargoHangarView,prepareBattleCargoTransfer} from '../shared/battle-cargo.mjs';
const h=hullProfile('narn-privateer-tlaca-v1-2e-rp2'),gorith='narn-gorith-v2-2e-sf';
const players=[{user_id:'p1'},{user_id:'p2'}];
function fixture(){
 const enemy=hullProfile('narn-gquan-v3-2e-sf');
 const rows=[h,enemy].map((x,i)=>({id:i?'b':'a',label:x.name,owner_id:players[i].user_id,q:4+i*3,r:4,facing:i?4:1,speed:0,private_state:{trial:{libraryId:x.id,shipDataRevision:x.dataRevision,fighterFlights:i?{}:{[gorith]:2}}}}));
 const s=createBattle(rows,players,'standard',{operations:true,combatFlow:'guided',initialDie:()=>2});
 const ship=s.ships[0],cargo=s.shuttles.find(c=>c.carrierId===ship.id&&isCargoFlyer(c)),flights=s.fighterFlights.filter(f=>f.carrierId===ship.id);
 return {s,ship,cargo,flights};
}
test('Source-reviewed TLaca reserves one dedicated cargo slot and twelve medium fighter slots',()=>{
 assert.ok(h?.selectable&&h.automaticCombatReady);assert.ok(validateShipRecord(h).valid);
 assert.equal(h.combatPoints,300);assert.equal(h.servicePeriod.start,2244);assert.equal(h.damageDiagram.totalBoxes,151);
 assert.equal(h.shuttles,0);assert.equal(h.hangar.cargoFlyers,1);assert.equal(h.hangar.fighters,12);assert.equal(h.scs.cargoFlyerTracks[0].damageBoxes.length,8);
 const [forward,aft]=hangarBayDefinitions(h);
 assert.equal(forward.cargoFlyers,1);assert.equal(forward.launchRate,1);assert.equal(aft.fighters,12);assert.equal(aft.launchRate,6);
 assert.equal(bayFits(h,forward,[{id:'s',kind:'shuttle'}]),false);
 assert.equal(bayFits(h,aft,[{id:'c',kind:'cargoFlyer',craftType:NARN_CARGO_SHUTTLE.id}]),false);
 const f=fighterPurchase(h,{[gorith]:2}),b=boardingPurchase(h,{},f.count,0);
 assert.equal(Object.values(validateFleetHangarAllocation(h,f,{count:0},b)).filter(v=>v==='hangar_pod').length,2);
});
test('Actual TLaca launches cargo and six fighters independently, recovers into printed bay and retains damage',()=>{
 const {s,ship,cargo,flights}=fixture();assert.ok(cargo);assert.equal(cargo.hangarBayId,'hangar');assert.deepEqual(cargo.stats,NARN_CARGO_SHUTTLE);
 assert.equal(s.shuttles.filter(c=>c.carrierId===ship.id).length,1);
 assert.equal(flights.length,2);assert.ok(flights.every(f=>f.hangarBayId==='hangar_pod'));
 let o=hangarOptions(s,ship);assert.equal(o.capacity,13);assert.equal(o.rate,7);
 assert.throws(()=>applyHangar(s,ship,{launchFighters:flights.map(f=>f.id)}),/rate|Rate/);
 applyHangar(s,ship,{launch:[cargo.id],launchFighters:[flights[0].id]});
 assert.equal(cargo.status,'deployed');assert.equal(flights[0].status,'deployed');assert.equal(flights[1].status,'aboard');
 s.turn=2;cargo.damage=2;cargo.cargoUnits=3;cargo.cargoDamageAccounted=2;
 o=hangarOptions(s,ship);assert.deepEqual(o.recoveryBays[cargo.id],['hangar']);
 assert.throws(()=>applyHangar(s,ship,{recover:[cargo.id],recoveryBays:{[cargo.id]:'hangar_pod'}}),/compatible/);
 applyHangar(s,ship,{recover:[cargo.id],recoveryBays:{[cargo.id]:'hangar'}});
 assert.equal(cargo.status,'aboard');assert.equal(cargo.damage,2);assert.equal(cargo.cargoUnits,3);assert.equal(cargo.hangarBayId,'hangar');
 assert.equal(cargoFlyerTrackMarkers(h,ship.id,[cargo]).length,2);
 assert.equal(shuttleBayCraft(cargo).kind,'cargoFlyer');
});
test('Forward cargo bay damage cannot be paid with fighter loss or aft launch capacity',()=>{
 const {s,ship,cargo,flights}=fixture(),t=ship.private_state.trial;
 t.condition.damage.tracks.hangar.marked=1;
 const o=hangarOptions(s,ship);
 assert.equal(o.bays.find(b=>b.systemId==='hangar').lossRequired,1);
 assert.equal(o.bays.find(b=>b.systemId==='hangar_pod').lossRequired,0);
 assert.equal(o.rate,6);assert.throws(()=>applyHangar(s,ship,{loss:[flights[0].id+':1']}),/losses in/);
 applyHangar(s,ship,{loss:[cargo.id],launchFighters:[flights[0].id]});
 assert.equal(cargo.status,'destroyed');assert.equal(cargo.damage,8);assert.equal(flights[0].status,'deployed');assert.equal(flights[1].status,'aboard');
});
test('Pod bay damage or power loss does not block cargo launch, cargo bay shutdown blocks only cargo',()=>{
 const {s,ship,cargo,flights}=fixture(),t=ship.private_state.trial;
 t.powerAllocation={turn:s.turn,deactivated:['hangar']};
 let o=hangarOptions(s,ship);assert.equal(o.rate,6);assert.equal(o.bays[0].available,false);
 assert.throws(()=>applyHangar(s,ship,{launch:[cargo.id]}),/rate exceeded/);
 t.powerAllocation={turn:s.turn,deactivated:['hangar_pod']};
 o=hangarOptions(s,ship);assert.equal(o.rate,1);assert.equal(o.bays[1].available,false);
 applyHangar(s,ship,{launch:[cargo.id]});assert.equal(cargo.status,'deployed');assert.ok(flights.every(f=>f.status==='aboard'));
});
test('T’Laca has no invented cargo hold and unarmed native shuttle carries scenario units',()=>{
 const {s,ship,cargo}=fixture();assert.equal(cargo.stats.weapon,null);assert.equal(cargo.stats.boxes,8);
 const view=cargoHangarView(s,ship,true,hangarOptions(s,ship).bays);assert.deepEqual(view.holds,[]);assert.deepEqual(view.options,[]);
 assert.throws(()=>prepareBattleCargoTransfer(s,ship,[{craftId:cargo.id,holdId:'fake',direction:'load'}],[],[],true),/Illegal cargo transfer/);
});

// Server-owned cargo state: scenario manifests initialise once, orders transfer only existing units.
import {hullProfile} from './vorchar.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {recordBattleEvent as record} from './battle-state-access.mjs';
import {cargoHolds,carrierCargoFlyers,initialiseCargoHolds,reconcileHold,reconcileFlyer,isCargoFlyer,cargoCapacity,cargoTransferOptions,planCargoTransfers} from './cargo-rules.mjs';
const trial=x=>x.private_state.trial;
const hull=x=>hullProfile(trial(x).libraryId);
const owned=(s,ship)=>(s.shuttles??[]).filter(c=>isCargoFlyer(c)&&c.carrierId===ship.id&&c.owner_id===ship.owner_id&&c.status==='aboard');
export function initialiseBattleCargo(s){
 if(s.cargoInitialised)return;
 const manifest=s.scenario?.cargoManifest??{},stored=s.scenario?.storedOsatCargo??{};
 if(!stored||typeof stored!=='object'||Array.isArray(stored)||Object.keys(stored).some(id=>!s.ships.some(x=>x.id===id)))throw new RangeError('Invalid scenario stored OSAT cargo manifest');
 if(!manifest||typeof manifest!=='object'||Array.isArray(manifest)||Object.keys(manifest).some(id=>!s.ships.some(x=>x.id===id)))throw new RangeError('Invalid scenario cargo manifest');
 for(const ship of s.ships){
  const t=trial(ship),h=hull(ship);
  if(cargoHolds(h).length||Object.hasOwn(manifest,ship.id)||Object.hasOwn(stored,ship.id))t.cargo=initialiseCargoHolds(h,t.condition.damage,manifest[ship.id]??{},stored[ship.id]??{});
  for(const c of carrierCargoFlyers(ship,h))if(!s.shuttles.some(x=>x.id===c.id))s.shuttles.push(c);
 }
 if(s.ships.some(ship=>trial(ship).cargo||s.shuttles.some(c=>isCargoFlyer(c))))s.cargoInitialised=true;
}
export function reconcileBattleCargo(s){
 if(!s.cargoInitialised)return;
 for(const ship of s.ships){
  const t=trial(ship);if(!t.cargo)continue;
  const destroyed=effectiveCondition(t,s.turn).shipDestroyed;
  for(const h of cargoHolds(hull(ship))){
   const previous=t.cargo[h.id],marked=t.condition.damage.tracks[h.id]?.marked??0;
   const next=reconcileHold(previous,h,marked,destroyed);t.cargo[h.id]=next;
   if(next.lost>previous.lost)record(s,'cargo_lost',{shipId:ship.id,holdId:h.id,units:next.lost-previous.lost});
   if((next.storedOsat?.lostBoxes??0)>(previous.storedOsat?.lostBoxes??0))record(s,'stored_osat_cargo_lost',{shipId:ship.id,holdId:h.id,boxes:next.storedOsat.lostBoxes-previous.storedOsat.lostBoxes});
  }
 }
 for(const c of (s.shuttles??[]).filter(isCargoFlyer)){
  const old=c.cargoLost??0,next=reconcileFlyer(c);Object.assign(c,next);
  if(next.cargoLost>old)record(s,'cargo_flyer_cargo_lost',{craftId:c.id,units:next.cargoLost-old});
 }
}
const operationalCargo=(flyers,bays)=>bays?flyers.filter(c=>bays.some(b=>b.systemId===c.hangarBayId&&b.available)):flyers;
export function cargoHangarView(s,ship,available,bays=null){
 const t=trial(ship),systems=cargoHolds(hull(ship)),flyers=owned(s,ship).map(reconcileFlyer);
 const holds=Object.fromEntries(systems.map(h=>[h.id,reconcileHold(t.cargo?.[h.id]??{units:0,damageAccounted:0,lost:0},h,t.condition.damage.tracks[h.id]?.marked??0,effectiveCondition(t,s.turn).shipDestroyed)]));
 if(!systems.length&&!flyers.length)return null;
 return {holds:systems.map(h=>({id:h.id,label:h.displayName??h.id,capacity:Math.max(0,h.boxes-holds[h.id].damageAccounted-(holds[h.id].storedOsat?.packedBoxes??0)),...(holds[h.id].storedOsat?{storedOsat:{...holds[h.id].storedOsat,combatActivationAllowed:false}}:{}),units:holds[h.id].units,transferRate:h.transferRate,lost:holds[h.id].lost,used:holds[h.id].transferTurn===s.turn?holds[h.id].transferred??0:0})),flyers:flyers.map(c=>({id:c.id,label:c.label,units:c.cargoUnits,capacity:cargoCapacity(c)})),options:cargoTransferOptions({holds,systems,flyers:operationalCargo(flyers,bays),turn:s.turn,available})};
}
export function prepareBattleCargoTransfer(s,ship,orders,launch,loss,available,bays=null){
 const t=trial(ship),systems=cargoHolds(hull(ship)),flyers=owned(s,ship);
 if(!Array.isArray(orders))throw new RangeError('Invalid cargo orders');
 if(!orders.length)return null;
 const holds=Object.fromEntries(systems.map(h=>[h.id,reconcileHold(t.cargo[h.id],h,t.condition.damage.tracks[h.id]?.marked??0)]));
 return planCargoTransfers({holds,systems,flyers:operationalCargo(flyers,bays).map(reconcileFlyer),turn:s.turn,orders,launch,loss,available});
}
export function commitBattleCargoTransfer(s,ship,plan){
 if(!plan)return;
 trial(ship).cargo=plan.holds;
 for(const c of plan.flyers){const actual=s.shuttles.find(x=>x.id===c.id);actual.cargoUnits=c.cargoUnits;actual.cargoTransferTurn=c.cargoTransferTurn;actual.cargoDamageAccounted=c.cargoDamageAccounted;actual.cargoLost=c.cargoLost;}
 for(const e of plan.events)record(s,'cargo_transferred',{shipId:ship.id,...e});
}

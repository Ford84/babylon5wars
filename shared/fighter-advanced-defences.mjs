import {hasConfederationRules} from './confederation-rules.mjs';
import {fighterFlightData} from './fighter-catalog.mjs';
import {createAdaptiveArmour,adaptiveOptions,allocateAdaptiveArmour,recordAdaptiveExposure,adaptiveProtection} from './adaptive-armour.mjs';
import {selectShield} from './shields.mjs';
import {WEAPON_TYPES} from './weapon-types.mjs';

export function fighterShieldStrength(flight){
 return flight?.kind==='fighter-flight'&&!flight.flightCriticals?.specialLost?(fighterFlightData(flight.flightType).specialRules?.emShield??0):0;
}
export function fighterShieldSelection(flight,{range,attackerKind,selectedId}){
 const strength=fighterShieldStrength(flight),id='fighter-em-shield';
 return selectShield(strength?[{id,strength,absorptionDisabled:false}]:[],{range,attackerKind,coveringIds:strength?[id]:[],selectedId,sameHexFighterProtection:hasConfederationRules(fighterFlightData(flight.flightType))});
}
// No preassigned adaptation is printed on the FCS. Each fighter has its own pool.
export function fighterAdaptiveState(data,fighter){
 const pool=data.specialRules?.adaptiveArmour??0;
 return pool?fighter.adaptiveArmour??createAdaptiveArmour({pool,maximumPerCategory:pool,preAvailable:0}):null;
}
export function fighterAdaptiveHit(data,fighter,{category,attackId,turn,damageBeforeArmour}){
 const state=fighterAdaptiveState(data,fighter);
 if(!state||!Object.hasOwn(WEAPON_TYPES,category))return {state,protection:0};
 const protection=adaptiveProtection(state,category);
 return {state:attackId&&Number.isInteger(turn)&&turn>0?recordAdaptiveExposure(state,{attackId,weaponCategory:category,hit:true,damageBeforeArmour,turn}):state,protection};
}
export function fighterAdaptiveOptionsForOwner(s,owner){
 if(s.scenario?.terrainType==='nebula'||s.fighterAdaptiveEW?.turn===s.turn&&Object.hasOwn(s.fighterAdaptiveEW.orders,owner))return [];
 return (s.fighterFlights??[]).filter(f=>f.owner_id===owner&&['deployed','aboard'].includes(f.status)).flatMap(f=>f.fighters.filter(x=>!x.destroyed&&!x.droppedOut).flatMap(x=>{
  const a=fighterAdaptiveState(fighterFlightData(f.flightType),x);if(!a||a.lastEWTurn>=s.turn)return [];
  const o=adaptiveOptions(a,s.turn);return Object.values(o.available).some(n=>n>0)?[{flightId:f.id,label:f.label??f.id,slot:x.slot,allocated:a.allocated,...o}]:[];
 }));
}
// Commit privately alongside the owner's ship EW; reveal only at finish EW.
export function commitFighterAdaptiveEW(s,owner,orders={}){
 if(!orders||typeof orders!=='object'||Array.isArray(orders))throw new RangeError('Invalid fighter adaptive orders');
 const options=fighterAdaptiveOptionsForOwner(s,owner),changes=[];
 for(const [id,slots] of Object.entries(orders)){
  if(!slots||typeof slots!=='object'||Array.isArray(slots))throw new RangeError('Invalid fighter slot allocation');
  for(const [slot,additions] of Object.entries(slots)){
   const o=options.find(x=>x.flightId===id&&String(x.slot)===slot);if(!o)throw new RangeError('Fighter adaptive allocation unavailable');
   const f=s.fighterFlights.find(f=>f.id===id),x=f.fighters.find(x=>x.slot===o.slot);
   changes.push({flightId:id,slot:o.slot,state:allocateAdaptiveArmour(fighterAdaptiveState(fighterFlightData(f.flightType),x),{turn:s.turn,phase:'ew',additions})});
  }
 }
 if(!options.length)return;
 if(s.fighterAdaptiveEW?.turn!==s.turn)s.fighterAdaptiveEW={turn:s.turn,orders:{}};
 s.fighterAdaptiveEW.orders[owner]=changes;
}
export function revealFighterAdaptiveEW(s){
 if(s.fighterAdaptiveEW?.turn!==s.turn)return [];
 const revealed=[];
 for(const changes of Object.values(s.fighterAdaptiveEW.orders))for(const c of changes){
  const x=s.fighterFlights.find(f=>f.id===c.flightId)?.fighters.find(x=>x.slot===c.slot);if(!x)continue;
  x.adaptiveArmour=c.state;revealed.push({flightId:c.flightId,slot:c.slot,allocated:c.state.allocated});
 }
 delete s.fighterAdaptiveEW;return revealed;
}

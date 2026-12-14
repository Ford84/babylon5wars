import {jumpPointOnBoard} from './jump-direction.mjs';
import {fighterFlightData} from './fighter-catalog.mjs';
import {shuttleBoxes} from './flyer-shuttle.mjs';
import {npcAttackAllowed} from './battle-ai-scenario.mjs';
import {DEFAULT_MAP_ENVIRONMENT} from './map-environment.mjs';
// Dedicated Vortex Disruptor route. Compendium PDF p86 / Cruiser SCS.
// Core Compendium base 20 is the default; an explicit scenario may use the printed 24.
import {hullProfile} from './hull-registry.mjs';
import {liveShip,trialOf,recordBattleEvent} from './battle-state-access.mjs';
import {weaponReadiness} from './weapon-readiness.mjs';
import {checkMountArc,lineOfSight} from './weapon-targeting.mjs';
import {hexDistance} from './phases.mjs';
import {phaseRestrictions} from './shadow-phasing.mjs';
import {vortexAttack} from './shadow-stage6-weapons.mjs';
import {scopedDice} from './dice.mjs';
export const shadowVortexBase=s=>s.scenario?.shadowVortexBase===undefined?20:[20,24].includes(s.scenario.shadowVortexBase)?s.scenario.shadowVortexBase:null;
const base=shadowVortexBase;
const hull=u=>hullProfile(trialOf(u).libraryId);
const mounts=u=>(hull(u)?.weaponMounts??[]).filter(m=>m.weaponId==='vortex-disruptor'&&hull(u).weapons.some(w=>w.id===m.weaponId&&w.verification?.sourceReviewed===true));
const supported=s=>base(s)!==null&&s.ships.some(u=>mounts(u).length>0);
const pending=s=>(s.shadowVortexTransits??[]).filter(t=>t.turn===s.turn&&!t.resolved);
export const pendingVortexTransits=s=>pending(s).length>0;
export function recordVortexTransit(s,u,p,{arrival=false}={}){
 if(!supported(s))return false;
 const small=['shuttle','fighter-flight'].includes(u.kind),t=small?null:trialOf(u),m=small||arrival?0:t.movement?.state?.moved;
 if(!small&&!arrival&&(t.movement?.turn!==s.turn||!Number.isSafeInteger(m)||m<0))throw new RangeError('Vortex transit requires authoritative movement distance');
 if(pending(s).some(x=>x.id===u.id))throw new RangeError('Duplicate vortex transit');
 const entry={id:u.id,pointId:p.id,turn:s.turn,arrival,distanceMoved:m+(s.jumpForcedTravel?.[u.id]?.turn===s.turn?s.jumpForcedTravel[u.id].hexes:0),vorlonEscape:!small&&hull(u)?.faction==='Vorlon Empire'&&hull(u)?.powerModel==='capacitor',resolved:false};
 (s.shadowVortexTransits??=[]).push(entry);
 recordBattleEvent(s,'shadow_vortex_transit_pending',entry);return true;
}
export function vortexDisruptorOptions(s,u){
 if(!supported(s)||!u?.private_state?.trial||!liveShip(u,s.turn)||s.scenario?.terrainType==='dark-matter'||phaseRestrictions(trialOf(u).condition.damage,s.turn,'vortex-disruptor').fireBlocked)return [];
 const points=(s.jumpPoints??[]).filter(p=>p.status==='open'&&!p.disrupted&&!p.visualOnly&&p.activeTurn<=s.turn&&jumpPointOnBoard(p,s.mapEnvironment??DEFAULT_MAP_ENVIRONMENT));
 return mounts(u).flatMap(m=>{
  const t=trialOf(u);if((t.condition.damage.tracks[m.id]?.marked??0)>=m.damageBoxes)return [];
  const r=weaponReadiness({trial:t,mountId:m.id,turn:s.turn,mode:'Special'});if(!r.ready)return [];
  return points.filter(p=>npcAttackAllowed(s,u.owner_id,p.owner_id??p.ownerId??s.ships.find(x=>x.id===p.shipId)?.owner_id)&&checkMountArc({shooter:u,target:p,arc:m.arc}).allowed&&lineOfSight({shooter:u,target:p,units:s.ships}).clear).map(p=>({mountId:m.id,pointId:p.id,label:p.label,range:hexDistance(u,p),targetNumber:base(s)-hexDistance(u,p)}));
 });
}
export function validateVortexOrders(s,u,requested=[],ordinary=[]){
 if(!Array.isArray(requested))throw new RangeError('Invalid vortex orders');
 if(!requested.length)return [];
 const options=vortexDisruptorOptions(s,u),seen=new Set();
 return requested.map(o=>{
  if(!o||seen.has(o.mountId)||ordinary.some(x=>x.mountId===o.mountId))throw new RangeError('Vortex mount can fire only once');
  const v=options.find(x=>x.mountId===o.mountId&&x.pointId===o.pointId);if(!v)throw new RangeError('No eligible open vortex in arc');
  seen.add(o.mountId);return {shipId:u.id,mountId:v.mountId,pointId:v.pointId};
 });
}
const transitUnit=(s,id)=>[...s.ships,...(s.shuttles??[]),...(s.fighterFlights??[]),...(s.jumpReinforcements?.ships??[]),...(s.jumpReinforcements?.shuttles??[]),...(s.jumpReinforcements?.fighterFlights??[])].find(u=>u.id===id);
function destroyTransit(s,u){
 if(u.kind==='shuttle'){u.status='destroyed';u.damage=shuttleBoxes(u);}
 else if(u.kind==='fighter-flight'){u.status='destroyed';for(const f of u.fighters)Object.assign(f,{destroyed:true,damage:fighterFlightData(u.flightType).structureBoxes,pilot:'killed'});}
 else {trialOf(u).condition.damage.shipDestroyed=true;u.escapeResolved=true;for(const craft of [...(s.shuttles??[]),...(s.fighterFlights??[]),...(s.jumpReinforcements?.shuttles??[]),...(s.jumpReinforcements?.fighterFlights??[])].filter(x=>x.carrierId===u.id&&x.status==='aboard'||x.capturedBy===u.id&&x.status==='captured'))destroyTransit(s,craft);}
 u.escaped=false;delete u.escapedTo;
}
export function finishVortexTransits(s){for(const x of pending(s)){x.resolved=true;x.destroyed=false;const u=transitUnit(s,x.id);if(u&&!x.arrival)u.escaped=true;recordBattleEvent(s,'shadow_vortex_transit_completed',{shipId:x.id,pointId:x.pointId});}}
export function settleVortexOrders(s,die){
 if(!supported(s)||s.shadowVortexResolvedTurn===s.turn)return;
 const orders=(s.declarations??[]).flatMap(d=>d.fire?.vortexOrders??[]);
 // Validate against surviving/operational source after ballistic tier, before ship fire.
 const ready=orders.flatMap(o=>{
  const u=s.ships.find(x=>x.id===o.shipId);const v=vortexDisruptorOptions(s,u).find(x=>x.mountId===o.mountId&&x.pointId===o.pointId);
  return v?[{u,v}]:[];
 });
 for(const {u,v} of ready){
  const p=s.jumpPoints.find(x=>x.id===v.pointId),history=trialOf(u).weaponReadiness[v.mountId][1];
  history.lastFiredTurn=s.turn;
  if(p.status!=='open'||p.disrupted){recordBattleEvent(s,'shadow_vortex_already_collapsed',{shipId:u.id,mountId:v.mountId,pointId:p.id});continue;}
  const roll=scopedDice(die,{actorId:u.owner_id,unitId:u.id,label:'Vortex Disruptor'})(20);
  const transits=pending(s).filter(x=>x.pointId===p.id),escapeRolls={};
  if(roll<=v.targetNumber)for(const x of transits.filter(t=>t.vorlonEscape)){
   const target=transitUnit(s,x.id);
   escapeRolls[x.id]=scopedDice(die,{actorId:target.owner_id,unitId:target.id,label:'Vorlon Vortex Escape'})(20);
  }
  const result=vortexAttack({base:base(s),range:v.range,roll,transits,escapeRolls});
  recordBattleEvent(s,'shadow_vortex_attack',{shipId:u.id,mountId:v.mountId,pointId:p.id,roll,...result});
  if(!result.hit)continue;
  for(const outcome of result.transits){
   const x=transits.find(t=>t.id===outcome.id),target=transitUnit(s,x.id);
   x.resolved=true;x.destroyed=outcome.destroyed;
   if(!x.arrival)target.escaped=outcome.escaped;
   if(outcome.destroyed)destroyTransit(s,target);
  }
  p.disrupted=true;p.disruptedTurn=s.turn;p.forcedClose=true;
  recordBattleEvent(s,'jump_point_disrupted',{pointId:p.id,shipId:p.shipId});
 }
 // Successful and missed attacks are resolved once. Survivors remain in
 // transit until closure, including later gravity-assisted departures.
 s.shadowVortexResolvedTurn=s.turn;
}

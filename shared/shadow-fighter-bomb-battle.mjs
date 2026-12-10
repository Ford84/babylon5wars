// Stage 7 dedicated battle adapters; no source hull is activated.
import {hullProfile} from './hull-registry.mjs';
import {liveShip,trialOf,recordBattleEvent} from './battle-state-access.mjs';
import {effectiveCondition,projectTrial} from './ship-condition.mjs';
import {hasFighterBombCarrier,isShadowFighter,initialBombLedger,bombAvailability,launchBomb,syncBombStructure,loseBombFighter,finishShadowFighterDiffusers} from './shadow-fighter-bombs.mjs';
import {fighterBombCarrierProfile,fighterBombPurchaseCount} from './shadow-fighter-bomb-carrier.mjs';
import {SHADOW_MEDIUM_FIGHTER_SOURCE as FIGHTER} from './shadow-medium-fighter-source.mjs';
import {newFighterFlight} from './centauri-combat-data.mjs';
import {phaseRestrictions} from './shadow-phasing.mjs';
import {physicalMountArc} from './weapon-targeting.mjs';
import {hexDistance} from './phases.mjs';
import {MAP_PRESETS,boardContains} from './battle-setup.mjs';
const hull=u=>hullProfile(trialOf(u).libraryId);
const ledgerOf=u=>trialOf(u).condition.damage.shadowBombs;
const record=(s,type,data)=>recordBattleEvent(s,type,data);
export function initialiseShadowBombCarrier(s,u){
 if(!hasFighterBombCarrier(hull(u)))return;
 const t=trialOf(u),d=t.condition.damage,p=fighterBombCarrierProfile(hull(u));
 if(d.shadowBombs)return;
 const complement=t.fighterComplement??[];
 if(complement.some(f=>!isShadowFighter(f)||!Array.isArray(f.fighters)))throw new RangeError('Only purchased Shadow essence can equip Fighter Bomb carriers');
 const count=complement.reduce((n,f)=>n+f.fighters.length,0);
 fighterBombPurchaseCount(hull(u),count);
 d.shadowBombs=initialBombLedger({carrierId:u.id,structureId:p.structure.id,structureBoxes:p.structure.boxes,marked:d.tracks[p.structure.id].marked,printedCapacity:p.capacity,purchased:count});
}
export function shadowBombLaunchOptions(s,u){
 if(!u?.private_state?.trial||!hasFighterBombCarrier(hull(u))||!s.operations)return null;
 const t=trialOf(u),d=t.condition.damage,p=fighterBombCarrierProfile(hull(u)),e=effectiveCondition(t,s.turn);
 if(!d.shadowBombs)return null;
 const a=bombAvailability(d.shadowBombs,s.turn),phase=phaseRestrictions(d,s.turn);
 const ready=liveShip(u,s.turn)&&!e.powerOff&&!e.commandDisabled&&!phase.fighterBlocked&&!phase.fireBlocked&&!e.destroyedSystems.includes(p.hangar.id)&&!t.powerAllocation?.deactivated?.includes(p.hangar.id)&&s.scenario?.terrainType!=='dark-matter';
 return {shipId:u.id,hangarId:p.hangar.id,maximum:ready?a.maximum:0,purchased:d.shadowBombs.purchased,freeStructure:a.freeCells.length,ready,range:10,arc:p.hangar.arc};
}
export function validateShadowBombOrder(s,u,requested){
 if(requested==null)return null;
 const o=shadowBombLaunchOptions(s,u);
 if(s.phase!=='fire_commit'||!o||!o.ready||!Number.isSafeInteger(requested.count)||requested.count<1||requested.count>o.maximum||!Number.isSafeInteger(requested.q)||!Number.isSafeInteger(requested.r))throw new RangeError('Fighter Bomb launch unavailable');
 const target={q:requested.q,r:requested.r},map=MAP_PRESETS[s.mapPreset]??MAP_PRESETS.standard,range=hexDistance(u,target);
 if(!boardContains(map,target)||range<1||range>10||!physicalMountArc({shooter:u,target,arc:o.arc}).allowed)throw new RangeError('Select a hex in the verified hangar arc within ten hexes');
 return {shipId:u.id,hangarId:o.hangarId,q:target.q,r:target.r,count:requested.count};
}
export function reconcileShadowBombs(s){
 for(const u of s.ships){
  const t=trialOf(u),d=t.condition.damage,old=d.shadowBombs;
  if(!old)continue;
  const track=d.tracks[old.structureId],sync=syncBombStructure(old,track.marked);
  let ledger=sync.ledger;
  for(const id of sync.severed)record(s,'shadow_fighter_severed',{shipId:u.id,fighterId:id});
  for(const flight of s.fighterFlights??[]){
   if(!isShadowFighter(flight)||flight.carrierId!==u.id)continue;
   for(const x of flight.fighters){
    const link=ledger.links.find(y=>y.id===x.shadowBombLink);
    if(!link)throw new RangeError('Missing original Fighter Bomb link');
    if(['active','severed'].includes(link.status)&&(x.destroyed||x.damage>=FIGHTER.structureBoxes)){
     const lost=loseBombFighter(ledger,link.id);ledger=lost.ledger;track.marked=lost.marked;
     if(lost.carrierDestroyed)d.shipDestroyed=true;
     record(s,'shadow_fighter_lost',{shipId:u.id,fighterId:link.id,structureLost:lost.structureLost,carrierDestroyed:lost.carrierDestroyed});
    }
    x.shadowSevered=ledger.links.find(y=>y.id===link.id)?.status==='severed';
   }
  }
  d.shadowBombs=ledger;
 }
}
export function settleShadowBombOrders(s){
 if(s.shadowBombResolvedTurn===s.turn)return;
 reconcileShadowBombs(s);
 for(const {fire} of s.declarations??[]){
  const order=fire.fighterBomb;
  if(!order)continue;
  const u=s.ships.find(x=>x.id===order.shipId),o=shadowBombLaunchOptions(s,u);
  if(!o?.ready||o.hangarId!==order.hangarId||order.count>o.maximum){record(s,'shadow_fighter_bomb_blocked',{shipId:order.shipId,reason:'Carrier or available structure changed before Weapons Fire'});continue;}
  const target={q:order.q,r:order.r},range=hexDistance(u,target);
  const result=launchBomb(ledgerOf(u),{turn:s.turn,count:order.count,range,inArc:range>0&&physicalMountArc({shooter:u,target,arc:o.arc}).allowed,ready:o.ready});
  trialOf(u).condition.damage.shadowBombs=result.ledger;
  s.fighterFlights??=[];
  const flightIds=[];
  for(let i=0;i<result.links.length;i+=6){
   const links=result.links.slice(i,i+6),flight=newFighterFlight(FIGHTER.id,links.length),id=links[0].id+':flight';
   flight.fighters=flight.fighters.map((x,j)=>({...x,shadowBombLink:links[j].id}));
   Object.assign(flight,{id,kind:'fighter-flight',owner_id:u.owner_id,carrierId:u.id,label:FIGHTER.name+' '+links[0].id.split(':').at(-1),status:'deployed',q:target.q,r:target.r,facing:u.facing,motionFacing:trialOf(u).movement?.state?.motionFacing??u.facing,speed:u.speed,launchedTurn:s.turn,weaponHistory:{},lastWeaponTurn:0,movement:null});
   s.fighterFlights.push(flight);flightIds.push(id);
  }
  record(s,'shadow_fighter_bomb_launched',{shipId:u.id,hangarId:order.hangarId,q:target.q,r:target.r,count:order.count,flightIds,links:result.links,roll:null});
 }
 s.shadowBombResolvedTurn=s.turn;
}
export function finishShadowFighterTurn(s){
 for(let i=0;i<(s.fighterFlights??[]).length;i++){
  const f=s.fighterFlights[i];
  if(!isShadowFighter(f)||f.status!=='deployed'||f.launchedTurn>=s.turn)continue;
  s.fighterFlights[i]=finishShadowFighterDiffusers(f,s.turn);
 }
}

// Kitchen Sink §§9.9.5–9.9.6 pp174–175. Conventional small-craft fire
// against visible stationary mines. No synthetic ship or firing lock-on.
import {mineAttackNumber,mineDamage,mineDistance} from './specialist-warfare.mjs';
import {fighterFlightData,fighterFlightStatus,resolveFlightAttack} from './centauri-combat-data.mjs';
import {fighterWeaponReadiness,fighterOrderKeys,recordFighterWeaponFire,rollFighterWeaponDamage} from './fighter-weapons.mjs';
import {fighterOperationalStats} from './fighter-support.mjs';
import {fighterWeaponArc} from './fighter-targeting.mjs';
import {armedShuttleProfile,armedShuttleArcs,flyerAttackPreview,resolveFlyerShot} from './combat-flyers.mjs';
import {isCombatFlyer} from './flyer-shuttle.mjs';
import {bearingDegrees,physicalMountArc,lineOfSight,enormousBlockingHexes,weaponRangePenalty} from './weapon-targeting.mjs';
import {terrainBlockingHexes} from './terrain-physical.mjs';
import {chaffPenalty} from './ship-missile-technology.mjs';
import {scopedDice} from './dice.mjs';
const need=(ok,msg)=>{if(!ok)throw new RangeError(msg)};
const enabled=s=>!!(s.minefield?.combatResearch||s.minefield?.dewShipCombatResearch)&&s.scenario?.terrainType==='clear-space';
const active=(u,s)=>u&&u.status==='deployed'&&!u.withdrawn&&!u.escaped&&!u.terrainLanded&&u.escapedTurn!==s.turn&&(u.kind!=='fighter-flight'||fighterFlightStatus(u).activeCount>0);
const visible=(s,u,m)=>m&&!m.destroyed&&!m.launched&&(!m.pending||m.kind==='dew')&&m.side!==u.owner_id&&Object.hasOwn(s.minefield?.seen?.[u.owner_id]??{},m.id);
const craft=s=>[...(s.fighterFlights??[]),...(s.shuttles??[])];
const flyerKey=(id,gun)=>JSON.stringify([id,gun]);
const direct=w=>!w.snapFire&&!w.shotSlots&&!w.proximity&&!w.proximityWeapon&&!w.ballistic&&!w.energyMine&&!/ballistic|energy mine|polarity|antimatter|ionic|matter|gravitic|discharge|plasma stream/i.test([w.class,w.weaponClass,w.name].join(' '))&&(/^\d+d\d+([+-]\d+)?$/i.test(w.damage??'')||Number.isSafeInteger(w.fixedDamage)&&w.fixedDamage>0);
function inspect(s,u,o){
 need(enabled(s)&&active(u,s),'Small-craft mine fire requires active craft in mine combat research');
 const m=s.minefield.mines.find(m=>m.id===o.mineId);need(visible(s,u,m),'Choose a detected stationary enemy mine');
 const target={id:'mine:'+m.id,q:m.q,r:m.r,owner_id:m.side,kind:'mine'},range=mineDistance(u,m),prior=s.lastHexEntry?.[u.id];
 const previous=range===0&&prior&&(prior.q!==m.q||prior.r!==m.r)?{shooter:prior,target}:null;
 const blockingHexes=[...terrainBlockingHexes(s.scenario),...enormousBlockingHexes(s.ships??[])];
 need(lineOfSight({shooter:u,target,blockingHexes}).clear,'Mine line of sight blocked');
 const generalLock=s.minefield.turn===s.turn?s.minefield.general?.[u.id]?.[m.id]??0:0;
 if(u.kind==='fighter-flight'){
  need(typeof o.weaponId==='string'&&o.gun===undefined,'Invalid fighter mine weapon');
  const data=fighterFlightData(u.flightType),w=fighterWeaponReadiness(data,u,s.turn).find(w=>w.id===o.weaponId);
  need(w?.ready&&direct(w)&&!data.specialRules?.individualCombat&&!/vorlon|shadow/i.test(data.faction??'')&&Number.isSafeInteger(w.guns)&&w.guns>0,'Choose a ready conventional damaging fighter weapon');
  const bearing=bearingDegrees(u,target,{sameHexPrevious:previous});
  need(fighterWeaponArc(u,target,bearing,w),'Mine outside verified fighter firing arc');
  need(!Number.isFinite(w.maximumRange)||range<=w.maximumRange,'Mine outside weapon range');
  const penalty=weaponRangePenalty({range,penaltyPerStep:w.rangePenaltyPerHex,hexesPerStep:w.rangeHexesPerStep??1});
  const fc=Array.isArray(w.fireControl)?w.fireControl:[0,0,0],ew=fighterOperationalStats(u).offensiveBonus-(u.jinking??0)-(u.combatPivoted?1:0)+chaffPenalty(u);
  return {m,w,data,range,generalLock,toHit:mineAttackNumber({mine:m,rangePenalty:penalty,fireControl:fc,generalLock,visible:true})+ew};
 }
 need(isCombatFlyer(u)&&!u.podAttachment&&Number.isSafeInteger(o.gun)&&o.weaponId===undefined,'Invalid armed shuttle mine weapon');
 const profile=armedShuttleProfile(u),w=profile.weapon,arc=armedShuttleArcs(u)[o.gun];
 need(w.gunIds.includes(o.gun)&&direct(w)&&arc&&physicalMountArc({shooter:u,target,arc,sameHexPrevious:previous}).allowed,'Mine outside verified armed shuttle arc or unsupported weapon');
 need(!Number.isFinite(w.maximumRange)||range<=w.maximumRange,'Mine outside weapon range');
 const adapted={...u,kind:'combat-flyer',movement:{...u.movement,turn:s.turn,complete:u.movement?.remaining===0,combatPivot:u.combatPivoted||u.movement?.combatPivot}};
 const preview=flyerAttackPreview(adapted,target,{gun:o.gun,turn:s.turn,range,baseDefence:0,arcVerified:true,arcAllows:true,lineOfSight:true,otherModifier:chaffPenalty(u)});
 need(preview.ready,'Armed shuttle gun unavailable');
 const toHit=mineAttackNumber({mine:m,rangePenalty:preview.rangePenalty,fireControl:[0,0,0],generalLock,visible:true})+preview.offensiveBonus+preview.pivotPenalty+chaffPenalty(u);
 return {m,w,adapted,preview,range,generalLock,toHit};
}
export function validateSmallCraftMineOrders(s,owner,orders=[],ordinary=[],flyerOrders=[]){
 need(Array.isArray(orders)&&orders.length<=100,'Invalid small craft mine orders');
 if(!orders.length)return [];
 need(Array.isArray(ordinary)&&Array.isArray(flyerOrders),'Invalid small craft orders');
 const used=new Set();
 for(const o of ordinary){const f=s.fighterFlights?.find(x=>x.id===o.attackerId);if(f)for(const k of fighterOrderKeys(f,fighterFlightData(f.flightType),o.weaponId??'primary'))used.add(k);}
 for(const o of flyerOrders)used.add(flyerKey(o.attackerId,o.gun));
 return orders.map(o=>{
  need(o&&typeof o.attackerId==='string'&&typeof o.mineId==='string'&&Object.keys(o).every(k=>['attackerId','mineId','weaponId','gun'].includes(k)),'Invalid small craft mine order');
  const u=craft(s).find(x=>x.id===o.attackerId&&x.owner_id===owner);
  const d=inspect(s,u,o),keys=d.data?fighterOrderKeys(u,d.data,o.weaponId):[flyerKey(u.id,o.gun)];
  need(keys.every(k=>!used.has(k)),'Small craft weapon may only be committed once across mine, attack and defensive fire');
  keys.forEach(k=>used.add(k));
  return {attackerId:u.id,mineId:d.m.id,...(d.data?{weaponId:o.weaponId}:{gun:o.gun})};
 });
}
export function smallCraftMineOptions(s,owner){
 if(!enabled(s)||s.phase!=='fighter_orders'||Object.hasOwn(s.fighterOrders??{},owner))return [];
 const result=[];
 for(const u of craft(s).filter(x=>x.owner_id===owner&&active(x,s))){
  const weapons=u.kind==='fighter-flight'?fighterWeaponReadiness(fighterFlightData(u.flightType),u,s.turn).filter(w=>w.ready).map(w=>({weaponId:w.id})):isCombatFlyer(u)?armedShuttleProfile(u).weapon.gunIds.map(gun=>({gun})):[];
  for(const m of s.minefield.mines.filter(m=>visible(s,u,m)))for(const w of weapons){
   const o={attackerId:u.id,mineId:m.id,...w};
   try{const d=inspect(s,u,o);result.push({...o,q:m.q,r:m.r,range:d.range,generalLock:d.generalLock});}catch(e){if(!(e instanceof RangeError))throw e;}
  }
 }
 return result;
}
// After the fighter-vs-fighter tier, before fighter-vs-ship damage. Snapshot
// the eligible shots so simultaneous mine destruction never cancels a second
// committed small-craft shot. Ship-tier destroyed mines are no longer targets.
export function resolveSmallCraftMineFire(s,die){
 if(!enabled(s)||s.smallCraftMineResolvedTurn===s.turn)return;
 const planned=[];
 for(const [owner,orders] of Object.entries(s.smallCraftMineOrders??{}))for(const o of orders){
  const u=craft(s).find(x=>x.id===o.attackerId&&x.owner_id===owner);
  try{planned.push({u,o,d:inspect(s,u,o)});}catch(e){if(!(e instanceof RangeError))throw e;}
 }
 for(const {u,o,d} of planned){
  const ctx={actorId:u.owner_id,unitId:u.id,targetId:'mine:'+d.m.id,attackId:JSON.stringify(['small-craft-mine',s.turn,u.id,o.weaponId??o.gun])};
  const roll=scopedDice(die,{...ctx,label:'Small Craft Mine Attack'})(20);
  let hits,volleys;
  if(d.data){
   const result=resolveFlightAttack(u,d.toHit,roll,d.w);hits=result.hits;
   volleys=Array.from({length:hits},()=>Array.from({length:d.w.guns},()=>rollFighterWeaponDamage(d.w,scopedDice(die,{...ctx,label:'Small Craft Mine Damage',formula:d.w.damage}),d.range)));
   Object.assign(u,recordFighterWeaponFire(d.data,u,s.turn,d.w.id));
  }else{
   hits=roll<=d.toHit?1:0;
   const dice=hits?Array.from({length:d.w.linked?d.w.guns:1},()=>scopedDice(die,{...ctx,label:'Small Craft Mine Damage',formula:d.w.damage})(d.w.damageDiceSides??6)):[];
   const result=resolveFlyerShot({...d.adapted,weaponHistory:u.weaponHistory},{...d.preview,threshold:d.toHit},roll,d.w.linked?dice:dice[0]);
   volleys=hits?[result.result.volleys??[result.result.damage]]:[];u.weaponHistory=result.craft.weaponHistory;
  }
  for(const volley of volleys)for(const damage of volley)Object.assign(d.m,mineDamage(d.m,damage));
  s.journal.push({turn:s.turn,phase:s.phase,type:'small_craft_mine_fire',attackerId:u.id,mineId:d.m.id,weaponId:o.weaponId??o.gun,roll,toHit:d.toHit,hits,volleys,destroyed:d.m.destroyed,visibleTo:[u.owner_id,d.m.side]});
 }
 s.smallCraftMineResolvedTurn=s.turn;
}

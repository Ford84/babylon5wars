import {surpriseRestricted} from './campaign-readiness.mjs';
import {shadowFighterControl} from './shadow-primordial.mjs';
import {reconcileSpecialistDamage} from './specialist-combat-state.mjs';
import {fighterOperationalStats} from './fighter-support.mjs';
import {movementHeading} from './movement-rules.mjs';
import {applyShadowRecoveryOverflow} from './vorchan-damage.mjs';
import {scopedDice} from './dice.mjs';
// Stage 7 dedicated battle adapters; no source hull is activated.
import {hullProfile} from './hull-registry.mjs';
import {liveShip,trialOf,recordBattleEvent} from './battle-state-access.mjs';
import {effectiveCondition,projectTrial} from './ship-condition.mjs';
import {hasFighterBombCarrier,isShadowFighter,initialBombLedger,bombAvailability,launchBomb,syncBombStructure,loseBombFighter,recoverBombFighter,recoveryEnergyPlan,finishShadowFighterDiffusers,dischargeFighter} from './shadow-fighter-bombs.mjs';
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
 if(!hull(u).shadowEquipment||!d.specialist?.diffusers)throw new RangeError('Fighter Bomb carrier requires reviewed canonical Shadow equipment');
 if(d.shadowBombs)return;
 const complement=t.fighterComplement??[];
 if(complement.some(f=>!isShadowFighter(f)||!Array.isArray(f.fighters)))throw new RangeError('Only purchased Shadow essence can equip Fighter Bomb carriers');
 const count=complement.reduce((n,f)=>n+f.fighters.length,0);
 fighterBombPurchaseCount(hull(u),count);
 d.shadowBombs=initialBombLedger({carrierId:u.id,structureId:p.structure.id,structureBoxes:p.structurePoints,marked:d.tracks[p.structure.id].marked,printedCapacity:p.capacity,purchased:count});
}
export function shadowBombLaunchOptions(s,u){
 if(!u?.private_state?.trial||!hasFighterBombCarrier(hull(u))||!s.operations)return null;
 const t=trialOf(u),d=t.condition.damage,p=fighterBombCarrierProfile(hull(u)),e=effectiveCondition(t,s.turn);
 if(!d.shadowBombs)return null;
 const a=bombAvailability(d.shadowBombs,s.turn),phase=phaseRestrictions(d,s.turn);
 const operational=liveShip(u,s.turn)&&!surpriseRestricted(t,s.turn)&&!e.powerOff&&!e.commandDisabled&&!phase.fighterBlocked&&!phase.fireBlocked&&s.scenario?.terrainType!=='dark-matter';
 const readyFor=b=>operational&&!(e.shadowCloud?.consecutive>=3)&&!e.destroyedSystems.includes(b.id)&&!t.powerAllocation?.deactivated?.includes(b.id);
 const common={shipId:u.id,purchased:d.shadowBombs.purchased,freeStructure:a.freeCells.length,range:10};
 if(p.multiBay){
  const bays=p.hangars.map(b=>({...common,hangarId:b.id,maximum:readyFor(b)?Math.min(6,a.maximum):0,ready:readyFor(b),arc:b.arc}));
  return {...common,bays,maximum:Math.min(a.maximum,bays.reduce((n,b)=>n+b.maximum,0)),ready:bays.some(b=>b.ready)};
 }
 const ready=readyFor(p.hangar);
 return {...common,hangarId:p.hangar.id,maximum:ready?a.maximum:0,ready,arc:p.hangar.arc};
}
export function validateShadowBombOrder(s,u,requested){
 if(requested==null)return null;
 const o=shadowBombLaunchOptions(s,u);
 if(s.phase!=='fire_commit'||!o||!o.ready)throw new RangeError('Fighter Bomb launch unavailable');
 const orders=o.bays?requested:[requested];
 if(!Array.isArray(orders)||!orders.length||orders.length>(o.bays?.length??1))throw new RangeError('Choose one launch per available hangar');
 const seen=new Set(),validated=orders.map(r=>{
  const bay=o.bays?o.bays.find(b=>b.hangarId===r?.hangarId):o;
  if(!bay?.ready||seen.has(bay.hangarId)||!Number.isSafeInteger(r?.count)||r.count<1||r.count>bay.maximum||!Number.isSafeInteger(r.q)||!Number.isSafeInteger(r.r))throw new RangeError('Fighter Bomb launch unavailable');
  seen.add(bay.hangarId);
  const target={q:r.q,r:r.r},map=MAP_PRESETS[s.mapPreset]??MAP_PRESETS.standard,range=hexDistance(u,target);
  if(!boardContains(map,target)||range<1||range>10||!physicalMountArc({shooter:u,target,arc:bay.arc}).allowed)throw new RangeError('Select a hex in the verified hangar arc within ten hexes');
  return {shipId:u.id,hangarId:bay.hangarId,q:target.q,r:target.r,count:r.count};
 });
 if(validated.reduce((n,r)=>n+r.count,0)>o.maximum)throw new RangeError('Shared Fighter Bomb purchase or structure pool exceeded');
 return o.bays?validated:validated[0];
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
    if(['active','severed'].includes(link.status)&&(flight.status==='destroyed'||x.destroyed||x.damage>=FIGHTER.structureBoxes)){
     const lost=loseBombFighter(ledger,link.id);ledger=lost.ledger;track.marked=lost.marked;
     if(lost.carrierDestroyed)d.shipDestroyed=true;
     record(s,'shadow_fighter_lost',{shipId:u.id,fighterId:link.id,structureLost:lost.structureLost,carrierDestroyed:lost.carrierDestroyed});
    }
    x.shadowSevered=ledger.links.find(y=>y.id===link.id)?.status==='severed';
   }
  }
  d.shadowBombs=ledger;
  refreshLateShadowPain(t,s.turn);
 }
}
export function settleShadowBombOrders(s){
 if(s.shadowBombResolvedTurn===s.turn)return;
 reconcileShadowBombs(s);
 for(const {fire} of s.declarations??[])for(const order of (Array.isArray(fire.fighterBomb)?fire.fighterBomb:fire.fighterBomb?[fire.fighterBomb]:[])){
  const u=s.ships.find(x=>x.id===order.shipId),options=shadowBombLaunchOptions(s,u),o=options?.bays?options.bays.find(b=>b.hangarId===order.hangarId):options;
  if(!o?.ready||o.hangarId!==order.hangarId||order.count>o.maximum){record(s,'shadow_fighter_bomb_blocked',{shipId:order.shipId,reason:'Carrier or available structure changed before Weapons Fire'});continue;}
  const target={q:order.q,r:order.r},range=hexDistance(u,target);
  const inArc=range>0&&range<=o.range&&physicalMountArc({shooter:u,target,arc:o.arc}).allowed;
  if(!inArc||!boardContains(MAP_PRESETS[s.mapPreset]??MAP_PRESETS.standard,target)){record(s,'shadow_fighter_bomb_blocked',{shipId:u.id,reason:'Launch hex no longer within range or arc'});continue;}
  const result=launchBomb(ledgerOf(u),{turn:s.turn,count:order.count,range,inArc,ready:o.ready});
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
  if(!isShadowFighter(f)||surpriseRestricted(f,s.turn)||f.status!=='deployed'||f.launchedTurn>=s.turn)continue;
  s.fighterFlights[i]=finishShadowFighterDiffusers(f,s.turn);
 }
}

function refreshLateShadowPain(t,turn){
 reconcileSpecialistDamage(hullProfile(t.libraryId),t.condition.damage,turn);
}
const heading=u=>Math.abs(u.speed)===0?null:movementHeading(u);
function recoveryDevices(h,d){
 const q=d.specialist?.diffusers;
 if(!h.shadowEquipment||!q)return [];
 return q.systems.filter(x=>x.marked<x.boxes&&!x.repairLocked).map(x=>({systemId:x.id,capacity:q.segments.filter(t=>t.systemId===x.id&&!t.destroyed).reduce((n,t)=>n+Math.max(0,t.capacity-t.stored),0)}));
}
export function shadowRecoveryOptions(s,u){
 if(!u?.private_state?.trial||!hasFighterBombCarrier(hull(u))||!liveShip(u,s.turn)||!ledgerOf(u))return [];
 const t=trialOf(u),d=t.condition.damage,m=t.movement?.state??{},r=phaseRestrictions(d,s.turn);
 if(surpriseRestricted(t,s.turn)||r.fighterBlocked||r.fireBlocked||m.pivotTurn===s.turn||m.agileRollTurn===s.turn||m.rollStartedTurn===s.turn||m.history?.some(x=>x.type?.startsWith('roll')||x.type==='agile-roll')||m.pivotInProgress||m.rollInProgress||m.pivotActive)return [];
 const devices=recoveryDevices(hull(u),d);
 return (s.fighterFlights??[]).filter(f=>isShadowFighter(f)&&f.carrierId===u.id&&f.owner_id===u.owner_id&&f.status==='deployed'&&f.launchedTurn<s.turn&&f.q===u.q&&f.r===u.r&&heading(f)===heading({...u,motionFacing:m.motionFacing??u.facing})&&Math.abs(f.speed)>=Math.abs(u.speed)&&Math.abs(f.speed)<=Math.abs(u.speed)+fighterOperationalStats(f).freeThrust).flatMap(f=>f.fighters.filter(x=>!x.destroyed&&!x.droppedOut&&x.damage<FIGHTER.structureBoxes&&ledgerOf(u).links.some(l=>l.id===x.shadowBombLink&&l.status==='active')).map(x=>({id:x.shadowBombLink,flightId:f.id,slot:x.slot,label:f.label+' · Fighter '+x.slot,transfer:x.damage+x.shadowDiffuser.tendrils.reduce((n,v)=>n+v,0),devices})));
}
export function shadowHangarOptions(s,u){
 const recover=shadowRecoveryOptions(s,u);
 return {shadowBomb:true,shadowRecovery:recover,available:recover.length>0,capacity:0,rate:0,aboard:[],recover:[],fighterAboard:[],fighterSlots:[],lossOptions:[],lossRequired:0,rejoinFlights:[],tractorRecover:[],podReload:[],marineLoad:[],reasons:recover.length?[]:['No eligible linked fighters in landing position'],fighterSupport:{recover:[],pilots:[],combine:[],ammo:[],reserve:0,capacity:0,ammoStock:0,ammoStocks:{},pilotTurns:0,combineTurns:0}};
}
export function applyShadowFighterRecovery(s,u,command,die){
 if(!hasFighterBombCarrier(hull(u))||s.phase!=='hangar')throw new RangeError('Fighter Bomb recovery unavailable');
 if(['launch','recover','loss','launchFighters','launchFighterSlots','tractorRecover','marineLoad','podReload','recoverFighters','replacePilots','recombineFlights','reloadAmmo','rejoinFlights','cargoTransfers'].some(k=>command[k]?.length)||command.collectOnLaunch)throw new RangeError('Shadow carriers do not use conventional hangar servicing');
 const orders=command.shadowRecover??[];
 if(!Array.isArray(orders)||orders.some(o=>!o||typeof o.id!=='string')||new Set(orders.map(o=>o.id)).size!==orders.length)throw new RangeError('Invalid Fighter Bomb recovery orders');
 reconcileShadowBombs(s);
 const initial=shadowRecoveryOptions(s,u);
 for(const o of orders){
  const option=initial.find(x=>x.id===o.id);
  if(!option||option.transfer>0&&option.devices.length&&!option.devices.some(x=>x.systemId===o.device)||option.transfer>0&&!option.devices.length&&o.device!=null)throw new RangeError('Choose a linked fighter and one online carrier diffuser');
 }
 for(const o of orders){
  const option=shadowRecoveryOptions(s,u).find(x=>x.id===o.id);
  // A previous landing may have destroyed/severed a later fighter's link.
  if(!option||option.transfer>0&&option.devices.length&&!option.devices.some(x=>x.systemId===o.device)){record(s,'shadow_fighter_recovery_blocked',{shipId:u.id,fighterId:o.id,reason:'Carrier, link or selected diffuser changed'});continue;}
  const flight=s.fighterFlights.find(f=>f.id===option.flightId),fighter=flight.fighters.find(x=>x.slot===option.slot),t=trialOf(u),h=hull(u);
  const result=recoverBombFighter(ledgerOf(u),{id:o.id,fighter,turn:s.turn,landingLegal:true});
  let d=t.condition.damage;d.shadowBombs=result.ledger;
  flight.fighters=flight.fighters.filter(x=>x.slot!==option.slot);
  if(!flight.fighters.some(x=>!x.destroyed&&x.damage<FIGHTER.structureBoxes))flight.status='reabsorbed';
  let absorbed=0,overflow=result.transfer,trace=[],randomSystem=null,randomRoll=null;
  if(result.transfer>0&&option.devices.length){
   const diffuser=d.specialist.diffusers,device=diffuser.systems.find(x=>x.id===o.device),tendrils=diffuser.segments.filter(x=>x.systemId===device.id),allocations=[];
   let left=result.transfer;
   for(const x of tendrils.filter(x=>!x.destroyed)){const amount=Math.min(left,Math.max(0,x.capacity-x.stored));if(amount){allocations.push({tendrilId:x.id,amount});left-=amount;}}
   const plan=recoveryEnergyPlan({amount:result.transfer,device:device.id,tendrils,allocations});
   for(const update of plan.updates)tendrils.find(x=>x.id===update.tendrilId).stored=update.stored;
   d.specialist.diffusers=diffuser;absorbed=plan.absorbed;overflow=plan.overflow;
  }
  if(overflow){
   // The source says random system, without specifying a table.
   // Provisional uniform choice of intact physical systems, excluding structure
   // unless no other surviving system exists; excess marks primary structure.
   const alive=h.scs.systems.filter(x=>x.verified&&d.tracks[x.id]&&d.tracks[x.id].marked<x.boxes),systems=alive.filter(x=>x.kind!=='structure'),eligible=systems.length?systems:alive;
   if(!eligible.length)throw new RangeError('No surviving system for recovery overflow');
   randomRoll=eligible.length===1?1:scopedDice(die,{actorId:u.owner_id,unitId:u.id,label:'Fighter Bomb Recovery Overflow'})(eligible.length);
   if(!Number.isSafeInteger(randomRoll)||randomRoll<1||randomRoll>eligible.length)throw new RangeError('Invalid recovery overflow die');
   randomSystem=eligible[randomRoll-1].id;
   const hit=applyShadowRecoveryOverflow(d,overflow,randomSystem,s.turn);d=hit.state;trace=hit.trace;
  }
  t.condition.damage=d;refreshLateShadowPain(t,s.turn);
  u.private_state.trial=projectTrial(t,s.turn);
  record(s,'shadow_fighter_reabsorbed',{shipId:u.id,fighterId:o.id,flightId:flight.id,slot:option.slot,transfer:result.transfer,diffuser:o.device??null,absorbed,overflow,randomSystem,randomRoll,trace,reusableTurn:s.turn+1});
  reconcileShadowBombs(s);
 }
}

export function refreshShadowFighterControl(s){
 for(const f of s.fighterFlights??[]){
  if(!isShadowFighter(f)||f.status!=='deployed')continue;
  const next=shadowFighterControl(f,s.ships,(u,flight)=>u.owner_id===flight.owner_id&&liveShip(u,s.turn)&&hasFighterBombCarrier(hull(u))&&!trialOf(u).condition.damage.shadowPhase?.escaped);
  if(next.shadowAutonomous!==f.shadowAutonomous){
   if(next.shadowAutonomous)record(s,'shadow_fighter_autonomous',{flightId:f.id,carrierId:f.carrierId??null,initiativeModifier:-3,offensiveModifier:-2});
   else if(f.shadowAutonomous===true)record(s,'shadow_fighter_control_restored',{flightId:f.id,carrierId:f.carrierId});
   f.shadowAutonomous=next.shadowAutonomous;
  }
 }
}

export function shadowFighterDischargeOptions(s,ownerId){
 return (s.fighterFlights??[]).filter(f=>f.owner_id===ownerId&&isShadowFighter(f)&&!surpriseRestricted(f,s.turn)&&f.status==='deployed'&&f.launchedTurn<s.turn).flatMap(f=>f.fighters.filter(x=>!x.destroyed&&!x.droppedOut&&x.damage<FIGHTER.structureBoxes&&x.shadowDiffuser.dischargedTurn<s.turn&&x.shadowDiffuser.tendrils.some(n=>n>0)).map(x=>({flightId:f.id,slot:x.slot,label:f.label??f.id,tendrils:x.shadowDiffuser.tendrils.map((stored,tendril)=>({stored,tendril})).filter(t=>t.stored>0)})));
}
export function shadowFighterDischargeActors(s){
 return [...new Set((s.fighterFlights??[]).map(f=>f.owner_id))].filter(id=>shadowFighterDischargeOptions(s,id).length);
}
export function commitShadowFighterDischarge(s,ownerId,orders){
 const options=shadowFighterDischargeOptions(s,ownerId);
 if(s.phase!=='shadow_fighter_discharge'||!options.length||!Array.isArray(orders)||orders.length!==options.length)throw new RangeError('Choose discharge for every eligible Shadow fighter');
 const key=o=>JSON.stringify([o.flightId,o.slot]),seen=new Set(),updates=[];
 for(const o of orders){
  const k=key(o),p=options.find(x=>key(x)===k);
  if(!p||seen.has(k)||!(o.tendril===null||p.tendrils.some(t=>t.tendril===o.tendril)))throw new RangeError('Invalid Shadow fighter discharge choice');
  seen.add(k);
  const f=s.fighterFlights.find(x=>x.id===o.flightId),i=f.fighters.findIndex(x=>x.slot===o.slot);
  updates.push({f,i,fighter:dischargeFighter(f.fighters[i],s.turn,o.tendril),tendril:o.tendril});
 }
 for(const {f,i,fighter,tendril} of updates){f.fighters[i]=fighter;record(s,'shadow_fighter_discharge',{flightId:f.id,slot:fighter.slot,tendril,stored:fighter.shadowDiffuser.tendrils});}
}

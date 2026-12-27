import {validateShadowCampaignCondition,restoreShadowCampaignCondition} from './campaign-shadow-bombs.mjs';
import {check,record,copy,integer} from './campaign-state.mjs';
import {hullProfile} from './hull-registry.mjs';
import {hangarBayStates,allocateHangarGroups,bayFits,configureCarrierHangar} from './hangar-bays.mjs';
import {carrierBayGroups} from './carrier-bay-operations.mjs';

// Portable server-owned condition contract. Never accept this from a client.
// Tactical geometry, target orders and phase locks are not strategic damage.
const inventoryKeys=['ammunitionReserve','ammunitionReserves','yMissileReserve','marineReserve','replacementPilots','ballisticLaunchers','disabledOfficers','killedOfficers','cargo','vorlonPower','capturedWeaponsLocked','marineCapture','originalOwnerId','osatControlLost','osatStabiliseThrough','vorlonAutonomous'];
const advancedKeys=['shields','jammers','adaptiveArmour','graviticGenerators'];
const trial=u=>u.private_state.trial;
const select=(o,keys)=>Object.fromEntries(keys.filter(k=>Object.hasOwn(o??{},k)).map(k=>[k,copy(o[k])]));
// Translate local battle clocks, preserving future delays and past history;
// the campaign does not equate a strategic pulse with one tactical turn.
const turnKeys=new Set(['turn','lastCriticalTurn','lastRepairTurn','repairLandedTurn','completedTurn','majorInitiativeTurn','disabledTurn','recoveredTurn','launchedTurn','lastWeaponTurn','lastDamagedTurn','hangarInterruptedTurn','transferTurn','cargoTransferTurn','ammoLaunchTurn','lastAmmoReloadTurn','lastDropoutTurn','shockDropoutTurn','capturedTurn','escapedTurn','lastHitTurn','hangarActionTurn','readyTurn','committedTurn','extraRechargeTurn','cooldownTurn','stabiliseThrough','osatStabiliseThrough','lastDischargeTurn','dischargedTurn','lastHitTurn','lastFiredTurn','lastActivatedTurn']);
export function rebaseCampaignClocks(value,sourceTurn,key=''){
 if(Array.isArray(value))return value.map(v=>rebaseCampaignClocks(v,sourceTurn));
 if(record(value)){
  if(key==='damageByTurn')return Object.fromEntries(Object.entries(value).filter(([k])=>Number.isInteger(Number(k))).map(([k,v])=>[String(Number(k)-sourceTurn),v]));
  if(key==='weaponHistory')return Object.fromEntries(Object.entries(value).map(([id,n])=>[id,Number.isInteger(n)?n-sourceTurn:n]));
  return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,rebaseCampaignClocks(v,sourceTurn,k)]));
 }
 return turnKeys.has(key)&&Number.isInteger(value)?value-sourceTurn:value;
}
function craftFor(battle,ship,key){
 const xs=(battle[key]??[]).filter(c=>c.carrierId===ship.id);
 // Stage 6 must decide the fate of deployed/escaped/captured craft first.
 check(xs.every(c=>['aboard','destroyed','disbanded','lost'].includes(c.status)),'Resolve non-aboard craft before recording campaign condition');
 const aboard=xs.filter(c=>c.status==='aboard');
 check(aboard.every(c=>c.owner_id===ship.owner_id&&!c.tractorHeld&&!c.podAttachment&&!c.capturedBy&&!c.fighters?.some(f=>f.recovery)),'Resolve captured or recovering craft before recording campaign condition');
 return copy(aboard);
}
export function captureCampaignCondition(battle,ship){
 check(battle.status==='finished'&&integer(battle.turn,1)&&battle.ships.some(x=>x.id===ship.id),'Finished battle required');
 return capturePortableShip(battle,ship);
}
// Only the trusted preparation adapter calls this before any combat occurs.
export function captureInitialCampaignCondition(battle,ship){
 check(battle.status==='active'&&battle.turn===1&&battle.phase==='power'&&battle.ships.length===1&&battle.ships[0]===ship,'Initial ship preparation required');
 return capturePortableShip(battle,ship);
}
function capturePortableShip(battle,ship){
 const t=trial(ship),captives=(battle.campaignCaptives??[]).filter(x=>x.craft.capturedBy===ship.id);check(record(t.condition)&&record(t.condition.damage)&&record(t.condition.effects),'Missing authoritative ship condition');
 check(!t.condition.damage.shipDestroyed,'Destroyed ship cannot return to service');
 // Target-specific EW locks cannot refer to a future battle's units.
 check(!(t.condition.effects.ewLock?.turn>battle.turn),'Resolve pending target-specific EW lock before transfer');
 return {version:1,initial:false,catalogId:t.libraryId,dataRevision:t.shipDataRevision??null,sourceTurn:battle.turn,...(Object.keys(ship.public_state?.hangarConversions??t.hangarConversions??{}).length?{hangarConversions:copy(ship.public_state?.hangarConversions??t.hangarConversions)}:{}),condition:copy(t.condition),inventory:select(t,inventoryKeys),advanced:select(t.advancedSystems,advancedKeys),jump:t.jump?{readyTurn:t.jump.readyTurn??battle.turn,powered:t.jump.powered!==false}:null,fighterFlights:craftFor(battle,ship,'fighterFlights'),shuttles:craftFor(battle,ship,'shuttles'),...(captives.length?{captives:copy(captives)}:{}),...(t.condition.damage.shadowBombs?{shadowFlights:copy((battle.campaignShadowFlights??[]).filter(f=>f.carrierId===ship.id))}:{})};
}
// Legacy station records may predate independent bay assignments. Reconcile
// their actual surviving craft; never regenerate a purchased/default complement.
// Incompatible types, overfilled bays and destroyed rails fail closed.
export function reconcileFreedomStationComplement(p){
 if(!['civilian-freedom-station','civilian-freedom-station-2258'].includes(p.catalogId))return {};
 const hull=configureCarrierHangar(hullProfile(p.catalogId),p.hangarConversions??{}).hull;
 check(hull?.hangar?.bays?.length,'Freedom Station hull unavailable');
 const ship={id:'saved-carrier'};
 const battle={fighterFlights:(p.fighterFlights??[]).map(f=>({...f,carrierId:ship.id})),shuttles:(p.shuttles??[]).map(s=>({...s,carrierId:ship.id}))};
 const groups=carrierBayGroups(battle,ship);
 let assignments;
 try{
  assignments=allocateHangarGroups(hull,hangarBayStates(hull,{condition:p.condition}),groups);
  const bays=hangarBayStates(hull,{condition:p.condition});
  for(const b of bays){
   const craft=groups.filter(g=>assignments[g.id]===b.systemId).flatMap(g=>g.craft);
   if(!bayFits(hull,b,craft))throw new RangeError('Occupied bay exceeds surviving capacity');
  }
 }catch(error){if(error instanceof RangeError)throw new RangeError('Incompatible legacy Freedom Station complement: '+error.message);throw error;}
 return assignments;
}
export function validateCarryover(p,u){
 check(record(p)&&p.version===1&&p.initial===false&&p.catalogId===u.catalogId&&p.dataRevision===u.dataRevision&&integer(p.sourceTurn,1),'Invalid portable ship condition');
 check(record(p.condition)&&record(p.condition.damage)&&record(p.condition.damage.tracks)&&record(p.condition.effects)&&!p.condition.damage.shipDestroyed,'Invalid saved damage');
 check(record(p.inventory)&&Object.keys(p.inventory).every(k=>inventoryKeys.includes(k))&&record(p.advanced)&&Object.keys(p.advanced).every(k=>advancedKeys.includes(k)),'Invalid persistent inventory');
 for(const k of ['fighterFlights','shuttles']){
  check(Array.isArray(p[k])&&new Set(p[k].map(c=>c.id)).size===p[k].length&&p[k].every(c=>record(c)&&typeof c.id==='string'&&c.status==='aboard'&&!c.capturedBy&&!c.tractorHeld&&!c.podAttachment),'Invalid saved carrier complement');
 }
 check(p.jump===null||record(p.jump)&&integer(p.jump.readyTurn,0)&&typeof p.jump.powered==='boolean','Invalid saved jump readiness');
 check(p.fighterFlights.every(f=>typeof f.flightType==='string'&&Array.isArray(f.fighters)&&new Set(f.fighters.map(x=>x.slot)).size===f.fighters.length),'Invalid saved fighter flight');
 if(p.captives!==undefined){
  check(Array.isArray(p.captives)&&new Set(p.captives.map(x=>x.craft?.id)).size===p.captives.length&&p.captives.every(x=>record(x)&&['fighter','shuttle'].includes(x.kind)&&record(x.craft)&&typeof x.craft.id==='string'&&typeof x.craft.owner_id==='string'&&typeof x.craft.capturedBy==='string'&&x.craft.status==='captured'&&!x.craft.tractorHeld&&!x.craft.podAttachment&&(x.kind!=='fighter'||typeof x.craft.flightType==='string'&&Array.isArray(x.craft.fighters)&&x.craft.fighters.length===1&&!x.craft.fighters[0].destroyed&&!x.craft.fighters[0].lost)),'Invalid saved captive complement');
 }
 reconcileFreedomStationComplement(p);
 validateShadowCampaignCondition(p,u);
 return p;
}
// New encounter clock: do not replay paid power, attack aspect choices or
// damage already observed. Keep physical damage, charge, critical penalties,
// repair expenditure and permanent pilot wounds. A strategic pulse is not a
// tactical turn, so this does not grant free capacitor recharge or healing.
export function resetCampaignSpecialistClocks(t){
 if(t.vorlonPower){
  t.vorlonPower={...t.vorlonPower,turn:0,shutdown:false,recharged:false,payments:{}};
  delete t.vorlonPower.petalsOpen;delete t.vorlonPower.campaignRestricted;
 }
 const d=t.condition.damage;
 if(d.specialist?.diffusers){
  d.specialist.diffusers.indeterminateAspects={};
  for(const sys of d.specialist.diffusers.systems)sys.lastDischargeTurn=0;
 }
 // Phase and rescue orders reference the old battlefield, not permanent
 // physical damage. A completed withdrawal re-enters from normal space.
 delete d.shadowPhase;delete d.shadowRescue;delete d.shadowTelepathy;
 if(d.specialist)delete d.specialist.phasing;
 delete t.condition.vorlonRepairModifiers;
 return t;
}
export function restoreCampaignCondition(battle,ship,p,u){
 validateCarryover(p,u);
 const t=trial(ship),from=p.sourceTurn,stationAssignments=reconcileFreedomStationComplement(p);
 if(p.hangarConversions){t.hangarConversions=copy(p.hangarConversions);if(ship.public_state)ship.public_state.hangarConversions=copy(p.hangarConversions);}
 const freshTracks=t.condition.damage.tracks,old=p.condition.damage.tracks;
 check(Object.keys(freshTracks).length===Object.keys(old).length&&Object.keys(freshTracks).every(k=>record(old[k])&&integer(old[k].marked,0)),'Saved condition does not match pinned hull tracks');
 t.condition=rebaseCampaignClocks(copy(p.condition),from);t.condition.lastCriticalTurn=0;
 for(const k of inventoryKeys){if(Object.hasOwn(p.inventory,k))t[k]=rebaseCampaignClocks(copy(p.inventory[k]),from);else delete t[k];}
 for(const k of advancedKeys)if(Object.hasOwn(p.advanced,k)){check(record(t.advancedSystems),'Missing advanced system state');t.advancedSystems[k]=rebaseCampaignClocks(copy(p.advanced[k]),from);}
 if(p.jump&&t.jump){t.jump={...t.jump,readyTurn:Math.max(1,p.jump.readyTurn-from),powered:p.jump.powered,maintaining:false};}
 // Rebase the finite ballistic inventory without manufacturing magazines.
 for(const l of Object.values(t.ballisticLaunchers??{})){l.turn=1;delete l.committedTurn;}
 for(const key of ['fighterFlights','shuttles']){
  const oldCraft=p[key],ids=new Map(oldCraft.map((c,i)=>[c.id,ship.id+'-campaign-'+key+'-'+(i+1)]));
  const imported=oldCraft.map(c=>{
   const n=rebaseCampaignClocks(copy(c),from);if(stationAssignments[c.id])n.hangarBayId=stationAssignments[c.id];n.id=ids.get(c.id);n.carrierId=ship.id;n.owner_id=ship.owner_id;n.status='aboard';n.q=ship.q;n.r=ship.r;n.facing=ship.facing;n.motionFacing=ship.facing;n.speed=ship.speed;n.initiative=null;
   if(c.originalCarrierId)n.originalCarrierId=ship.id;
   if(c.partialFlightRoot)n.partialFlightRoot=ids.get(c.partialFlightRoot)??n.id;
   if(c.fighters)for(const x of n.fighters)delete x.recovery;
   delete n.campaignAmbushAdvantage;delete n.campaignIndependent;delete n.campaignReadiness;delete n.movement;delete n.launchedTurn;delete n.terrainHazardEffects;delete n.hyperspaceCurrent;delete n.sameHexPrevious;
   return n;
  });
  battle[key]=(battle[key]??[]).filter(c=>c.carrierId!==ship.id).concat(imported);
 }
 for(const [i,{kind,craft}] of (p.captives??[]).entries()){
  const n=rebaseCampaignClocks(copy(craft),from);n.id=ship.id+'-campaign-captive-'+i;n.carrierId=ship.id;n.capturedBy=ship.id;n.capturedTurn=0;n.q=ship.q;n.r=ship.r;n.facing=ship.facing;n.motionFacing=ship.facing;n.speed=ship.speed;n.initiative=null;
  for(const k of ['campaignIndependent','campaignReadiness','campaignAmbushAdvantage','movement','partialFlightRoot','originalCarrierId'])delete n[k];
  if(n.owner_id===ship.owner_id)delete n.resistingPilot;
  if(n.resistingPilot){n.resistingPilot.slotId=n.resistingPilot.hangarId+':captive:'+n.id;delete n.resistingPilot.protectedTurn;delete n.resistingPilot.protectedMark;}
  battle[kind==='fighter'?'fighterFlights':'shuttles'].push(n);
 }
 // Operations always uses the explicit surviving craft lists, never purchases.
 t.fighterComplement=battle.fighterFlights.filter(c=>c.carrierId===ship.id&&c.status==='aboard').map(f=>copy(f));
 restoreShadowCampaignCondition(battle,ship,p);
 return resetCampaignSpecialistClocks(t);
}

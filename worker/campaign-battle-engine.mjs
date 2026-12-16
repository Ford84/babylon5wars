import {initialiseBattleShip} from '../shared/battle-initialisation.mjs';
import {enableOperations} from '../shared/vorchan-operations.mjs';
import {independentBattleFlight,validateIndependentBattleFlights} from '../shared/campaign-fighters.mjs';
import {check,campaignRoll} from '../shared/campaign-state.mjs';
import {campaignFleetRules,campaignHullSupported} from '../shared/campaign-fleet.mjs';
import {validateFleet,validateFleetPurchaseGroups} from '../shared/fleet-setup.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {createBattle,SCENARIO_RULES} from '../shared/automated-battle.mjs';
import {jumpRechargeAfterShutdown} from '../shared/jump-power.mjs';
import {isStarbase,systemDamageCapacity} from '../shared/starbase-rules.mjs';
import {isOrbitalSatellite,refreshSatelliteControl} from '../shared/orbital-satellite.mjs';
import {ballisticProfile} from '../shared/ballistic-battle.mjs';
import {updateBallisticPower} from '../shared/ballistic-weapons.mjs';
import {initialiseCampaignReadiness,inactiveCruiseWeapons} from '../shared/campaign-readiness.mjs';
import {restoreCampaignCondition,validateCarryover,captureInitialCampaignCondition} from '../shared/campaign-condition.mjs';
import {beginSelfRepairTurn} from '../shared/self-repair.mjs';
import {advancedSystemConfig} from '../shared/advanced-ship-state.mjs';
import {isCapacitorHull} from '../shared/vorlon-power.mjs';
import {hasPhasing} from '../shared/shadow-phasing.mjs';
import {projectTrial,effectiveCondition} from '../shared/ship-condition.mjs';
import {fleetEntryFromStoredShip} from './battle-persistence.mjs';

const lookup=campaignFleetRules.lookup;
export const campaignBattleEngine={
 lookup,makeFighter:independentBattleFlight,newId:()=>crypto.randomUUID(),die:(sides,s)=>campaignRoll(s,sides),
 validateReadiness(entries,definition={},location=null,ownerId=null){
  for(const e of entries){
   if(e.unit.kind==='fighter'){check(['ready','unarmed','surprised'].includes(e.readiness),'Independent flights cannot enter at convoy cruise stations');continue;}
   const h=lookup(e.unit.catalogId);check(h,'Campaign hull unavailable');
   check(campaignHullSupported(h,definition.specialistReady===true,definition.missions===true),'Specialist campaign hull unavailable for this scenario');
   if(isOrbitalSatellite(h)&&h.unmanned===true&&(e.unit.purchase.satelliteControl??'open-space')==='planetary'){
    check(location?.kind==='system'&&definition.facilities?.some(f=>f.slot===(e.unit.ownerId===ownerId?'alpha':'beta')&&f.systemId===location.systemId&&f.hexId===location.hexId),'Planetary satellite requires an explicitly friendly planetary control site (campaign facility)');
   }
   if(h.shadow?.fighterBomb)check(Number.isSafeInteger(definition.logistics?.shadowBombLinkPulses)&&definition.logistics.shadowBombLinkPulses>=1,'Configure Shadow Fighter Bomb link endurance');
   const special=e.readiness!=='ready'||e.jumpCold||e.ambushAdvantage;
   // Specialist reactor, organic and sectional power require separate review.
   // A normal fully ready battle remains supported by the existing engine.
   if(special)check(!h.scenarioOnly,'Scenario-only hull readiness unavailable');
   if(e.unit.condition.version===1){
    const p=validateCarryover(e.unit.condition,e.unit);
    check(campaignHullSupported(h,definition.specialistReady===true,definition.missions===true),'Specialist persistent condition requires reviewed adapter');
    const systems=h.scs.systems;
    check(Object.keys(p.condition.damage.tracks).length===systems.length&&systems.every(sys=>Number.isSafeInteger(p.condition.damage.tracks[sys.id]?.marked)&&p.condition.damage.tracks[sys.id].marked>=0&&p.condition.damage.tracks[sys.id].marked<=systemDamageCapacity(h,sys)),'Saved damage exceeds pinned hull tracks');
   }
  }
 },
 finaliseRestoredRoster(battle){
  // Battle creation checked fresh hulls. The saved damage and captures can
  // change command coverage; never clear a previously lost control flag.
  refreshSatelliteControl(battle,lookup,effectiveCondition);
  for(const ship of battle.ships)ship.private_state.trial=projectTrial(ship.private_state.trial,battle.turn);
 },
 restoreCondition(battle,ship,p,u){
  const t=restoreCampaignCondition(battle,ship,p,u);const h=lookup(u.catalogId);
  t.condition=beginSelfRepairTurn(h,t.condition,1);
  ship.private_state.trial=projectTrial(t,1);
  if(t.originalOwnerId)ship.public_state.capture={originalOwnerId:t.originalOwnerId,ownerId:ship.owner_id,locked:t.capturedWeaponsLocked===true,turn:1};
 },
 makeRow({unit,hull,position,battleUnitId}){
  // Only the purchase fields already validated at setup may enter a trial.
  const p=unit.purchase,keys=['fighterFlights','fighterAmmo','missileLoadout','fleetService','firstOneEra','asturiasScenarioYear','historicalFighterYear','baseRotation','satelliteControl','combatFlyers','boarding','hangarConversions'];
  const options=Object.fromEntries(keys.filter(k=>Object.hasOwn(p,k)).map(k=>[k,structuredClone(p[k])]));
  const trial={...newVorchanTrialState(battleUnitId,unit.ownerId,position.q,position.r,position.facing),...options,libraryId:hull.id,shipDataRevision:hull.dataRevision,fighterFlights:options.fighterFlights??{}};
  return {id:battleUnitId,owner_id:unit.ownerId,label:hull.name,...position,campaignCarryover:unit.condition.version===1,public_state_json:JSON.stringify({libraryId:hull.id,trial:true,combatPoints:unit.combatPoints}),private_state_json:JSON.stringify({trial})};
 },
 validateRows(rows,players,year,flights=[]){
  const autonomousOwners=validateIndependentBattleFlights(flights,players,'standard');
  if(!rows.length){check(autonomousOwners.length===players.length,'Both players need a force');return;}
  const entries=rows.map(fleetEntryFromStoredShip);
  // firstOneEra is not included in the legacy stored-entry helper.
  entries.forEach((e,i)=>{const p=JSON.parse(rows[i].private_state_json).trial;if(p.firstOneEra!==undefined)e.firstOneEra=p.firstOneEra;});
  const checked=validateFleet(entries,players,'standard','free',{battleYear:year,autonomousOwners});validateFleetPurchaseGroups(checked,players);
 },
 create(rows,players,initialDie,campaignFlights=[]){return createBattle(rows,players,'standard',{operations:true,interactiveDice:true,mapEnvironment:'normal-space',scenario:{...SCENARIO_RULES,id:'campaign-encounter',label:'Campaign Encounter',terrainType:'clear-space',vorlonStartingChargePolicy:'full'},initialDie,campaignFlights,skipInitialDamageIds:rows.filter(r=>r.campaignCarryover).map(r=>r.id)});},
 applyReadiness(ship,entry,battle,die){
  const h=lookup(entry.unit.catalogId),t=ship.private_state.trial;
  const cold=entry.readiness==='unarmed'||entry.readiness==='surprised';
  if(entry.unit.endurancePenalty)t.campaignEndurancePenalty=entry.unit.endurancePenalty;
  initialiseCampaignReadiness(battle,ship,{...entry,weaponMountIds:h.weaponMounts.map(m=>m.id)},die);
  // Previously deployed linked fighters share the fleet's initial readiness.
  for(const f of battle.fighterFlights??[])if(f.carrierId===ship.id&&f.status==='deployed'&&f.fighters?.some(x=>x.shadowBombLink)){f.campaignLinkedReadiness=true;f.campaignReadiness={mode:entry.readiness==='cruise'?'ready':entry.readiness,checkedTurn:1};f.campaignAmbushAdvantage=entry.ambushAdvantage===true;}
  if(cold){
   for(const guns of Object.values(t.weaponReadiness??{}))for(const history of Object.values(guns)){history.lastFiredTurn=0;history.lastActivatedTurn=1;}
   for(const state of Object.values(t.advancedSystems?.sustained??{}))state.armed=0;
  }
  const unavailable=new Set(inactiveCruiseWeapons(t));
  for(const mount of h.weaponMounts){
   const l=t.ballisticLaunchers?.[mount.id],profile=ballisticProfile(mount.weaponId);
   if(l&&profile){
    if(cold||unavailable.has(mount.id)||l.magazineDestroyed){
     t.ballisticLaunchers[mount.id]={...updateBallisticPower(l,{turn:1,powered:false,profile}),...(!profile.magazine&&!profile.generated&&!l.magazineDestroyed?{campaignColdStart:true}:{})};
    }else{
     // Strategic battle stations restore energy arming, never spent ammunition.
     const next={...l,turn:1,online:true};delete next.committedTurn;delete next.campaignColdStart;
     if(profile.magazine)next.chargedTurns=next.stored?profile.armingTurns:0;
     else{next.stored=profile.capacity;if(profile.generated)next.chargedTurns=profile.armingTurns;}
     t.ballisticLaunchers[mount.id]=next;
    }
   }
  }
  const sustained=advancedSystemConfig(h).sustained;
  if(entry.ambushAdvantage)for(const [id,state] of Object.entries(t.advancedSystems?.sustained??{}))if(sustained[id])state.armed=Math.max(state.armed,sustained[id].armingTurns-1);
  if(entry.jumpCold&&h.jumpDelay)t.jump={...t.jump,readyTurn:jumpRechargeAfterShutdown(h,1),powered:false};
  ship.private_state.trial=projectTrial(t,1);
 }
};

// Materialise a purchased complement without creating a game or an opponent.
export function prepareCampaignCarrier(s,u){
 const h=lookup(u.catalogId);
 check(u.kind==='ship'&&u.condition.initial===true&&campaignHullSupported(h,s.definition.specialistReady===true,s.definition.missions===true)&&u.dataRevision===(h.dataRevision??null),'Unavailable initial carrier');
 // Limit this adapter to conventional mobile hulls: the ordinary constructor
 // handles printed starting damage and purchased equipment with campaign RNG.
 check(!isCapacitorHull(h)&&!hasPhasing(h)&&!h.shadowEquipment&&!isStarbase(h)&&!isOrbitalSatellite(h),'Specialist carrier preparation not yet reviewed');
 check(h.scs.systems.some(x=>x.kind==='hangar'),'Ship has no hangar');
 const scenario={...SCENARIO_RULES,id:'campaign-encounter',label:'Campaign Encounter',terrainType:'clear-space',vorlonStartingChargePolicy:'full'},journal=[];
 const row=campaignBattleEngine.makeRow({unit:u,hull:h,position:{q:0,r:0,facing:0,speed:0},battleUnitId:u.id});
 const ship=initialiseBattleShip(row,{operations:true,mapEnvironment:'normal-space',terrainType:'clear-space',scenario,initialDie:sides=>campaignRoll(s,sides),journal});
 const b={status:'active',phase:'power',turn:1,ships:[ship],scenario,mapEnvironment:'normal-space',mapPreset:'standard',journal};
 enableOperations(b);
 return validateCarryover(captureInitialCampaignCondition(b,ship),u);
}

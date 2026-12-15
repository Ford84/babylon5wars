import {check,campaignRoll} from '../shared/campaign-state.mjs';
import {campaignFleetRules} from '../shared/campaign-fleet.mjs';
import {validateFleet,validateFleetPurchaseGroups} from '../shared/fleet-setup.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {createBattle,SCENARIO_RULES} from '../shared/automated-battle.mjs';
import {crewQuality,crewJumpDelay} from '../shared/crew-rules.mjs';
import {isCapacitorHull} from '../shared/vorlon-power.mjs';
import {hasPhasing} from '../shared/shadow-phasing.mjs';
import {projectTrial} from '../shared/ship-condition.mjs';
import {fleetEntryFromStoredShip} from './battle-persistence.mjs';

const lookup=campaignFleetRules.lookup;
export const campaignBattleEngine={
 lookup,newId:()=>crypto.randomUUID(),die:(sides,s)=>campaignRoll(s,sides),
 makeRow({unit,hull,position,battleUnitId}){
  // Only the purchase fields already validated at setup may enter a trial.
  const p=unit.purchase,keys=['fighterFlights','fighterAmmo','missileLoadout','fleetService','firstOneEra','asturiasScenarioYear','historicalFighterYear','baseRotation','satelliteControl','combatFlyers','boarding','hangarConversions'];
  const options=Object.fromEntries(keys.filter(k=>Object.hasOwn(p,k)).map(k=>[k,structuredClone(p[k])]));
  const trial={...newVorchanTrialState(battleUnitId,unit.ownerId,position.q,position.r,position.facing),...options,libraryId:hull.id,shipDataRevision:hull.dataRevision,fighterFlights:options.fighterFlights??{}};
  return {id:battleUnitId,owner_id:unit.ownerId,label:hull.name,...position,public_state_json:JSON.stringify({libraryId:hull.id,trial:true,combatPoints:unit.combatPoints}),private_state_json:JSON.stringify({trial})};
 },
 validateRows(rows,players,year){
  const entries=rows.map(fleetEntryFromStoredShip);
  // firstOneEra is not included in the legacy stored-entry helper.
  entries.forEach((e,i)=>{const p=JSON.parse(rows[i].private_state_json).trial;if(p.firstOneEra!==undefined)e.firstOneEra=p.firstOneEra;});
  const checked=validateFleet(entries,players,'standard','free',{battleYear:year});validateFleetPurchaseGroups(checked,players);
 },
 create(rows,players,initialDie){return createBattle(rows,players,'standard',{operations:true,interactiveDice:true,mapEnvironment:'normal-space',scenario:{...SCENARIO_RULES,id:'campaign-encounter',label:'Campaign Encounter',terrainType:'clear-space'},initialDie});},
 applyReadiness(ship,entry){
  const h=lookup(entry.unit.catalogId),t=ship.private_state.trial;
  if(entry.readiness==='unarmed'){
   // Normal gun histories represent one arming turn during turn 1, zero
   // completed before the scenario. Specialist weapons require other stores.
   check(!isCapacitorHull(h)&&!hasPhasing(h)&&!Object.keys(t.ballisticLaunchers??{}).length&&!Object.keys(t.advancedSystems?.sustained??{}).length&&(h.weaponMounts??[]).every(m=>Object.hasOwn(t.weaponReadiness??{},m.id)),'Silent-running specialist weapon readiness is not integrated');
   for(const guns of Object.values(t.weaponReadiness))for(const history of Object.values(guns)){history.lastFiredTurn=0;history.lastActivatedTurn=1;}
  }
  if(entry.jumpCold&&h.jumpDelay){
   check(!hasPhasing(h)&&!isCapacitorHull(h),'Specialist jump readiness is not integrated');
   // Cold drive starts its printed recharge at turn 1, using the existing
   // crew-adjusted delay and authoritative jump availability check.
   t.jump={...t.jump,readyTurn:1+crewJumpDelay(h.jumpDelay,crewQuality(h)),powered:false};
  }
  ship.private_state.trial=projectTrial(t,1);
 }
};

// Kitchen Sink §§13.1–13.4, Table 16, Table 18. Campaign-only flight port.
// Independent flights are not carrier purchases and never create a dummy ship.
// This initial adapter supports reviewed conventional six-fighter profiles
// without separately purchased ammunition or crew. Other types fail closed.
import {check,record,integer,copy} from './campaign-state.mjs';
import {FIGHTER_CATALOG,fighterFlightData} from './fighter-catalog.mjs';
import {newFighterFlight,fighterFlightStatus} from './centauri-combat-data.mjs';
import {MAP_PRESETS,boardContains} from './battle-setup.mjs';
import {availableInBattleYear} from './battle-year.mjs';
import {validateVariantCounts} from './variant-deployment.mjs';
export function independentFighterSupported(f){
 return !!(f&&f.selectable!==false&&f.fighterCount===6&&integer(f.combatPoints,1)&&f.fullFlightCombatPoints===6*f.combatPoints&&integer(f.serviceYear,1)&&!f.ammunitionWeapon&&!f.optionalNavigator&&!f.hardpoints&&!f.hardpointAmmo&&!f.missileLoadout&&!f.specialRules?.individualCombat&&!['Shadow','Shadows','Vorlon','Vorlon Empire'].includes(f.faction));
}
export const independentFighterCatalog=()=>FIGHTER_CATALOG.filter(independentFighterSupported);
export function campaignFighterPurchase(s,actor,p){
 check(s.definition.independentFighters===true&&record(p)&&Object.keys(p).every(k=>['catalogId','kind'].includes(k))&&p.kind==='fighter','Independent fighter purchases are not enabled');
 const f=independentFighterCatalog().find(f=>f.id===p.catalogId),side=s.definition.sides.find(x=>x.slot===(actor===s.ownerId?'alpha':'beta'));
 check(f&&side&&(side.faction===null||side.faction===f.faction)&&availableInBattleYear(f,s.definition.year),'Unavailable independent fighter or wrong faction/date');
 return {catalogId:f.id,kind:'fighter',combatPoints:f.fullFlightCombatPoints,dataRevision:f.dataRevision??null};
}
export function validateIndependentFighterRoster(s,actor,ps){
 check(ps.length<=17,'Maximum 17 independent flights per side');
 const entries=ps.map(p=>{campaignFighterPurchase(s,actor,p);return {record:fighterFlightData(p.catalogId),count:1};});
 // Count purchased carrier variants together with independent purchases; do not
 // turn a carrier purchase into a second source of rare deployment allowance.
 for(const u of s.units.filter(u=>u.ownerId===actor&&u.kind==='ship')){
  if(u.condition?.version===1){
   for(const f of u.condition.fighterFlights??[]){const d=fighterFlightData(f.flightType),n=f.fighters.filter(x=>!x.destroyed&&!x.lost).length;if(n)entries.push({record:d,count:Math.ceil(n/d.fighterCount)});}
  }else for(const [id,count] of Object.entries(u.purchase?.fighterFlights??{}))if(count>0)entries.push({record:fighterFlightData(id),count});
 }
 validateVariantCounts(entries,id=>fighterFlightData(id).name);
}
export function newCampaignFighter(s,actor,p,id,taskForceId){
 const v=campaignFighterPurchase(s,actor,p);
 return {id,ownerId:actor,taskForceId,catalogId:v.catalogId,kind:'fighter',condition:{initial:true},purchase:{catalogId:v.catalogId,kind:'fighter'},combatPoints:v.combatPoints,dataRevision:v.dataRevision,enduranceAge:0,endurancePenalty:0,enduranceImmobile:false};
}
export function validateIndependentCondition(u){
 const f=fighterFlightData(u.catalogId);
 check(independentFighterSupported(f)&&u.dataRevision===(f.dataRevision??null),'Fighter profile revision unavailable');
 const p=u.condition;
 if(p.initial===true){check(Object.keys(p).length===1,'Invalid initial fighter condition');return newFighterFlight(f.id,f.fighterCount);}
 check(p.version===1&&p.initial===false&&record(p.flight)&&p.flight.flightType===f.id,'Invalid persistent independent flight');
 const xs=p.flight.fighters;
 check(Array.isArray(xs)&&xs.length>=1&&xs.length<=f.fighterCount&&new Set(xs.map(x=>x.slot)).size===xs.length&&xs.every(x=>integer(x.slot,1)&&x.slot<=f.fighterCount&&integer(x.damage)&&x.damage<f.structureBoxes&&!x.destroyed&&!x.lost&&!x.droppedOut),'Invalid independent fighter survivors');
 return copy(p.flight);
}
export function independentMovementCapability(u){
 validateIndependentCondition(u);
 return {mobile:!u.enduranceImmobile,jump:false,elint:false,shadowRange:0,commerce:false};
}
// The trusted battle initializer receives this separately from client scenario
// options. Geometry and tactical phase orders never survive the encounter.
export function independentBattleFlight(u,battleUnitId,position,readiness='ready',ambushAdvantage=false){
 const f=validateIndependentCondition(u),d=fighterFlightData(u.catalogId);
 const xs=f.fighters.map(x=>{const n=copy(x);for(const k of ['lastDamagedTurn','lastWeaponTurn','repairLandedTurn','recovery','repairing','repairTurns'])delete n[k];return n;});
 return {...newFighterFlight(u.catalogId,xs.length),fighters:xs,id:battleUnitId,kind:'fighter-flight',owner_id:u.ownerId,carrierId:null,label:d.name,status:'deployed',...position,motionFacing:position.facing,scenarioDeployed:true,campaignIndependent:true,campaignReadiness:{mode:readiness,checkedTurn:1},campaignAmbushAdvantage:ambushAdvantage===true,launchedTurn:0,weaponHistory:{},lastWeaponTurn:0,movement:null};
}
export function validateIndependentBattleFlights(flights,players,mapPreset){
 check(Array.isArray(flights)&&flights.length<=34,'Invalid campaign flight count');
 const map=MAP_PRESETS[mapPreset],owners=new Set(players.map(p=>p.user_id)),ids=new Set();
 for(const f of flights){
  check(record(f)&&f.campaignIndependent===true&&f.kind==='fighter-flight'&&f.status==='deployed'&&f.carrierId===null&&owners.has(f.owner_id)&&typeof f.id==='string'&&!ids.has(f.id)&&boardContains(map,f)&&integer(f.facing)&&f.facing<6&&f.speed===0,'Invalid independent tactical deployment');
  check(['ready','unarmed','surprised'].includes(f.campaignReadiness?.mode),'Invalid independent readiness');ids.add(f.id);check(independentFighterSupported(fighterFlightData(f.flightType))&&fighterFlightStatus(f).activeCount>0,'Invalid independent tactical flight');
 }
 for(const owner of owners)check(flights.filter(f=>f.owner_id===owner).length<=17,'Too many independent flights');
 return [...new Set(flights.map(f=>f.owner_id))];
}
export function survivingIndependentOwners(s){
 return [...new Set((s.campaignIndependentFlights===true?s.fighterFlights??[]:[]).filter(f=>f.campaignIndependent===true&&f.status==='deployed'&&fighterFlightStatus(f).activeCount>0).map(f=>f.owner_id))];
}
export function independentAftermath(u,flight,winner){
 check(flight&&flight.campaignIndependent===true&&flight.owner_id===u.ownerId&&flight.flightType===u.catalogId,'Independent flight handoff mismatch');
 const d=fighterFlightData(u.catalogId);
 const recoverable=!flight.capturedBy&&!flight.tractorHeld&&(flight.status==='escaped'||flight.status==='deployed'&&(winner===u.ownerId||winner===null));
 if(!recoverable)return null;
 const fighters=flight.fighters.filter(x=>!x.destroyed&&!x.lost&&!x.droppedOut&&x.damage<d.structureBoxes).map(x=>copy(x));
 if(!fighters.length)return null;
 const next={...u,condition:{version:1,initial:false,flight:{...newFighterFlight(d.id,fighters.length),fighters}}};
 validateIndependentCondition(next);return next;
}

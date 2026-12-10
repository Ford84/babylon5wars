// FO9. Admission derives from reviewed equipment and operational rules,
// never faction, player-supplied state or a blanket First One label.
// Kitchen Sink §§10.18.5, 10.18.5.1–2, 10.18.10, 12.6–12.6.3.
import {isFirstOneTechnology,hasFirstOneCapability,firstOneTechnologyProfile} from './first-one-technology.mjs';
import {reviewedVorlonCapacitorProfile,reviewedVorlonFighterCarrier} from './vorlon-power.mjs';
import {isPlanetCrackerHull} from './planet-cracker-beam.mjs';
export const DIMENSIONAL_DRIVES=Object.freeze(['standard','advanced','traveller','phasing','extra-dimensional']);
export function dimensionalDriveProfile(hull){
 const engines=(hull?.scs?.systems??[]).filter(s=>s.kind==='jump-engine'&&s.verified===true&&Number.isInteger(s.boxes)&&s.boxes>0);
 const declared=hull?.firstOne?.driveType;
 if(declared!==undefined&&!DIMENSIONAL_DRIVES.includes(declared))return {type:null,operational:false,reason:'Unknown declared drive type'};
 // Special drives require their own reviewed transition controller; declaring
 // a type is not evidence that its damage/power/weapon rules are implemented.
 if(['traveller','phasing','extra-dimensional'].includes(declared))return {type:declared,operational:false,reason:'Special drive requires separate source-reviewed operational acceptance'};
 if(engines.length!==1||!Number.isInteger(hull?.jumpDelay)||hull.jumpDelay<=0)return {type:null,operational:false,reason:'No verified operational jump engine'};
 if(declared==='standard'&&hull.powerModel==='capacitor')return {type:null,operational:false,reason:'Conflicting jump power and declared drive'};
 if(reviewedVorlonCapacitorProfile(hull))return {type:'advanced',operational:true,systemId:engines[0].id};
 if(declared==='advanced')return {type:'advanced',operational:false,reason:'Unreviewed advanced jump power lifecycle'};
 return {type:'standard',operational:false,systemId:engines[0].id,reason:'Ordinary jump point rules are available on the single map only'};
}
export function dimensionalHullAdmission(hull){
 const drive=dimensionalDriveProfile(hull),reasons=[];
 if(!hull?.selectable||!hull?.automaticCombatReady)reasons.push('Hull has not been activated for automatic combat');
 if(!isFirstOneTechnology(hull)||!hasFirstOneCapability(hull,'advancedSensors'))reasons.push('Requires verified advanced-race technology and sensors');
 if(!['heavy_combat','capital'].includes(hull?.class))reasons.push('Unsupported dimensional ship class');
 if(!drive.operational)reasons.push(drive.reason);
 if(isPlanetCrackerHull(hull))reasons.push('Planet-Cracker scenario is not compatible with this trial');
 if(hull?.chameleonSensors!==undefined)reasons.push('Chameleon private contact rules require combined acceptance');
 if(hull?.fixedFighterComplement||hull?.hangar?.breachingPods||hull?.hangar?.assaultShuttles||hull?.hangar?.flyers||hull?.hangar?.cargoFlyers)reasons.push('Fixed specialist craft require combined acceptance');
 return {allowed:reasons.length===0,drive,reasons};
}
export function dimensionalPurchaseAdmission(p={},hull=null){
 const nonempty=o=>Object.values(o??{}).some(Boolean),heavy='vorlon-heavy-fighter-v2-2e-sf';
 const flights=Object.entries(p.fighterFlights??{}).filter(([,n])=>n!==0),complement=p.fighterComplement??[];
 // Only the existing reviewed carrier/fighter combination; original fleet
 // validation continues to enforce actual hangar size and purchase legality.
 const aboard=!flights.length&&!complement.length||reviewedVorlonFighterCarrier(hull)&&flights.every(([id,n])=>id===heavy&&Number.isSafeInteger(n)&&n>0)&&complement.every(f=>f.flightType===heavy&&Array.isArray(f.fighters)&&f.fighters.length>0&&f.fighters.every(x=>!x.telepath));
 return aboard&&!p.combatFlyers&&!nonempty(p.boarding)&&!nonempty(p.hangarConversions)&&!nonempty(p.missileLoadout)&&!p.chameleonDisguiseHullId;
}
export function firstOneAcceptanceReport(hulls){
 return hulls.filter(h=>isFirstOneTechnology(h)||Object.values(firstOneTechnologyProfile(h).capabilities).some(Boolean)||h.hybridTechnology===true).map(h=>({id:h.id,revision:h.dataRevision??null,active:h.selectable===true&&h.automaticCombatReady===true,technology:firstOneTechnologyProfile(h),dimensional:dimensionalHullAdmission(h)}));
}

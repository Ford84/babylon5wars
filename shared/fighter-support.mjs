import {fighterRocketSacrifice} from './fighter-prebattle-options.mjs';
import {fighterShieldDefence,fighterShieldThrust,fighterShieldConfig} from './fighter-shield-configuration.mjs';
import {independentFighterReadinessEffects,surpriseThrust} from './campaign-readiness.mjs';
import {autonomousShadowModifiers} from './shadow-primordial.mjs';
import {isShadowFighter} from './shadow-fighter-bombs.mjs';
import {fighterPetalDefence,fighterPetalThrust} from './vorlon-fighter-petals.mjs';
import {detachDerelictFighter} from './recovery-objects.mjs';
// Kitchen Sink 7.5: optional flight criticals; damage and pilot status persist.
import {navigatorBonus} from './fighter-navigators.mjs';
import {fighterFlightData} from './fighter-catalog.mjs';
import {scopedDice} from './dice.mjs';
export const survivingFighter=(x,d)=>!x.destroyed&&!x.droppedOut&&x.damage<d.structureBoxes;
export function fighterNavigatorActive(f,d=fighterFlightData(f.flightType)){
 const active=(f.fighters??[]).filter(x=>survivingFighter(x,d));
 return !!d.optionalNavigator&&active.length>0&&active.every(x=>x.navigator===true&&!x.navigatorDisabled);
}
export function fighterOperationalStats(f,d=fighterFlightData(f.flightType)){
 const c=f.flightCriticals??{},injured=(f.fighters??[]).filter(x=>survivingFighter(x,d)&&x.pilot==='injured').length;
 const hazard=f.terrainHazardEffects??{},shadow=autonomousShadowModifiers(f),cloud=f.shadowCloud?.exposure?.consecutive??0;
 const thrust=Math.max(1,d.freeThrust+fighterPetalThrust(f,d)+fighterShieldThrust(f,d)+(fighterRocketSacrifice(f,d)?.thrustBonus??0)-(c.thrustLoss??0)-2*injured),offensive=Math.max(0,Math.max(Math.ceil(d.offensiveBonus/2),d.offensiveBonus-(c.offensiveLoss??0)-injured-(hazard.offensiveLoss??0))+shadow.offensive);
 const readiness=independentFighterReadinessEffects(f),baseThrust=cloud?Math.floor(thrust/2):thrust,baseOffensive=Math.max(0,(cloud>=3?0:cloud===2?Math.round(offensive/4):cloud===1?Math.ceil(offensive/2):offensive)-(f.mineDetectionSpent??0));
 return {...d,defence:fighterPetalDefence(f,d,fighterShieldDefence(f,d)),...(d.shieldedDefence?{shieldedDefence:fighterPetalDefence(f,d,d.shieldedDefence)}:{}),navigatorActive:fighterNavigatorActive(f,d),initiativeBonus:d.initiativeBonus+(fighterRocketSacrifice(f,d)?.initiativeBonus??0)+readiness.initiative+shadow.initiative+(d.navigatorOption?navigatorBonus(f,d):fighterNavigatorActive(f,d)?d.optionalNavigator.initiativeBonus:0),freeThrust:surpriseThrust(baseThrust,readiness.mode,readiness.turn),offensiveBonus:readiness.restricted?Math.ceil(baseOffensive/2):baseOffensive,rechargeLoss:c.rechargeLoss??0,specialRules:{...d.specialRules,...(c.specialLost?{stealth:false,jammer:false,...(d.specialRules?.emShield?{emShield:0}:{})}:{})}};
}
export function resolveFighterCritical(f,turn,die){
 const n=structuredClone(f),d=fighterFlightData(f.flightType),damaged=n.fighters.filter(x=>x.lastDamagedTurn===turn);
 if(n.lastCriticalTurn===turn||!damaged.length||!n.fighters.some(x=>survivingFighter(x,d)))return {flight:n,result:null};
 const c=n.flightCriticals??={},roll=die(20),total=roll+damaged.length-1+(d.specialRules?.fighterCriticalModifier??0);
 n.lastCriticalTurn=turn;let effect='none',slot=null;
 if(total>=22||total>=20){
  const eligible=damaged.filter(x=>survivingFighter(x,d));
  if(eligible.length){const x=eligible[eligible.length===1?0:die(eligible.length)-1];slot=x.slot;if(total>=22){x.pilot='killed';x.droppedOut=true;effect='pilot-killed';}else{x.pilot='injured';effect='pilot-injured';}}
 }else if(total===19){c.rechargeLoss=(c.rechargeLoss??0)+1;effect='recharge';}
 else if(total>=17){c.thrustLoss=(c.thrustLoss??0)+2;effect='thrust';}
 else if(total>=15){c.offensiveLoss=(c.offensiveLoss??0)+1;effect='offensive';}
 else if(total>=12&&d.navigatorOption&&navigatorBonus(n,d)>0){c.specialLost=true;effect='special';}
 else if(total>=12&&fighterNavigatorActive(n,d)){for(const x of n.fighters)if(x.navigator)x.navigatorDisabled=true;effect='navigator';}
 else if(total>=12&&(d.specialRules?.stealth||d.specialRules?.jammer||d.specialRules?.emShield||fighterShieldConfig(d))&&!c.specialLost){c.specialLost=true;effect='special';}
 return {flight:n,result:{flightId:f.id,roll,total,effect,slot}};
}
export function finishFighterCriticals(s,die,record){
 if(!s.scenario?.fighterCriticals)return;
 for(const f of s.fighterFlights??[]){if(f.status!=='deployed'||isShadowFighter(f))continue;const r=resolveFighterCritical(f,s.turn,scopedDice(die,{actorId:f.owner_id,unitId:f.id,label:'Fighter Flight Critical'}));Object.assign(f,r.flight);if(r.result){record(s,'fighter_critical',r.result);if(r.result.effect==='pilot-killed'){const d=detachDerelictFighter(s,f,r.result.slot);if(d)record(s,'derelict_fighter_created',{craftId:d.id,flightId:f.id,slot:r.result.slot});}}}
}

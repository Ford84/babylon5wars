import {isLightCombatVessel} from './reactor-survival.mjs';
// B5W Rules Compendium, Breaching Pods / Marine Missions; Kitchen Sink 9.7–9.7.A, 10.4, 11.6.1.
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg);};
const integer=(n,min=0)=>Number.isInteger(n)&&n>=min;
const die=(n,sides)=>{check(integer(n,1)&&n<=sides,'Invalid die');return n;};
const mod6=n=>(n%6+6)%6;
export const MARINE_COST=10;
export function inherentMarines(hull){return hull?.marineComplement??0;}
export function extraMarineLimit(hull){return Math.ceil(hull.combatPoints/100);}
// The assault designation is independent of inherent, purchased or defending Marines.
// Slot availability is validated separately by boardingPurchase.
export function podLimit(hull){if(isLightCombatVessel(hull))return 1;return ({medium:1,heavy_combat:1,hcv:1,capital:2,enormous:4,base:4}[hull?.class]??0)*(hull?.assaultShip===true?2:1);}
export function boardingModifier({attackerCanRam=false,defenderCanRam=false,attackerSoldiers=0,defenderSoldiers=0,destroyedSection=false,delivery=false,casualties=0}={}){
 check([0,1,2].includes(attackerSoldiers)&&[0,1,2].includes(defenderSoldiers)&&integer(casualties),'Invalid soldier quality');
 return Number(defenderCanRam)-Number(attackerCanRam)+(delivery?defenderSoldiers-attackerSoldiers-2*Number(destroyedSection):Number(defenderSoldiers>0)-Number(attackerSoldiers>0))+casualties;
}
export function deliveryOutcome(roll,modifier=0,securityShift=0){die(roll,10);check(Number.isInteger(modifier)&&Number.isInteger(securityShift)&&Math.abs(securityShift)<=2,'Invalid modifier');const total=roll+modifier+securityShift;return {roll,modifier,securityShift,total,outcome:total<=5?'entered':total<=8?'repelled':'killed'};}
export function missionOutcome(mission,roll,modifier=0,securityShift=0){
 die(roll,10);check(Number.isInteger(modifier)&&Number.isInteger(securityShift)&&Math.abs(securityShift)<=2,'Invalid modifier');const total=roll+modifier+securityShift;
 let outcome,damageDice=0,damageBonus=0,temporary=null,casualtyPenalty=0;
 switch(mission){
 case 'sabotage': if(total<=1){outcome='success';damageDice=3;damageBonus=2;}else if(total<=3){outcome='success';damageDice=1;damageBonus=2;}else if(total<=5){outcome='killed';damageDice=1;damageBonus=2;}else if(total<=8){outcome='retry';casualtyPenalty=1;}else outcome=roll===10?'captured':'killed';break;
 case 'havoc':if(total<=1){outcome='success';damageDice=1;}else if(total<=5){outcome='success';temporary=['initiative','sensors','thrust','lock-on'][total-2];}else if(total<=8){outcome='retry';casualtyPenalty=1;}else outcome='killed';break;
 case 'rescue':outcome=total<=2?'success':total<=4?'success-killed':total<=6?'retry':'killed';casualtyPenalty=outcome==='retry'?1:0;break;
 case 'satellite':outcome=total<=2?'deactivated':total<=4?'temporary-deactivation-killed':total<=6?'retry':'killed';casualtyPenalty=outcome==='retry'?1:0;break;
 default:throw new RangeError('Unknown marine mission');
 }
 return {mission,roll,modifier,securityShift,total,outcome,damageDice,damageBonus,temporary,casualtyPenalty};
}
export function podAttachment({pod,target,turn,section,attachedCount=0,advancedArmour=false,roll=null}){
 const delta=Math.abs(target.speed)-Math.abs(pod.speed),limit=(isLightCombatVessel(target)||target.class==='osat')?1:2;
 const eligible=pod.status==='deployed'&&pod.q===target.q&&pod.r===target.r&&Math.abs(delta)<=pod.thrust&&!advancedArmour&&(pod.detachedTurn===turn-1||pod.launchedTurn!==turn-1)&&attachedCount<limit;
 if(!eligible)return {eligible:false,attached:false,section};
 if(delta>0&&roll===null)return {eligible:true,needsRoll:true,section};
 return {eligible:true,attached:delta<=0||die(roll,10)>=delta,section};
}
export function captureDefenders(rammingFactor,eliteGround=false,extra=0){check(integer(rammingFactor)&&integer(extra),'Invalid garrison');return Math.ceil(rammingFactor/(eliteGround?15:20))+extra;}
export function captureRound({attackers,defenders,attackerElite=false,defenderElite=false,attackerWonSpace=false,defenderWonSpace=false,attackRolls,defenceRolls}){
 check(integer(attackers)&&integer(defenders)&&attackRolls.length===attackers&&defenceRolls.length===defenders,'Invalid capture rolls');
 const hits=(rolls,elite,won)=>rolls.filter(r=>die(r,10)-Number(elite)-Number(won)<=5).length;
 return {attackers:Math.max(0,attackers-hits(defenceRolls,defenderElite,defenderWonSpace)),defenders:Math.max(0,defenders-hits(attackRolls,attackerElite,attackerWonSpace))};
}
export function crashLandingModifier(target){const speed=Math.abs(target.speed);return 4-4+(target.class==='capital'?2:0)+(target.class==='enormous'?6:0)+(speed===0?5:speed===1?3:speed<=3?2:speed<=5?1:-Math.ceil((speed-5)/5));}
export function crashLandingGeometry(craft,target,{hangarIntact=true,hangarFacing=null}={}){return craft.status==='deployed'&&craft.q===target.q&&craft.r===target.r&&Math.abs(craft.speed)>=1&&hangarIntact&&(hangarFacing===null||craft.facing===mod6(target.facing+hangarFacing+3));}
export function crashLandingResult(craft,target,roll,damageRoll=null,{frontFirstWithInitiative=false,headOn=false}={}){
 const modifier=crashLandingModifier(target),total=die(roll,20)+modifier,success=total>=13;
 if(!success)return {roll,modifier,total,success,hangarDamage:0};
 if(damageRoll===null)return {roll,modifier,total,success,needsDamageRoll:true};
 const adjusted=die(damageRoll,20)+1+Number(frontFirstWithInitiative)+Number(headOn),fraction=adjusted<=6?.25:adjusted<=12?.5:adjusted<=16?.75:1;
 const factor=Math.max(0,craft.boxes+craft.armour-craft.damage);
 return {roll,modifier,total,success,damageRoll,adjusted,fraction,hangarDamage:Math.round(factor*fraction),shuttleDestroyed:true};
}

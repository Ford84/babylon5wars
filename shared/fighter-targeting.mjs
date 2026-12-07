import {jammerBlocksLink} from './advanced-defences.mjs';
import {fighterOperationalStats} from './fighter-support.mjs';
import {podFireBlock} from './breaching-pod-rules.mjs';
import {shuttleDefence} from './flyer-shuttle.mjs';
import {stealthDefenceModifier} from './stealth-coating.mjs';
import {fighterFlightData,fighterEWModifiers} from './centauri-combat-data.mjs';
import {bearingDegrees,facingDirections,lineOfSight} from './weapon-targeting.mjs';
import {fighterWeaponOptions,fighterWeaponFireControl} from './fighter-weapons.mjs';
import {hexDistance} from './phases.mjs';
// Rules Compendium printed p.33: narrow forward hex wedge, including boundary hexes.
export function standardFighterArc(attacker,target,bearing){
 if(bearing.requiresChoice||!Number.isInteger(attacker.facing)||attacker.facing<0||attacker.facing>5)return false;
 const relative=((bearing.angle-(-60+attacker.facing*60)+540)%360)-180;
 return Math.abs(relative)<=30+1e-8;
}
export function fighterWeaponArc(attacker,target,bearing,weapon){
 return standardFighterArc(weapon?.firingArc==='reverse-fighter-arc'?{...attacker,facing:(attacker.facing+3)%6}:attacker,target,bearing);
}
// Compendium: Jinking and Flight Level Combat. Jammer and target jinking do not stack.
export function fighterAttackModifiers({attacker,target,weapon,range,defence,targetSizeIndex,targetJammer=target.kind==='fighter-flight'&&jammerBlocksLink(attacker,target,attacker.movement?.turn??1),lockedOn=!targetJammer}){
 const ew=fighterEWModifiers({attacker,target,range});
 const baseRangePenalty=weapon.rangePenaltyPerHex*range;
 const jammerPenalty=targetJammer?baseRangePenalty:0;
 const defensivePenalty=Math.min(ew.targetJinking,jammerPenalty)||0;
 const rangePenalty=baseRangePenalty+(jammerPenalty<ew.targetJinking?jammerPenalty:0);
 const adjustedEW={...ew,targetJinking:jammerPenalty<ew.targetJinking?0:ew.targetJinking,total:ew.total-ew.targetJinking+(jammerPenalty<ew.targetJinking?0:ew.targetJinking)};
 const stealth=target.kind==='fighter-flight'?fighterOperationalStats(target).specialRules?.stealth===true:target.specialRules?.stealth===true;
 const stealthModifier=stealthDefenceModifier({stealth,lockedOn});
 const fireControl=fighterWeaponFireControl(weapon,targetSizeIndex);
 return {baseDefence:defence,lockedOn,stealthModifier,ew:adjustedEW,fireControl,rangePenalty,baseRangePenalty,jammerPenalty,defensivePenalty,chanceToHit:defence===null?null:defence+stealthModifier+fireControl+rangePenalty+adjustedEW.total};
}
export function fighterTargeting(attacker,target,{arcAllows=null,defenderDirection=null,blockingHexes=[],sameHexPrevious=attacker.sameHexPrevious?.[target.id]??null,weaponId='primary',turn=attacker.movement?.turn??1,targetJammer=jammerBlocksLink(attacker,target,turn)}={}){
 const data=fighterFlightData(attacker.flightType),range=hexDistance(attacker,target);
 const bearing=bearingDegrees(attacker,target,{sameHexPrevious});
 const incoming=facingDirections(attacker,target,{sameHexPrevious});
 const direction=incoming.requiresChoice?(incoming.choices?.includes(defenderDirection)?defenderDirection:null):incoming.direction;
 const los=lineOfSight({shooter:attacker,target,blockingHexes});
 const weapon=fighterWeaponOptions(data).find(w=>w.id===weaponId);
 if(!weapon)throw new RangeError('Unknown fighter weapon');
 const arc=arcAllows??((a,b,g)=>fighterWeaponArc(a,b,g,weapon));
 const allowed=!podFireBlock(attacker,target,{collateralSupported:true})&&attacker.owner_id!==target.owner_id&&attacker.status==='deployed'&&target.status==='deployed'&&!bearing.requiresChoice&&typeof arc==='function'&&arc(attacker,target,bearing)===true&&los.clear;
 const defence=direction?(target.kind==='shuttle'?(shuttleDefence(target)??{forward:8,aft:8,port:10,starboard:10}):fighterOperationalStats(target).defence)[direction]:null;
 return {allowed,range,direction,incoming,bearing,los,targetJammer,...fighterAttackModifiers({attacker,target,weapon,range,defence,targetSizeIndex:2,targetJammer}),ready:allowed&&direction!==null};
}

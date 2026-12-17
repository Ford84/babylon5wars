// B5W Rules Compendium PDF p233; shared First One sensor rules.
// FO3: source-backed sensor policies; optional enhancements remain inactive.
import {hasFirstOneCapability,isFirstOneTechnology} from './first-one-technology.mjs';

export function advancedSensorPolicy({advanced=false,defenceFirstOne=false}){
 const bypass=advanced&&!defenceFirstOne;return {bypassMasking:bypass,bypassDefensiveElint:bypass,immuneElintDisruption:bypass,bypassShieldHitModifier:bypass,bypassPassiveDefenceModifier:bypass,ignoreDefensiveEW:false,ignoreShieldAbsorption:false,ignoreDefensiveFire:false};
}

// Confederation's reviewed sensor technology grants this capability alone.
export function hasAdvancedSensors(profile){
 return hasFirstOneCapability(profile,'advancedSensors')||profile?.confederationSensors?.verified===true&&profile.confederationSensors.advancedSensors===true;
}
export function hasAdvancedElint(profile){
 return profile?.confederationSensors?.verified===true&&profile.confederationSensors.advancedElint===true;
}

export function sensorBypassesTechnology(shooterProfile,defenceProfile){
 return hasAdvancedSensors(shooterProfile)&&!isFirstOneTechnology(defenceProfile);
}

 // Compendium Advanced Sensors; Kitchen Sink §§5.12, 10.18.3.
 // Same-race jammer penetration is a separate printed rule, not advanced
 // sensors. Preserve explicit legacy penetration and pre-capability ancient
 // technology descriptors, never infer it from a faction name.
const raceKey=x=>({'Centauri Republic':'Centauri','Minbari Federation':'Minbari','Narn':'Narn Regime','Vorlon':'Vorlon Empire','Shadow':'Shadows'}[x]??x);
export function sensorPenetratesJammer(attacker,defender,{attackerRace=attacker?.race??attacker?.faction,defenderRace=defender?.race??defender?.faction}={}){
 if(attackerRace&&defenderRace&&raceKey(attackerRace)===raceKey(defenderRace))return true;
 if(sensorBypassesTechnology(attacker,defender))return true;
 if(isFirstOneTechnology(defender))return false;
 return attacker?.specialRules?.jammerPenetration===true||(!attacker?.firstOne?.capabilities&&isFirstOneTechnology(attacker));
}
// Optional Kitchen Sink §10.18.3 enhancements. Pure policy seam for FO7;
// no runtime/scenario activation in FO3. Defensive EW belongs to the target,
// not ELINT loans. Both optional effects must be explicitly enabled.
export function enhancedSensorDefensiveEW({attackerProfile,targetProfile,attackerKind='ship',defensiveEW=0,enhancedShipDefence=false,enhancedFighterDefence=false}={}){
 if(!Number.isSafeInteger(defensiveEW)||defensiveEW<0)throw new RangeError('Invalid defensive EW');
 const advanced=hasFirstOneCapability(targetProfile,'advancedSensors');
 if(attackerKind==='fighter-flight'||attackerKind==='fighter')return enhancedFighterDefence&&advanced&&!isFirstOneTechnology(attackerProfile)?defensiveEW:0;
 return enhancedShipDefence&&advanced&&attackerKind==='ship'&&!hasFirstOneCapability(attackerProfile,'advancedSensors')?Math.floor(defensiveEW*1.5):defensiveEW;
}

// B5W Rules Compendium PDF p233; shared First One sensor rules.
// FO1: preserve legacy behaviour, including technology-based defence exceptions.
import {hasFirstOneCapability,isFirstOneTechnology} from './first-one-technology.mjs';

export function advancedSensorPolicy({advanced=false,defenceFirstOne=false}){
 const bypass=advanced&&!defenceFirstOne;return {bypassMasking:bypass,bypassDefensiveElint:bypass,immuneElintDisruption:bypass,bypassShieldHitModifier:bypass,bypassPassiveDefenceModifier:bypass,ignoreDefensiveEW:false,ignoreShieldAbsorption:false,ignoreDefensiveFire:false};
}

export function sensorBypassesTechnology(shooterProfile,defenceProfile){
 return hasFirstOneCapability(shooterProfile,'advancedSensors')&&!isFirstOneTechnology(defenceProfile);
}

// Adapter over the existing Centauri evidence and frozen valuation model.
import {defineRaceProfile,TECHNOLOGY_DOMAINS} from '../race-profile.mjs';
import {REFERENCE,FEATURES} from '../../valuation/valuation-model-v08.mjs';
import {estimateHull,estimateRefit,estimateHistorical} from '../../valuation/ship-valuation.mjs';
import {priceEnhancements,priceFighters} from '../../valuation/valuation-enhancements.mjs';
import {FIGHTER_CATALOG,fighterAllowedInHangar} from '../../../../shared/fighter-catalog.mjs';
const factions=['Centauri','Centauri Republic'];
const enhancementIds=['elite_crew','ultra_elite_crew','expert_navigator','expert_helmsman','expert_technician','expert_jump_officer','expert_security_officer','advanced_engine_module','jump_accelerator','improved_reactor','improved_sensors','improved_engines','improved_thruster','hardened_armour','advanced_defensive_targeting','gunsight'];
export const CENTAURI_PROFILE=defineRaceProfile({
 id:'centauri',name:'Centauri Republic',factions,
 capabilities:{references:'available',construction:'available',valuation:'available',engineering:'available',experimentalCombat:'available'},
 note:'Existing Centauri reference-derived designer; individual configuration and experimental approval checks still apply.',
 technology:Object.fromEntries(TECHNOLOGY_DOMAINS.map(k=>[k,'Existing Centauri reference SCS, shared rules and designer validation; unverified or unpriced changes require review.'])),
 referenceRows:REFERENCE,weaponIds:FEATURES.filter(k=>k.startsWith('weapon:')).map(k=>k.slice(7)),
 systemTemplateKinds:['structure','thruster','jump-engine','cargo'],enhancementIds,
 referenceEligible:h=>!h.customRefit&&(!h.uniqueVessel||h.id==='centauri-emperors-transport-v2-2e-sf'),
 fighterInventory:()=>FIGHTER_CATALOG.filter(f=>factions.includes(f.faction)),
 fighterCompatible:(h,f)=>factions.includes(f?.faction)&&fighterAllowedInHangar(h,f),
 valuation:{id:'centauri-v0.8',version:'0.8',estimateHull,estimateRefit,estimateHistorical,priceEnhancements,priceFighters},
 approval:{weaponIds:['twin-array','heavy-array','battle-laser','matter-cannon','guardian-array','light-particle-beam','particle-projector','assault-laser','tactical-laser','medium-plasma-cannon','sentinel-point-defence'],enhancementIds:['elite_crew','ultra_elite_crew','expert_navigator','expert_security_officer','improved_reactor','advanced_defensive_targeting','advanced_engine_module']}
});

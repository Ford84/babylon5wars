// A registered race, not a playable or priced designer technology profile.
import {defineRaceProfile,TECHNOLOGY_DOMAINS} from '../race-profile.mjs';
export const MINBARI_PROFILE=defineRaceProfile({
 id:'minbari',name:'Minbari Federation',factions:['Minbari','Minbari Federation'],
 capabilities:{references:'research-pending',construction:'research-pending',valuation:'research-pending',engineering:'research-pending',experimentalCombat:'research-pending'},
 note:'Minbari reference SCS extraction, valuation calibration and combat validation are separate future stages. Existing ordinary-game Minbari hulls are unaffected.',
 technology:Object.fromEntries(TECHNOLOGY_DOMAINS.map(k=>[k,'Research pending; no substitute Centauri data or rules.'])),
 referenceRows:[],weaponIds:[],systemTemplateKinds:[],enhancementIds:[],
 referenceEligible:()=>false,fighterInventory:()=>[],fighterCompatible:()=>false,
 valuation:null,approval:null
});

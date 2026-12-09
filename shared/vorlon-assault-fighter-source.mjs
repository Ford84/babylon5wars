import source from '../fighter-imports-pending/vorlon-assault-fighter-v2-2e-sf2/fighter.json' with {type:'json'};
// Internal rule-test profile, deliberately not in the public fighter catalogue.
// Source attributes remain untouched; runtime fields mirror Heavy Fighter conventions.
export const VORLON_ASSAULT_FIGHTER_STAGED=Object.freeze({...source,name:'Vorlon Assault Fighter',selectable:false,firstOneTechnology:true,advancedArmour:true,turnCostDivisor:3,weapon:{...source.weapon,weaponClass:'electromagnetic',fireControl:null,linked:false,rechargeTurns:1,damageMode:'standard',technologyOrigin:'first-one',firingArc:'standard-fighter-forward'}});

import source from './vorlon-assault-fighter-staged.json' with {type:'json'};
// Reviewed individual fighter: 8db35b6 guided/browser acceptance. Original source retained verbatim.
// Source attributes remain untouched; runtime fields mirror Heavy Fighter conventions.
export const VORLON_ASSAULT_FIGHTER_STAGED=Object.freeze({...source,name:'Vorlon Assault Fighter',selectable:true,modelDeferred:false,runtimeStatus:'source-reviewed',firstOneTechnology:true,environmentalResistance:true,hyperspaceResistance:true,advancedArmour:true,turnCostDivisor:3,weapon:{...source.weapon,weaponClass:'electromagnetic',fireControl:null,linked:false,rechargeTurns:1,damageMode:'standard',technologyOrigin:'first-one',firingArc:'standard-fighter-forward'}});

export const VORLON_ASSAULT_FIGHTER_SOURCE=VORLON_ASSAULT_FIGHTER_STAGED;

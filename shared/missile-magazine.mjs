// AoG 2E Compendium, Class-S rack. Pure natural-die critical planning.
// The caller must run this even if the rack's damage track was destroyed,
// and route each raking volley through the rack's supporting section.
import {CLASS_S_MISSILE_RACK} from './ballistic-profiles.mjs';
export function classSMagazineExplosion({state,naturalRoll,section}){
 if(!state||!Number.isSafeInteger(state.stored)||state.stored<0||state.stored>CLASS_S_MISSILE_RACK.capacity||!Number.isInteger(naturalRoll)||naturalRoll<1||naturalRoll>20||!['forward','aft','port','starboard','primary'].includes(section))throw new RangeError('Invalid magazine critical');
 if(naturalRoll!==20)return {state,explosion:null};
 const damage=state.stored*CLASS_S_MISSILE_RACK.fixedDamage/4;
 const volleys=Array.from({length:Math.ceil(damage/10)},(_,i)=>Math.min(10,damage-i*10));
 return {state:{...state,stored:0,online:false,chargedTurns:0},explosion:{destroyRack:true,destroyMissiles:true,section,damage,mode:'Raking',volleys,normalArmour:true,shield:false,adaptiveArmour:false}};
}

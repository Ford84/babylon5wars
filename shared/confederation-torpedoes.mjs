import {antimatterDamage} from './flash-damage.mjs';
// Confederation Rules Compendium §14. Source-specific generated torpedoes.
// Launcher and battle adapters own targeting, hit resolution and damage dice.
const nat=n=>Number.isSafeInteger(n)&&n>=0;
// Test-only launch profile, not registered for battle selection. The
// original SCS supplies the otherwise blank fire-control values.
export function constellationPhotonLaunchProfile(){return {id:'confederation-photon-torpedo',name:'Photon Torpedo Launcher',class:'Ballistic/Antimatter',capacity:4,chargePerPoweredTurn:2,confederationGenerated:true,maximumLaunchRange:45,maximumTravelRange:45,fireControl:[4,2,-3],rangePenaltyPerHex:0,intercept:null,saturationStep:4};}
export function newGeneratedTorpedoLauncher({capacity,reload,initialStock=capacity}){
 if(!nat(capacity)||capacity<1||!nat(reload)||!nat(initialStock)||initialStock>capacity)throw new RangeError('Invalid generated torpedo configuration');
 return {capacity,reload,stock:initialStock,turn:0,launched:0,powered:false,destroyed:false};
}
export function powerGeneratedTorpedoLauncher(state,{turn,powered,destroyed=false}){
 if(!state||!Number.isSafeInteger(turn)||turn<1||turn<=state.turn||typeof powered!=='boolean'||typeof destroyed!=='boolean'||state.destroyed&&!destroyed)throw new RangeError('Invalid torpedo power event');
 const online=powered&&!destroyed;
 return {...state,turn,powered:online,destroyed,launched:0,stock:online?Math.min(state.capacity,state.stock+state.reload):state.stock};
}
export function launchGeneratedTorpedoes(state,{turn,targets}){
 if(!state||state.turn!==turn||!state.powered||state.destroyed||!Array.isArray(targets)||!targets.length||targets.some(id=>typeof id!=='string'||!id)||targets.length>state.stock||state.launched+targets.length>state.capacity)throw new RangeError('Invalid generated torpedo launch');
 return {state:{...state,stock:state.stock-targets.length,launched:state.launched+targets.length},salvos:targets.map((targetId,index)=>({targetId,shot:index+1}))};
}
// W-048 specifies 2X+10, maximum X 10. This calculates the Flash damage
// only after the ballistic resolver supplies the real attack roll and margin.
export function confederationPhotonDamage(attack,effects={}){
 const formula={id:'confederation-photon-torpedo',modes:['Flash'],armingTurns:1,firingOptions:[{turns:1,shots:1,accuracyDamage:{multiplier:2,bonus:10,maximumX:10}}]};
 return antimatterDamage(formula,attack,effects);
}

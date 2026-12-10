import {applyVorchanStandardVolley} from './vorchan-damage.mjs';
import {hullProfile,hullSystems} from './vorchar.mjs';
import {isLightCombatVessel} from './reactor-survival.mjs';
import {isOrbitalSatellite} from './orbital-satellite.mjs';
import {eligibleFighterSlots,resolveFighterVolleys} from './centauri-combat-data.mjs';
import {applyShuttleVolleys,shuttleDamageState,applyShuttleDamageState} from './flyer-shuttle.mjs';

const sectionFor=(hull,incoming)=>{
 if(isLightCombatVessel(hull)||isOrbitalSatellite(hull)||hull.class==='medium')return 'primary';
 return incoming;
};
const structuralLocation=(hull,incoming)=>{
 const section=sectionFor(hull,incoming),systems=hullSystems(hull.id),id=systems.some(s=>s.id===section+'_structure')?section+'_structure':'primary_structure';
 return {section,token:id,candidates:[id],systemId:id};
};
function environmentalVolley({ship,damage,incoming,die,linkedLocation=null,armourBypass=false,forcedPrimary=false}){
 let locationRoll=die(20),primaryRoll=die(20),sideChoice=null,systemChoice=null;
 let result;
 for(let attempt=0;attempt<4;attempt++){
  result=applyVorchanStandardVolley({state:ship.private_state.trial.condition.damage,damage,incoming,locationRoll,primaryRoll,sideChoice,systemChoice,linkedLocation,weaponOrigin:'younger-race',armourBypass,...(forcedPrimary?{forcedChart:'primary'}:{})});
  if(!result.requiresChoice)break;
  if(result.choiceType==='hitChart')sideChoice=result.choices[die(result.choices.length)-1];
  else if(result.choiceType==='system')systemChoice=result.choices[die(result.choices.length)-1];
  else throw new RangeError('Terrain damage needs an unsupported damage choice');
 }
 if(!result||result.requiresChoice)throw new RangeError('Terrain damage choice did not resolve');
 ship.private_state.trial.condition.damage=result.state;
 return {locationRoll,primaryRoll,sideChoice,systemChoice,trace:result.trace,hit:result.hit};
}
export function applyTerrainShipDamage({ship,damage,incoming,die,linkedStructure=false,armourBypass=false,forcedPrimary=false}){
 if(!Number.isSafeInteger(damage)||damage<0||!['forward','aft','port','starboard'].includes(incoming)||typeof die!=='function')throw new RangeError('Invalid terrain damage');
 if(damage===0)return {damage:0,trace:[]};
 const hull=hullProfile(ship.private_state.trial.libraryId);
 const linkedLocation=linkedStructure?structuralLocation(hull,incoming):null;
 const result=environmentalVolley({ship,damage,incoming,die,linkedLocation,armourBypass,forcedPrimary});
 return {damage,trace:result.trace,hit:result.hit,locationRoll:result.locationRoll,primaryRoll:result.primaryRoll};
}
export function applyTerrainSmallCraftDamage({unit,damage,direction,die,turn,armourBypass=false}){
 if(!unit||!Number.isSafeInteger(damage)||damage<0||!['forward','aft','port','starboard'].includes(direction)||typeof die!=='function'||!Number.isSafeInteger(turn))throw new RangeError('Invalid terrain small-craft damage');
 if(damage===0)return {trace:[]};
 if(unit.kind==='fighter-flight'){
  const slots=eligibleFighterSlots(unit);if(!slots.length)return {trace:[]};
  const slot=slots[die(slots.length)-1],result=resolveFighterVolleys(unit,{slot,direction,volleys:[damage],turn,weaponOrigin:'younger-race',armourBypass});
  Object.assign(unit,result.flight);return {trace:result.results,slot};
 }
 const result=applyShuttleVolleys(unit,shuttleDamageState(unit),{damage,armourBypass});
 applyShuttleDamageState(unit,result.state,turn);return {trace:result.trace};
}

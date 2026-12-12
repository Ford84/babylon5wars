import {isShadowFighter,initialFighterDiffusers,absorbFighterVolley,automaticFighterTendril,fighterDiffuserOptions} from './shadow-fighter-bombs.mjs';
import {fighterPetalArmour} from './vorlon-fighter-petals.mjs';
import {isVorlonAssaultFighter,individualAssaultAttack} from './vorlon-assault-fighter.mjs';
import {fighterAdaptiveState,fighterAdaptiveHit} from './fighter-advanced-defences.mjs';
import {fighterMissileLoss} from './fighter-ammunition.mjs';
import {fighterOperationalStats} from './fighter-support.mjs';
import {SENTRI_FLIGHT_DATA,RAZIK_FLIGHT_DATA,fighterFlightData} from './fighter-catalog.mjs';
import {advancedTrackArmour,hasHardenedAdvancedArmour} from './advanced-armour.mjs';
import {hasFirstOneCapability} from './first-one-technology.mjs';
export {SENTRI_FLIGHT_DATA,RAZIK_FLIGHT_DATA,fighterFlightData};
// Direct transcription from official Centauri Versions 2 and 3: 2E/SF PDFs.
// Inclusive d20 ranges; PRIMARY is a second roll on the primary chart.
export const CENTAURI_HIT_CHARTS={
 'centauri-primus-v3-2e-sf':{
  forward:[[1,3,'retro_thrust'],[4,7,'twin_array'],[8,18,'forward_structure'],[19,20,'primary']],
  side:[[1,3,'side_thrust'],[4,7,'battle_laser'],[8,11,'twin_array'],[12,18,'side_structure'],[19,20,'primary']],
  aft:[[1,7,'main_thrust'],[8,12,'jump_drive'],[13,18,'aft_structure'],[19,20,'primary']],
  primary:[[1,9,'primary_structure'],[10,12,'sensors'],[13,15,'engine'],[16,17,'hangar'],[18,19,'reactor'],[20,20,'command']]
 },
 'centauri-vorchan-v3-2e-sf':{
  forward:[[1,3,'retro_thrust'],[4,5,'plasma_accelerator'],[6,9,'twin_array'],[10,18,'forward_structure'],[19,20,'primary']],
  aft:[[1,5,'main_thrust'],[6,9,'jump_drive'],[10,18,'aft_structure'],[19,20,'primary']],
  primary:[[1,7,'primary_structure'],[8,10,'side_thrust'],[11,12,'sensors'],[13,15,'engine'],[16,17,'hangar'],[18,19,'reactor'],[20,20,'command']]
 }
};
export function validateHitChart(chart){
 if(!Array.isArray(chart))return false;
 let expected=1;
 for(const row of chart){if(!Array.isArray(row)||row.length!==3||row[0]!==expected||!Number.isInteger(row[1])||row[1]<row[0]||row[1]>20||typeof row[2]!=='string'||!row[2])return false;expected=row[1]+1;}
 return expected===21;
}
export function hitLocation(chart,roll){if(!validateHitChart(chart))throw new RangeError('Invalid hit chart');if(!Number.isInteger(roll)||roll<1||roll>20)throw new RangeError('d20');return chart.find(([lo,hi])=>roll>=lo&&roll<=hi)[2];}
// Fighter Flight Level Combat: Damage Tracks & Armour / Damage Allocation to Flights.
export function newFighterFlight(flightType,count=6){
 const data=fighterFlightData(flightType);
 if(!Number.isInteger(count)||count<1||count>data.fighterCount)throw new RangeError('flight size 1–6');
 return {schemaVersion:1,flightType:data.id,speed:0,initiative:null,thrustUsed:0,jinking:0,fighters:Array.from({length:count},(_,i)=>({slot:i+1,damage:0,droppedOut:false,destroyed:false,...(isShadowFighter(data)?{shadowDiffuser:initialFighterDiffusers()}: {})}))};
}
export function newSentriFlight(count=6){return newFighterFlight(SENTRI_FLIGHT_DATA.id,count);}
export function newRazikFlight(count=6){return newFighterFlight(RAZIK_FLIGHT_DATA.id,count);}
function active(fighter,data){return !fighter.destroyed&&!fighter.droppedOut&&fighter.damage<data.structureBoxes;}
export function eligibleFighterSlots(flight){
 const data=fighterFlightData(flight.flightType);
 return flight.fighters.filter(f=>active(f,data)).map(f=>f.slot);
}
export function fighterFlightStatus(flight){
 const data=fighterFlightData(flight.flightType);
 const destroyed=flight.fighters.filter(f=>f.destroyed||f.damage>=data.structureBoxes).length;
 const droppedOut=flight.fighters.filter(f=>f.droppedOut&&!f.destroyed&&f.damage<data.structureBoxes).length;
 const activeSlots=eligibleFighterSlots(flight);
 return {activeSlots,activeCount:activeSlots.length,destroyedCount:destroyed,droppedOutCount:droppedOut,eliminated:destroyed===flight.fighters.length,inactive:activeSlots.length===0};
}
function checkDamage(damage){if(!Number.isSafeInteger(damage)||damage<0)throw new RangeError('damage');}
function selectedFighter(flight,slot){
 const data=fighterFlightData(flight.flightType);
 const fighter=flight.fighters.find(f=>f.slot===slot);
 if(!fighter||!active(fighter,data))throw new RangeError('ineligible fighter');
 return {data,fighter};
}
// Internal damage already reduced by armour. Preserve the existing Sentri API.
export function damageFighter(flight,slot,damage){
 checkDamage(damage);
 const {data,fighter}=selectedFighter(flight,slot);
 const total=fighter.damage+Math.min(damage,data.structureBoxes-fighter.damage);
 return {...flight,fighters:flight.fighters.map(f=>f.slot===slot?{...f,damage:total,destroyed:total===data.structureBoxes}:f)};
}
export function damageSentriFighter(flight,slot,damage){
 if(flight.flightType!==SENTRI_FLIGHT_DATA.id)throw new RangeError('not a Sentri flight');
 return damageFighter(flight,slot,damage);
}
// One selection per standard volley, or per explicitly linked group. Direction is
// supplied by the combat geometry layer; each linked shot penetrates armour separately.
export function resolveFighterVolleys(flight,{slot,direction,volleys,linked=false,plasma=false,matter=false,armourErosion=false,shock=false,turn=null,weaponCategory=null,firstOneWeapon=false,weaponOrigin=null,armourBypass=false,ignorePermanentArmour=false,shieldStrength=0,attackId=null,flash=false,shadowTendrilChoices=null,requireShadowTendrilChoice=false},dataOverride=null){
 if(typeof plasma!=='boolean'||typeof matter!=='boolean'||(plasma&&matter)||typeof armourErosion!=='boolean'||(armourErosion&&!plasma))throw new RangeError('Invalid fighter damage type');
 if(typeof shock!=='boolean'||shock&&(!Number.isSafeInteger(turn)||turn<1))throw new RangeError('Invalid Shock Cannon fighter damage turn');
 if(weaponCategory!==null&&typeof weaponCategory!=='string'||typeof firstOneWeapon!=='boolean'||weaponOrigin!==null&&!['first-one','younger-race','hybrid'].includes(weaponOrigin))throw new RangeError('Invalid advanced-technology fighter damage context');
 if(weaponOrigin!==null)firstOneWeapon=weaponOrigin==='first-one';
 const {data:registeredData}=selectedFighter(flight,slot);
 // Optional profile is an internal rules-engine seam for server-owned alternate
 // contexts and focused rule tests. It cannot be supplied through the damage options.
 const data=dataOverride??registeredData;
 if(data.id!==registeredData.id||data.structureBoxes!==registeredData.structureBoxes||data.armour!==registeredData.armour)throw new RangeError('fighter profile mismatch');
 const advanced=hasFirstOneCapability(data,'advancedArmour');
 if(!Object.hasOwn(data.armour,direction))throw new RangeError('invalid incoming direction');
 if(!Array.isArray(volleys)||volleys.length===0||(!linked&&volleys.length!==1))throw new RangeError('one volley or a linked group required');
 for(const damage of volleys)checkDamage(damage);checkDamage(shieldStrength);
 if(shadowTendrilChoices!==null&&(!isShadowFighter(data)||!Array.isArray(shadowTendrilChoices)||shadowTendrilChoices.length!==volleys.length))throw new RangeError('Invalid Shadow fighter tendril choices');
 let next=flight;
 const results=[];
 for(const [volleyIndex,rawDamage] of volleys.entries()){
  const fighter=next.fighters.find(f=>f.slot===slot);
  if(fighter.destroyed){results.push({slot,rawDamage,armourApplied:0,structureDamage:0,overkill:0,wasted:true,destroyed:true});continue;}
  const previousLoss=fighter.armourLoss?.[direction]??0;
  const currentArmour=Math.max(0,fighterPetalArmour(next,data,direction)-previousLoss);
  const category=shock?'electromagnetic':weaponCategory??(matter?'matter':plasma?'plasma':null);
  const shieldAbsorbed=Math.min(rawDamage,shieldStrength),incoming=rawDamage-shieldAbsorbed;
  const adaptation=armourBypass?{state:null,protection:0}:fighterAdaptiveHit(data,fighter,{category,attackId:attackId?(linked?JSON.stringify([attackId,volleyIndex]):attackId):null,turn,damageBeforeArmour:incoming});
  const armourResult=advancedTrackArmour({advanced,firstOneWeapon,category,permanent:currentArmour,ordinaryPermanent:matter||shock||ignorePermanentArmour?0:plasma?Math.floor(currentArmour/2):currentArmour,adaptive:adaptation.protection,alreadyPaid:false,erodesArmour:armourErosion,ignoresArmour:matter||shock,hardened:hasHardenedAdvancedArmour(data),flash});
  const armour=armourBypass?0:armourResult.armour+armourResult.adaptive;
  const armourLost=armourErosion&&armourResult.allowErosion?Math.min(currentArmour,Math.floor(incoming/5)):0;
  const shockImmune=shock&&advanced&&!firstOneWeapon;
  const forcedDropoutSuppressed=shockImmune||data.specialRules?.immuneAutomaticDropout===true;
  const armourApplied=Math.min(incoming,armour);
  const postArmour=incoming-armourApplied;
  let penetrating=postArmour,shadowAbsorption=null;
  if(isShadowFighter(data)&&postArmour>0){
   const options=fighterDiffuserOptions(fighter,postArmour);
   if(requireShadowTendrilChoice&&shadowTendrilChoices?.[volleyIndex]===undefined&&options.length)return {requiresChoice:true,choiceType:'fighterTendril',slot,volleyIndex,netDamage:postArmour,options,choices:['damage',...options.map(o=>'tendril:'+o.tendril)]};
   const chosen=shadowTendrilChoices?.[volleyIndex]===undefined?automaticFighterTendril(fighter,postArmour):shadowTendrilChoices[volleyIndex];
   shadowAbsorption=absorbFighterVolley(fighter,postArmour,chosen);penetrating=shadowAbsorption.remaining;
   next={...next,fighters:next.fighters.map(f=>f.slot===slot?shadowAbsorption.fighter:f)};
  }
  const structureDamage=Math.min(penetrating,data.structureBoxes-fighter.damage);
  next=damageFighter(next,slot,structureDamage);
  if(adaptation.state)next={...next,fighters:next.fighters.map(f=>f.slot===slot?{...f,adaptiveArmour:adaptation.state}:f)};
  const missileLoss=fighterMissileLoss(next.fighters.find(f=>f.slot===slot),data.ammunitionWeapon,structureDamage);
  if(missileLoss.lost)next={...next,fighters:next.fighters.map(f=>f.slot===slot?missileLoss.fighter:f)};
  if(shock&&!forcedDropoutSuppressed&&incoming>0)next={...next,fighters:next.fighters.map(f=>f.slot===slot&&!f.destroyed?{...f,shockDropoutTurn:turn}:f)};
  if(armourLost)next={...next,fighters:next.fighters.map(f=>f.slot===slot?{...f,armourLoss:{...f.armourLoss,[direction]:previousLoss+armourLost}}:f)};
  results.push({slot,rawDamage,...(shieldAbsorbed?{shieldAbsorbed}:{}),...(adaptation.protection?{adaptiveArmour:adaptation.protection}:{}),armourApplied,...(shadowAbsorption?{diffuserAbsorbed:shadowAbsorption.absorbed,shadowTendrils:[...shadowAbsorption.fighter.shadowDiffuser.tendrils]}:{}),currentArmour,effectiveArmour:armour,armourMode:shockImmune?'advanced-half':matter||shock?'ignore':plasma?'half':'normal',...(shock?{shock:true,forcedDropout:!forcedDropoutSuppressed&&incoming>0&&!next.fighters.find(f=>f.slot===slot).destroyed,...(forcedDropoutSuppressed?{secondaryEffectSuppressed:true}:{})}:{}),...(armourErosion?{armourLost,remainingArmour:currentArmour-armourLost}:{}),structureDamage,...(missileLoss.lost?{missilesLost:missileLoss.lost}:{}),overkill:penetrating-structureDamage,wasted:false,destroyed:next.fighters.find(f=>f.slot===slot).destroyed});
 }
 return {flight:next,results,status:fighterFlightStatus(next)};
}

// Rules Compendium: Fighter Flight Level Combat Resolution.
// chanceToHit is the final modified target number, not clamped to the d20 range.
export function resolveFlightAttack(flight,chanceToHit,roll,weapon=fighterFlightData(flight.flightType).weapon){
 if(!Number.isSafeInteger(chanceToHit))throw new RangeError('chance to hit');
 if(!Number.isInteger(roll)||roll<1||roll>20)throw new RangeError('d20');
 const data=fighterFlightData(flight.flightType);
 if(isVorlonAssaultFighter(data))return individualAssaultAttack(data,flight,chanceToHit,roll,weapon);
 if(weapon.snapFire){const hits=roll<=chanceToHit?1:0;return {chanceToHit,roll,activeCount:1,fraction:hits?'all':'0',hits,misses:1-hits,weapon:weapon.name,gunHits:hits,linked:false,individual:true};}
 const activeCount=eligibleFighterSlots(flight).filter(slot=>!weapon.readySlots||weapon.readySlots.includes(slot)).length;
 const margin=chanceToHit-roll;
 const sixths=margin>=7?6:margin>=5?5:margin>=3?4:margin>=0?3:margin>=-2?2:margin>=-4?1:0;
 const hits=Math.floor((activeCount*sixths+3)/6);
 return {chanceToHit,roll,margin,activeCount,fraction:data.flightLevelCombat[sixths].fraction,hits,misses:activeCount-hits,weapon:weapon.name,gunHits:hits*weapon.guns,linked:!!weapon.linked};
}

 // Compendium: Jinking, Fighter and Shuttle EW, Applying EW Modifiers.
 export function fighterEWModifiers({attacker,target,range,ballistic=false,shipOffensiveEW=0,shipDefensiveEW=0,loanedOffensiveEW=0,loanedDefensiveEW=0,closeCombatEW=0}){
  if(!Number.isInteger(range)||range<0)throw new RangeError('invalid range');
  const af=attacker.kind==='fighter-flight',tf=target.kind==='fighter-flight';
  if(!af&&!tf)throw new RangeError('fighter engagement required');
  const jink=u=>{const j=u.jinking??0;if(!Number.isInteger(j)||j<0||j>fighterFlightData(u.flightType).jinkingLimit)throw new RangeError('invalid jinking');return j;};
  for(const n of [shipOffensiveEW,shipDefensiveEW,loanedOffensiveEW,loanedDefensiveEW,closeCombatEW])if(!Number.isInteger(n)||n<0)throw new RangeError('invalid EW');
  const attackerJinking=af?jink(attacker):0,targetJinking=tf?jink(target):0;
  const modifiers={offensive:af?fighterOperationalStats(attacker).offensiveBonus:shipOffensiveEW,
   combatPivot:af&&attacker.combatPivoted?-1:0,ownJinking:-attackerJinking,targetJinking:tf&&!(af&&range===0&&attackerJinking===0)?-targetJinking:0,
   defensive:tf||af&&!ballistic?0:-shipDefensiveEW,
   elintOffensive:loanedOffensiveEW,elintDefensive:af&&!ballistic&&!tf?0:-loanedDefensiveEW,
   closeCombat:!af&&tf&&range<=10?closeCombatEW:0};
  return {...modifiers,total:Object.values(modifiers).reduce((a,b)=>a+b,0)};
 }

import {hasConfederationRules} from './confederation-rules.mjs';
import {regenerativeGeometryChoices} from './regenerative-combat.mjs';
import {surpriseAdvantage} from './campaign-readiness.mjs';
import {enhancedSensorDefensiveEW} from './advanced-sensors.mjs';
import {phaseDefenceModifier} from './shadow-phasing.mjs';
import {individualFighterEW} from './elint.mjs';
import {recordCSSAdaptiveExposures} from './chameleon-defences.mjs';
import {fighterAttackCalculation} from './roll-presentation.mjs';
import {cssOf,chameleonCombatTarget,compareCSSFighterAttack,cssApparentShieldChoice} from './chameleon-combat.mjs';
import {chameleonDisguised,commitApparentDamage} from './chameleon-sensors.mjs';
import {havocLockOn} from './marine-mission-effects.mjs';
import {crewDefence} from './crew-rules.mjs';
import {scopedDice} from './dice.mjs';
import {defenceState,jammerAgainst,shieldForAttack,defensiveDamage,interceptorWebForAttack,sensorBypasses} from './advanced-defences.mjs';
import {jammerState} from './jammers.mjs';
import {fighterFlightData,fighterFlightStatus,fighterEWModifiers,resolveFlightAttack} from './centauri-combat-data.mjs';
import {weaponTechnologyOrigin} from './first-one-technology.mjs';
import {selectFighterWeapon,recordFighterWeaponFire,rollFighterWeaponDamage,fighterWeaponFireControl} from './fighter-weapons.mjs';
import {hullProfile} from './vorchar.mjs';
import {targetFireControlIndex,bearingDegrees,facingDirections,lineOfSight} from './weapon-targeting.mjs';
import {fighterWeaponArc,fighterAttackModifiers} from './fighter-targeting.mjs';
import {interceptModifiers} from './weapon-interception.mjs';
import {hexDistance} from './phases.mjs';
import {applyVorchanStandardVolley} from './vorchan-damage.mjs';
import {applyRegenerativeFromGeometry} from './regenerative-combat.mjs';

// Pure adapter; caller supplies the authoritative snapshot and defensive modifiers.
export function fighterShipPreview(flight,ship,{turn,weaponId='primary',defenderDirection=null,blockingHexes=[],sameHexPrevious=flight.sameHexPrevious?.[ship.id]??null,interceptionPenalty=0,targetJammer=false,selectedShieldId=null,ewContext=null}){
 const hull=hullProfile(ship.public_state?.libraryId||ship.private_state?.trial?.libraryId);
 if(!hull)throw new RangeError('Unverified ship profile');
 if(!Number.isInteger(interceptionPenalty)||interceptionPenalty<0)throw new RangeError('Invalid interception penalty');
 const weapon=selectFighterWeapon(fighterFlightData(flight.flightType),flight,turn,weaponId);
 const range=hexDistance(flight,ship),bearing=bearingDegrees(flight,ship,{sameHexPrevious}),incoming=facingDirections(flight,ship,{sameHexPrevious});
 const direction=incoming.requiresChoice?(incoming.choices?.includes(defenderDirection)?defenderDirection:null):incoming.direction;
 const allowed=(!weapon.snapFire||range===0)&&flight.owner_id!==ship.owner_id&&flight.status==='deployed'&&fighterFlightStatus(flight).activeCount>0&&!ship.withdrawn&&!ship.private_state?.trial?.condition?.damage?.shipDestroyed&&fighterWeaponArc(flight,ship,bearing,weapon)&&lineOfSight({shooter:flight,target:ship,blockingHexes}).clear;
 const jammer=jammerState(jammerAgainst(flight,ship,turn));
 const modifiers=fighterAttackModifiers({attacker:flight,target:ship,weapon,range,defence:direction?crewDefence(hull,ship)[direction]+phaseDefenceModifier(ship,turn,weapon.snapFire===true):null,targetSizeIndex:targetFireControlIndex(hull.class),targetJammer:targetJammer||jammer==='full',lockedOn:!targetJammer&&jammer==='none',turn,ewContext});
 const dew=enhancedSensorDefensiveEW({attackerProfile:fighterFlightData(flight.flightType),targetProfile:hull,attackerKind:'fighter-flight',defensiveEW:ship.private_state?.trial?.ewAllocation?.turn===turn?ship.private_state.trial.ewAllocation.defensive??0:0,enhancedFighterDefence:ewContext?.firstOneRules?.enhancedFighterDefence===true});
 if(dew){modifiers.ew={...modifiers.ew,defensive:-dew,total:modifiers.ew.total-dew};if(modifiers.chanceToHit!==null)modifiers.chanceToHit-=dew;}
 // Fighters have an offensive bonus, not allocated OEW. Partial burnout does
 // not grant the ship-OEW exception to fighters.
 if(!weapon.snapFire&&jammer==='partial'&&!targetJammer){modifiers.rangePenalty+=modifiers.baseRangePenalty;modifiers.jammerPenalty=modifiers.baseRangePenalty;if(modifiers.chanceToHit!==null)modifiers.chanceToHit+=modifiers.baseRangePenalty;}
 const shield=weapon.snapFire&&!(range===0&&hasConfederationRules(hull))?null:shieldForAttack({attacker:flight,target:ship,turn,range,selectedId:selectedShieldId,weapon});
 const advanced=defenceState(ship,turn);
 const category=weapon.weaponClass??weapon.class??({'Light Particle Gun':'particle','Ultralight Particle Beam':'particle'})[weapon.name];
 const weaponCategory=category?.toLowerCase(),weaponOrigin=weaponTechnologyOrigin(weapon,fighterFlightData(flight.flightType)),firstOneWeapon=weaponOrigin==='first-one';
 const defensive=advanced?{shield,adaptiveArmour:{allocated:advanced.adaptiveArmour},weaponCategory}:null;
 const havocBonus=weapon.snapFire?0:havocLockOn(ship,turn,!targetJammer&&jammer==='none'),shieldModifier=sensorBypasses(flight,ship)?0:-(shield?.strength??0),interceptorWeb=interceptorWebForAttack({attacker:flight,target:ship,turn,sameHexPrevious,weapon});
 return {allowed,ready:allowed&&!!direction,turn,weapon,hitGeometry:{attacker:{id:flight.id,q:flight.q,r:flight.r,facing:flight.facing,sameHexPrevious:flight.sameHexPrevious},target:{id:ship.id,q:ship.q,r:ship.r,facing:ship.facing,public_state:{rolled:ship.private_state?.trial?.movement?.state?.rolled??ship.public_state?.rolled??false}}},range,incoming,direction,weaponCategory,weaponOrigin,firstOneWeapon,...modifiers,havocBonus,shieldModifier,...(interceptorWeb?{interceptorWeb}:{}),...(defensive?{advancedDefence:defensive}:{}),interceptionPenalty,chanceToHit:direction?modifiers.chanceToHit+havocBonus-interceptionPenalty+shieldModifier+interceptorWeb:null};
}
export function fighterShipAttackDeclarations(flight,ship,options){
 const preview=fighterShipPreview(flight,ship,options);
 if(!preview.ready)throw new RangeError('Fighter ship attack not ready');
 return [{id:JSON.stringify(['fighter-flight',flight.id,options.turn,preview.weapon.id]),source:flight,target:ship,direction:preview.direction,interceptable:preview.weapon.interceptable===true,flightSize:preview.weapon.snapFire?1:(preview.weapon.readySlots?.length??fighterFlightStatus(flight).activeCount),...(preview.weapon.snapFire||individualFighterEW(flight)?{individual:true}:{})}];
}
export function fighterShipInterception({flight,ship,options,declarations,defences,ships,otherFighterAttacks=[]}){
 const attacks=fighterShipAttackDeclarations(flight,ship,options);
 return interceptModifiers({declarations,defences,ships,fighterAttacks:[...otherFighterAttacks,...attacks]});
}
// Compendium: Flight Level Combat Resolution; one roll per grouped weapon attack.
export function prepareFighterShipAttack(flight,ship,options,die){
 if(chameleonDisguised(cssOf(ship)))throw new RangeError('CSS fighter attack requires a private dual-group journal');
 const preview=fighterShipPreview(flight,ship,options);
 if(!preview.ready)throw new RangeError('Fighter ship attack not ready');
 const {weapon}=preview;
 if(weapon.damageMode&&weapon.damageMode!=='standard')throw new RangeError('Unsupported fighter damage mode');
 const [attack]=fighterShipAttackDeclarations(flight,ship,options);
 const intercept=options.intercepts?.[attack.id]??{total:0,contributions:[]};
 if(!Number.isInteger(intercept.total)||intercept.total>0||(!attack.interceptable&&intercept.total!==0))throw new RangeError('Invalid grouped interception modifier');
 if(options.interceptionPenalty)throw new RangeError('Use grouped interception, not a separate penalty');
 const targetNumber=preview.chanceToHit+intercept.total;
 const context={actorId:flight.owner_id,unitId:flight.id,targetId:ship.id};
 const presentation={kind:'fighter-attack',threshold:targetNumber,lines:fighterAttackCalculation(preview,intercept),intercept};
 const roll=scopedDice(die,{...context,label:weapon.snapFire?'Y-Missile Snap Fire':individualFighterEW(flight)?'Individual Fighter Attack':'Fighter Flight Attack',presentation})(20);
 const result=resolveFlightAttack(flight,targetNumber,roll,weapon);
 const shots=Array.from({length:result.hits},(_,i)=>{
  const locationRoll=scopedDice(die,{...context,label:'Fighter Hit Location'})(20),primaryRoll=die.interactive?null:scopedDice(die,{...context,label:'Fighter Primary Location'})(20);
  return {hitIndex:i+1,volleys:Array.from({length:weapon.guns},()=>({damage:rollFighterWeaponDamage(weapon,scopedDice(die,{...context,label:'Fighter Weapon Damage',formula:weapon.damage}),0,{surprise:surpriseAdvantage(flight,ship,options.turn)}),locationRoll,primaryRoll}))};
 });
 return {attackId:attack.id,preview,presentation,roll,targetNumber,intercept:structuredClone(intercept),result,shots,flight:recordFighterWeaponFire(fighterFlightData(flight.flightType),flight,options.turn,weapon.id),targetId:ship.id};
}
// Opt-in server/research adapter; the live fighter tier remains gated.
export function compareFighterShipCSS(flight,ship,options,roll,interception=0){
 if(!chameleonDisguised(cssOf(ship)))throw new RangeError('No active CSS disguise');
 const actualPreview=fighterShipPreview(flight,ship,options);
 const apparentTarget=chameleonCombatTarget(ship);
 const apparentPreview=fighterShipPreview(flight,apparentTarget,{...options,selectedShieldId:cssApparentShieldChoice(flight,apparentTarget,options.turn)});
 return {...compareCSSFighterAttack({flight,roll,actualPreview,apparentPreview,interception}),actualPreview,apparentPreview};
}
export function replayFighterShipCSS({ship,comparison,realDamage,publicGroups=[],privateGroups=[],publicChoices={},privateChoices={},turn=ship.private_state?.trial?.ewAllocation?.turn??1,attackId=null}){
 const css=cssOf(ship);
 if(!chameleonDisguised(css))throw new RangeError('No active CSS disguise');
 const replay=(state,preview,groups,choices,hits)=>{
  if(groups.length!==hits&&!state.shipDestroyed)return {complete:false,pending:{type:'group-dice',required:hits,recorded:groups.length}};
  let current=structuredClone(state);const results=[];
  for(let i=0;i<hits&&!current.shipDestroyed;i++){
   const r=applyFighterShipGroup(current,preview,groups[i],choices[i]??{});
   if(r.requiresChoice)return {complete:false,pending:{...r,hitIndex:i}};
   current=r.state;results.push(r);
  }
  return {complete:true,state:current,results};
 };
 const apparent=replay(css.apparentDamage,comparison.apparentPreview,publicGroups,publicChoices,comparison.apparent.hits);
 if(!apparent.complete)return {complete:false,publicPending:apparent.pending};
 const actual=replay(realDamage,comparison.actualPreview,privateGroups,privateChoices,comparison.actual.hits);
 if(!actual.complete)return {complete:false,privatePending:actual.pending};
 const preview=comparison.apparentPreview,stableId=attackId??(preview.hitGeometry?.attacker?.id?JSON.stringify(['fighter-flight',preview.hitGeometry.attacker.id,turn,preview.weapon.id]):null);
 const exposures=apparent.results.flatMap((r,i)=>(r.exposures??[]).map(e=>({...e,attackId:stableId?JSON.stringify([stableId,i,e.gun]):null})));
 if(css.apparentDefences?.advancedSystems?.adaptiveArmour&&exposures.length&&!stableId)throw new RangeError('Stable fighter attack ID required for apparent adaptive exposure');
 return {complete:true,css:recordCSSAdaptiveExposures(commitApparentDamage(css,apparent.state),exposures,turn),realDamage:actual.state,publicResult:{hits:comparison.apparent.hits,results:apparent.results},privateResult:{hits:comparison.actual.hits,results:actual.results}};
}
export function applyFighterShipVolley(state,preview,volley,choices={}){
 if(state.shipDestroyed)return {requiresChoice:false,state,trace:[],alreadyDestroyed:true};
 const geometry=preview.hitGeometry;
 const facingChoices=regenerativeGeometryChoices({hull:hullProfile(state.libraryId),attacker:geometry?.attacker,target:geometry?.target,attackerKind:'fighter-flight',weapon:preview.weapon,choice:choices.regenerativeFacing,incoming:preview.direction});
 if(facingChoices)return {requiresChoice:true,choiceType:'regenerative',choices:facingChoices};
 const g=preview.hitGeometry,regen=applyRegenerativeFromGeometry({state,hull:hullProfile(state.libraryId),damage:{damage:volley.damage},attacker:g?.attacker,target:g?.target,attackerKind:'fighter-flight',weapon:preview.weapon,faceChoice:choices.regenerativeFacing,incoming:preview.direction});
 state=regen.state;
  const d=preview.advancedDefence?defensiveDamage({...preview.advancedDefence,damage:regen.damage.damage}):regen.damage;
 return applyVorchanStandardVolley({...(preview.hitGeometry??{}),state,turn:choices.diffuserTurn??preview.turn,attackerId:choices.diffuserAttackerId??preview.hitGeometry?.attacker?.id,diffuserJournal:choices.diffuserJournal??[],damage:d.damage,adaptiveArmour:d.adaptiveArmour??0,weaponCategory:preview.weaponCategory??preview.advancedDefence?.weaponCategory,weaponOrigin:preview.weaponOrigin??null,ionicProfile:preview.weapon?.confederationIonicProfile,attackerProfile:{firstOneTechnology:preview.firstOneWeapon===true},plasma:(preview.weaponCategory??preview.advancedDefence?.weaponCategory)==='plasma',matter:(preview.weaponCategory??preview.advancedDefence?.weaponCategory)==='matter',incoming:preview.direction,locationRoll:volley.locationRoll,primaryRoll:volley.primaryRoll,shadowReroll:volley.shadowReroll??null,sideChoice:choices.sideChoice??null,systemChoice:choices.systemChoice??null});
}

 // Resolve one successful fighter's linked group. Replay from original state if a choice is pending.
export function applyFighterShipGroup(state,preview,group,choices={}){
 const g0=preview.hitGeometry;
 const facingChoices=regenerativeGeometryChoices({hull:hullProfile(state.libraryId),attacker:g0?.attacker,target:g0?.target,attackerKind:'fighter-flight',weapon:preview.weapon,choice:choices.regenerativeFacing,incoming:preview.direction});
 if(facingChoices)return {requiresChoice:true,choiceType:'regenerative',choices:facingChoices};
 if(!Array.isArray(group?.volleys)||group.volleys.length!==preview.weapon.guns)throw new RangeError('Invalid fighter volley group');
 if(group.volleys.length>1&&!preview.weapon.linked)throw new RangeError('Unlinked weapons require separate groups');
 const first=group.volleys[0];
 if(group.volleys.some(v=>v.locationRoll!==first.locationRoll||v.primaryRoll!==first.primaryRoll))throw new RangeError('Linked weapons must share hit location');
 let current=state,linkedLocation=null;
 const results=[],exposures=[];
 for(const [gun,volley] of group.volleys.entries()){
  if(current.shipDestroyed)break;
  const g=preview.hitGeometry,regen=applyRegenerativeFromGeometry({state:current,hull:hullProfile(current.libraryId),damage:{damage:volley.damage},attacker:g?.attacker,target:g?.target,attackerKind:'fighter-flight',weapon:preview.weapon,faceChoice:choices.regenerativeFacing,incoming:preview.direction});
  current=regen.state;
  const d=preview.advancedDefence?defensiveDamage({...preview.advancedDefence,damage:regen.damage.damage}):regen.damage;
  if(preview.advancedDefence&&d.damage>0)exposures.push({gun,weaponCategory:preview.advancedDefence.weaponCategory,damageBeforeArmour:d.damage});
  const result=applyVorchanStandardVolley({...(preview.hitGeometry??{}),state:current,turn:choices.diffuserTurn??preview.turn,attackerId:choices.diffuserAttackerId??preview.hitGeometry?.attacker?.id,diffuserJournal:choices.diffuserJournals?.[gun]??[],damage:d.damage,adaptiveArmour:d.adaptiveArmour??0,weaponCategory:preview.weaponCategory??preview.advancedDefence?.weaponCategory,weaponOrigin:preview.weaponOrigin??null,ionicProfile:preview.weapon?.confederationIonicProfile,attackerProfile:{firstOneTechnology:preview.firstOneWeapon===true},plasma:(preview.weaponCategory??preview.advancedDefence?.weaponCategory)==='plasma',matter:(preview.weaponCategory??preview.advancedDefence?.weaponCategory)==='matter',incoming:preview.direction,locationRoll:first.locationRoll,primaryRoll:first.primaryRoll,shadowReroll:first.shadowReroll??null,sideChoice:choices.sideChoice??null,systemChoice:linkedLocation?null:choices.systemChoice??null,linkedLocation});
  if(result.requiresChoice)return result.choiceType==='diffuser'?{...result,diffuserGun:gun}:result;
  linkedLocation??=result.hit;
  current=result.state;results.push(result);
 }
 return {requiresChoice:false,state:current,results,trace:results.flatMap(r=>r.trace),linkedLocation,...(exposures.length?{exposures}:{})};
}

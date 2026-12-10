import {primordialPilotProtection} from './shadow-primordial.mjs';
import {isSlicer,isFullSlicer,fullSlicerDamageFormula,isHeavyStandardPiercing} from './shadow-stage6-weapons.mjs';
import {isLightSlicer,slicerFormula} from './shadow-slicer.mjs';
import {phaseDamageFatal} from './shadow-phasing.mjs';
import {hasShadowDiffusers,initialShadowDiffusers,absorbShadowTrack,markDiffuserDestroyed,diffuserReplay,AwaitDiffuser} from './shadow-diffusers.mjs';
import {hasShadowLayout,shadowPrimaryToken,shadowPilotDestroyed} from './shadow-stage1.mjs';
import {petalArmour} from './vorlon-ship-petals.mjs';
import {modernDamageProfile,rollModernDamage} from './vorlon-modern-weapons.mjs';
import {advancedTrackArmour} from './vorlon-power.mjs';
import {hasFirstOneCapability,isFirstOneWeapon,weaponTechnologyOrigin} from './first-one-technology.mjs';
import {attachmentSectionsDestroyed} from './vorlon-power.mjs';
import {isStarbase,baseSections,baseBearingSections,systemDamageCapacity,baseDestroyedSections,reconcileBaseReactorDestruction} from './starbase-rules.mjs';
import {facingDirections} from './weapon-targeting.mjs';
import {isOrbitalSatellite} from './orbital-satellite.mjs';
import {lcvFacingHitCandidates} from './lcv-hit-geometry.mjs';
import {weaponForMode} from './weapon-mode-profile.mjs';
import {sourceHitLocationOverride} from './source-hit-location.mjs';
import {isLightCombatVessel} from './reactor-survival.mjs';
import {applyShockCannonHit} from './shock-cannon-rules.mjs';
import {shockReactorCapacityForHull} from './advanced-ship-state.mjs';
import {weaponDamageAfterRange} from './weapon-damage-range.mjs';
import {crewFor} from './crew-rules.mjs';
import {enhancementDamageDice} from './ship-enhancement-rules.mjs';
import {passengerHitCandidates,isPassengerTrack} from './civilian-systems.mjs';
import {reactorDestroysHull} from './reactor-survival.mjs';
import {selectedFiringOption,variableRate} from './weapon-rate-of-fire.mjs';
import {executableShipMode} from './weapon-modes.mjs';
import {weaponTypeForRecord,weaponType} from './weapon-types.mjs';
import {weaponBehaviour} from './weapon-catalog.mjs';
import {hullProfile,hullSystems} from './vorchar.mjs';
// B5W 2E Compendium, Damage Resolution: standard Vorchan volleys.
// Pure and immutable. All hit rolls, defender system choices and dice are supplied
// explicitly; missing choices or unverified SCS tracks stop resolution.
import {CENTAURI_HIT_CHARTS,hitLocation} from './centauri-combat-data.mjs';
import {VORCHAN_SCS_IDENTIFICATION as SCS} from './vorchan-scs-identification.mjs';
import {VORCHAN_LIBRARY_RECORD as LIB} from './vorchan-trial-library.mjs';
const hitCharts=id=>hullProfile(id)?.hitCharts??CENTAURI_HIT_CHARTS[LIB.id];
const systems=new Map(SCS.systems.map(s=>[s.id,s]));
const int=(n,min=0)=>Number.isInteger(n)&&n>=min;

// Both historical hand-authored and reviewed imported hulls use their own
// physical system IDs. Resolve section structure from the registered SCS,
// preserving the exact IDs in saved damage tracks.
function structureId(systems,section){
 const conventional=section+'_structure',hyphenated=section+'-structure';
 if(systems.get(conventional)?.kind==='structure')return conventional;
 if(systems.get(hyphenated)?.kind==='structure')return hyphenated;
 const found=[...systems.values()].filter(s=>s.kind==='structure'&&s.section===section);
 return found.length===1?found[0].id:null;
}
function structureDestroyed(state,systems,section){
 const id=structureId(systems,section);
 return !!id&&!!state.tracks[id]&&state.tracks[id].marked>=systems.get(id).boxes;
}

export function initialVorchanDamage(libraryId){
 const h=hullProfile(libraryId);return {shipId:null,...(libraryId&&libraryId!==LIB.id?{libraryId}:{}),...(hasShadowDiffusers(h)?{shadowDiffusers:initialShadowDiffusers(h)}:{}),tracks:Object.fromEntries(hullSystems(libraryId).filter(s=>s.verified&&int(s.boxes)&&int(s.armour)).map(s=>[s.id,{marked:0}])),criticalCandidates:[],destroyedSections:[],shipDestroyed:false};
}
export function damageSystemCandidates(token,section,libraryId){
 const systems=new Map(hullSystems(libraryId).map(s=>[s.id,s]));
 const override=hullProfile(libraryId)?.hitLocationOverrides?.[section]?.[token];
 if(override){if(!override.length||override.some(id=>!systems.has(id)))throw new RangeError('Invalid source hit-location override');return [...override];}
 if(token==='pilot'&&hasShadowLayout(hullProfile(libraryId)))return [...systems.values()].filter(s=>s.kind==='pilot').map(s=>s.id);
 if(token==='reload_rack')return [...systems.values()].filter(s=>s.kind==='reload-rack'&&s.section===section).map(s=>s.id);
 if(token==='cargo'||token==='cargo_side'||token==='cargo_aft')return [...systems.values()].filter(s=>s.kind==='cargo'&&s.section===section).map(s=>s.id);
 if(['passengers_forward','passengers_aft','passengers'].includes(token))return passengerHitCandidates([...systems.values()],token);
 const candidates={
  retro_thrust:hullSystems(libraryId).filter(s=>s.kind==='thruster'&&s.section==='forward').map(s=>s.id),plasma_accelerator:hullSystems(libraryId).filter(s=>s.weaponCardId==='plasma-accelerator').map(s=>s.id),ballistic_torpedo:hullSystems(libraryId).filter(s=>s.weaponCardId==='ballistic-torpedo').map(s=>s.id),
  laser_pulse_array:hullSystems(libraryId).filter(s=>s.weaponCardId==='laser-pulse-array').map(s=>s.id),heavy_laser_pulse_array:hullSystems(libraryId).filter(s=>s.weaponCardId==='heavy-laser-pulse-array').map(s=>s.id),hvy_laser_pulse_array:hullSystems(libraryId).filter(s=>s.weaponCardId==='heavy-laser-pulse-array').map(s=>s.id),
  quad_particle_array:hullSystems(libraryId).filter(s=>s.weaponCardId==='quad-particle-array').map(s=>s.id),quad_particle_beam:hullSystems(libraryId).filter(s=>s.weaponCardId==='quad-particle-array').map(s=>s.id),
  standard_particle_beam:hullSystems(libraryId).filter(s=>s.weaponCardId==='standard-particle-beam').map(s=>s.id),
  twin_array:hullSystems(libraryId).filter(s=>s.weaponCardId==='twin-array').map(s=>s.id),heavy_array:hullSystems(libraryId).filter(s=>s.weaponCardId==='heavy-array').map(s=>s.id),
  battle_laser:hullSystems(libraryId).filter(s=>s.weaponCardId==='battle-laser').map(s=>s.id),side_structure:[structureId(systems,section)],plasma_stream:hullSystems(libraryId).filter(s=>s.weaponCardId==='plasma-stream').map(s=>s.id),matter_cannon:hullSystems(libraryId).filter(s=>s.weaponCardId==='matter-cannon').map(s=>s.id),guardian_array:hullSystems(libraryId).filter(s=>s.weaponCardId==='guardian-array').map(s=>s.id),
  forward_structure:[structureId(systems,'forward')],aft_structure:[structureId(systems,'aft')],primary_structure:[structureId(systems,'primary')],
  side_thrust:hullSystems(libraryId).filter(s=>s.kind==='thruster'&&['port','starboard'].includes(s.section)).map(s=>s.id),sensors:['sensors'],engine:['engine'],
  hangar:hullProfile(libraryId)?.hangar?.bays?.length?hullSystems(libraryId).filter(s=>s.kind==='hangar'&&s.section===section).map(s=>s.id):['hangar'],reactor:['reactor'],command:['command'],self_repair:hullSystems(libraryId).filter(s=>s.kind==='self-repair').map(s=>s.id),
  main_thrust:hullSystems(libraryId).filter(s=>s.kind==='thruster'&&s.section==='aft').map(s=>s.id),
  jump_drive:['jump_aft_centre'],jump_aft_centre:['jump_aft_centre'], improved_neutron_laser:hullSystems(libraryId).filter(s=>s.weaponCardId==='improved-neutron-laser').map(s=>s.id),molecular_pulsar:hullSystems(libraryId).filter(s=>s.weaponCardId==='molecular-pulsar').map(s=>s.id),em_shield:hullSystems(libraryId).filter(s=>s.kind==='shield').map(s=>s.id),jammer:hullSystems(libraryId).filter(s=>s.kind==='jammer').map(s=>s.id),tractor:hullSystems(libraryId).filter(s=>s.kind==='tractor').map(s=>s.id),grappling_claw:hullSystems(libraryId).filter(s=>s.kind==='grappling-claw').map(s=>s.id)
 }[token]||[];
 return candidates.filter(id=>{const s=systems.get(id);return s&&(s.section===section||section==='primary'||['jump_drive','em_shield','primary_structure'].includes(token))&&!(section==='primary'&&s.kind==='weapon'&&hullProfile(libraryId)?.hitCharts.primary.some(row=>row[2]===token)&&s.section!=='primary')});
}
export function vorchanHitToken({incoming,locationRoll,primaryRoll=null,sideChoice=null,libraryId,forcedChart=null,baseBearing=null}){
 if(!['forward','aft','port','starboard'].includes(incoming)||!int(locationRoll,1)||locationRoll>20)throw new RangeError('Invalid hit direction or d20');
 const hull=hullProfile(libraryId),base=isStarbase(hull);
 if(hasShadowLayout(hull)){
  const hit=shadowPrimaryToken(hitCharts(libraryId).primary,locationRoll,primaryRoll);
  if(hit.requiresChoice)return hit;
  const candidates=hit.token==='pilot'?hullSystems(libraryId).filter(s=>s.kind==='pilot').map(s=>s.id):damageSystemCandidates(hit.token,'primary',libraryId);
  return {requiresChoice:false,section:'primary',token:hit.token,candidates};
 }
 const sourceOverride=sourceHitLocationOverride(hull,incoming,locationRoll);if(sourceOverride)return sourceOverride;
 let section=isLightCombatVessel(hull)||isOrbitalSatellite(hull)?'primary':forcedChart||incoming;
 if(base){
  const choices=Number.isFinite(baseBearing)?baseBearingSections(hull,baseBearing):null;
  if(forcedChart!==null){if(!baseSections(hull).includes(forcedChart))throw new RangeError('Invalid forced base chart');section=forcedChart;}
  else{if(!choices)throw new RangeError('Verified base incoming bearing required');if(sideChoice===null&&choices.length>1)return {requiresChoice:true,choiceType:'hitChart',choices};section=sideChoice??choices[0];if(!choices.includes(section))throw new RangeError('Base chart must face the incoming shot');}
 }
 if(!base&&!isOrbitalSatellite(hull)&&!isLightCombatVessel(hullProfile(libraryId))&&!forcedChart&&!hitCharts(libraryId)[incoming]&&hitCharts(libraryId).side&&(incoming==='port'||incoming==='starboard')){
  // Some SCSs print one shared Side Hits table with Port/Stb results. Preserve
  // the incoming side as the section key so source overrides select that side.
  section=incoming;
 }else if(!base&&!isOrbitalSatellite(hull)&&!isLightCombatVessel(hullProfile(libraryId))&&!forcedChart&&!hitCharts(libraryId)[incoming]&&(incoming==='port'||incoming==='starboard')){
  if(!['forward','aft'].includes(sideChoice))return {requiresChoice:true,choiceType:'hitChart',choices:['forward','aft']};
  section=sideChoice;
 }
 const chart=hitCharts(libraryId);
 const rows=chart[section]??(['port','starboard'].includes(section)?chart.side:null);
 let token=hitLocation(rows,locationRoll);
 if(token==='primary'){
  if(!int(primaryRoll,1)||primaryRoll>20)return {requiresChoice:true,choiceType:'primaryRoll',section};
  token=hitLocation(chart.primary,primaryRoll);section='primary';
 }
 return {requiresChoice:false,section,token,candidates:damageSystemCandidates(token,section,libraryId)};
}
export function vorchanDamageProfile({mountId,chargeTurns=3,range,damageLoss=0,mode='Standard',libraryId=LIB.id,targetClass=null,committedShot=null,terrain='clear-space'}){
 if(committedShot?.vorlon)return modernDamageProfile(committedShot,{range,damageLoss,targetClass});
 const hull=hullProfile(libraryId);
 const mount=hull.weaponMounts.find(m=>m.id===mountId);
 if(!mount||!int(range)||!hull.weapons.find(w=>w.id===mount.weaponId).modes.includes(mode))throw new RangeError('Invalid weapon or range');
 const weapon=weaponForMode(hull.weapons.find(w=>w.id===mount.weaponId),mode);
 const behaviour=weaponBehaviour(weapon.id);
 const option=selectedFiringOption(weapon,variableRate(weapon)?{chargeTurns}:{});
 if(!option)throw new RangeError('Invalid plasma charge');
 if(!option.damageDice)throw new RangeError('Weapon has no offensive damage profile');
 const diceProfile=isFullSlicer(weapon)?fullSlicerDamageFormula(weapon,committedShot?.rateOfFireTurns??chargeTurns,committedShot?.slicerDice??option.damageDice.count,committedShot?.slicerConstant??option.damageDice.bonus):isLightSlicer(weapon)?slicerFormula(committedShot?.rateOfFireTurns??chargeTurns,committedShot?.slicerDice??option.damageDice.count):option.damageDice;
 const {count,sides,bonus,rangeHexesPerStep,rangeRounding}=diceProfile;let perHex=diceProfile.perHex??0;
 if(terrain==='nebula'&&weapon.class==='Plasma')perHex*=2;
 const modeRule=executableShipMode(mode==='Sustained'&&weapon.modes.includes('Sustained')?weapon.modes[0]:mode);
 const piercingLoss=['medium','light_combat'].includes(targetClass)?modeRule.smallHullDiceLoss??0:0;damageLoss+=piercingLoss;
 return {weaponId:weapon.id,weaponOrigin:weaponTechnologyOrigin(weapon,hull),...(weapon.id==='shock-cannon'?{shock:true}:{}),mode,range,...(isSlicer(weapon)?{ignorePermanentArmour:true}:{}),...(isHeavyStandardPiercing(weapon,mode,committedShot?.rateOfFireTurns??chargeTurns)?{piercingStandard:true}:{}),formula:{count,sides,bonus,perHex,damageLoss,piercingLoss,...(option.fixedDamage!==undefined?{fixedDamage:option.fixedDamage}:{}),...(rangeHexesPerStep!==undefined?{rangeHexesPerStep,rangeRounding:rangeRounding??'ceil'}:{})},crewBonus:crewFor(hull).damagePerDie,weaponCategory:weaponTypeForRecord(weapon).id,plasma:behaviour.armourMode==='half',matter:weaponTypeForRecord(weapon).overkill==='discard',plasmaStream:behaviour.armourErosion===true,raking:behaviour.armourErosion?behaviour.rakingVolleySize:modeRule.resolution==='raking'?(behaviour.rakingVolleySize??modeRule.volleySize):null,piercing:modeRule.resolution==='piercing'};
}
export function rollVorchanDamage({dice,...args}){
 if(args.committedShot?.vorlon)return rollModernDamage(args.committedShot,{dice,...args});
 const {crewBonus,...profile}=vorchanDamageProfile(args),{count,sides,bonus,perHex,damageLoss}=profile.formula;
 const hull=hullProfile(args.libraryId??LIB.id);
 if(!Array.isArray(dice)||dice.length!==count||dice.some(n=>!int(n,1)||n>sides))throw new RangeError('Damage dice mismatch');
 const effectiveDice=enhancementDamageDice(hull,dice,sides,damageLoss),raw=profile.formula.fixedDamage!==undefined?Math.max(1,profile.formula.fixedDamage-damageLoss):effectiveDice.reduce((a,b)=>a+b,bonus);
 return {...profile,dice:[...dice],...(crewBonus?{effectiveDice,crewBonus}:{}),raw,damage:weaponDamageAfterRange(raw,profile.range,profile.formula)};
}
function applyToTrack(next,id,damage,plasma,trace,systems,{matter=false,plasmaStream=false,noOverkill=false,armourPaid=[],adaptiveArmour=0,armourMultiplier=1,advanced=false,firstOneWeapon=false,weaponCategory=null,armourBypass=false,ignorePermanentArmour=false,diffuserContext=null,chooseDiffuser=null,flashShadow=false,bypassDiffuser=false}={}){
 const s=systems.get(id);
 if(!s?.verified||!int(s.boxes)||!int(s.armour)||!next.tracks[id])throw new RangeError('Unverified SCS damage track '+id);
 const previous=next.tracks[id].marked;
 const remaining=Math.max(0,s.boxes-previous);
 if(remaining===0)return damage;
 const currentArmour=Math.max(0,s.armour-(next.armourLoss?.[id]||0)),ordinaryPermanent=matter||ignorePermanentArmour?0:plasma?Math.floor(currentArmour/2):currentArmour*armourMultiplier;
 const policy=advancedTrackArmour({advanced,firstOneWeapon,category:weaponCategory==='electromagnetic-ignore'?'electromagnetic':weaponCategory??(matter?'matter':plasma?'plasma':null),ignoresArmour:weaponCategory==='electromagnetic-ignore',permanent:currentArmour,ordinaryPermanent,adaptive:armourBypass?0:adaptiveArmour,alreadyPaid:armourPaid.includes(id),erodesArmour:plasmaStream}),armour=armourBypass?0:policy.armour,adaptive=armourBypass?0:policy.adaptive,allowErosion=policy.allowErosion;
 const erosion=allowErosion&&damage>=5&&currentArmour>0;
 if(erosion){next.armourLoss??={};next.armourLoss[id]=(next.armourLoss[id]||0)+1;}
 const postArmour=Math.max(0,damage-armour-adaptive),hull=hullProfile(next.libraryId),absorption=bypassDiffuser?{penetrating:postArmour,absorbed:0,tendrilId:null}:absorbShadowTrack(hull,next,postArmour,{...diffuserContext,systemId:id},chooseDiffuser),penetrated=absorption.penetrating;
 // Shadow Flash overflow starts a fresh location roll if a tendril absorbs anything.
 const flashDeferred=flashShadow&&absorption.absorbed;
 const protection=primordialPilotProtection(hull,next,s,flashDeferred?0:penetrated);
 if(protection.ignored)next.primordialPilotHitIgnored=true;
 const marked=flashDeferred?0:Math.min(remaining,protection.penetrating);
 next.tracks[id]={marked:previous+marked};
 if(marked)phaseDamageFatal(next,id,previous+marked);
 if(marked&&s.kind==='energy-diffuser')markDiffuserDestroyed(hull,next,id);
 if(marked&&s.kind!=='cargo'&&!isPassengerTrack(s)&&!next.criticalCandidates.includes(id))next.criticalCandidates.push(id);
 trace.push({systemId:id,armour,currentArmour,effectiveArmour:armour,armourMode:armourBypass?'bypass':matter||ignorePermanentArmour?'ignore':armourPaid.includes(id)?'already-paid':plasma?'half':'normal',...(adaptive?{adaptiveArmour:adaptive}:{}),damageIn:damage,...(hasShadowDiffusers(hull)?{postArmour,absorbed:absorption.absorbed,tendrilId:absorption.tendrilId}:{}),marked,...(protection.ignored?{primordialPilotHitIgnored:protection.ignored}:{}),damageOut:(matter&&weaponType('matter').overkill==='discard')||noOverkill?0:Math.max(0,penetrated-marked-protection.ignored),armourLost:erosion?1:0,...(plasmaStream?{remainingArmour:Math.max(0,s.armour-(next.armourLoss?.[id]||0))}:{}),destroyed:previous+marked===s.boxes});
 return (matter&&weaponType('matter').overkill==='discard')||noOverkill?0:Math.max(0,penetrated-marked-protection.ignored);
}
export function applyVorchanStandardVolley(args){
 const h=hullProfile(args.state?.libraryId);
 if(!hasShadowDiffusers(h))return applyStandardVolleyCore(args);
 const replay=diffuserReplay(args.diffuserJournal??[]);
 try{const result=applyStandardVolleyCore({...args,chooseDiffuser:replay.choose});if(!result.requiresChoice)replay.finish();return result;}catch(e){if(e instanceof AwaitDiffuser)return {requiresChoice:true,choiceType:'diffuser',choices:e.prompt.choices,diffuserPending:e.prompt};throw e;}
}
function applyStandardVolleyCore({state,damage,plasma=false,matter=false,plasmaStream=false,incoming,locationRoll,primaryRoll=null,sideChoice=null,systemChoice=null,shieldChoice=null,eligibleSystemIds=null,forcedChart=null,noOverkill=false,armourPaid=[],linkedLocation=null,adaptiveArmour=0,shock=false,attacker=null,target=null,weaponCategory=null,attackerProfile=null,weaponOrigin=null,armourBypass=false,ignorePermanentArmour=false,chooseDiffuser=null,diffuserTurn=null,diffuserAttackerId=null,diffuserRelative=null}){
 if(!state||!int(damage)||!int(adaptiveArmour)||!['forward','aft','port','starboard'].includes(incoming)||typeof plasma!=='boolean')throw new RangeError('Invalid volley');
 if(shieldChoice!==null)throw new RangeError('Vorchan SCS has no verified shield system');
 if(state.shipDestroyed)throw new RangeError('Ship already destroyed');
 const hull=hullProfile(state.libraryId),systems=new Map(hullSystems(state.libraryId).map(system=>[system.id,{...system,boxes:systemDamageCapacity(hull,system),armour:isStarbase(hull)?system.armour:petalArmour(hull,state,system)}]));
 const chart=hitCharts(state.libraryId);
 const advanced=hasFirstOneCapability(hull,'advancedArmour'),attackerHull=hullProfile(attacker?.libraryId??attacker?.public_state?.libraryId??attacker?.private_state?.trial?.libraryId),firstOneWeapon=weaponOrigin===null?isFirstOneWeapon(null,attackerProfile??attackerHull):weaponOrigin==='first-one';
 const relative=Number.isFinite(diffuserRelative)?diffuserRelative:hasShadowDiffusers(hull)&&attacker&&target?facingDirections(attacker,target,{sameHexPrevious:attacker.sameHexPrevious?.[target.id]}).relative:null;
 const diffuserContext={incoming,relative,turn:diffuserTurn??attacker?.private_state?.trial?.powerAllocation?.turn,attackerId:diffuserAttackerId??attacker?.id};
 const armourContext={advanced,firstOneWeapon,weaponCategory,ignorePermanentArmour,diffuserContext,chooseDiffuser};
 const baseBearing=isStarbase(hull)&&attacker&&target?facingDirections(attacker,target,{sameHexPrevious:attacker.sameHexPrevious?.[target.id]}).relative:null;
 const lostBaseSection=isStarbase(hull)&&!noOverkill&&state.sectionsLost?.includes(forcedChart??sideChoice);
 const hit=linkedLocation?structuredClone(linkedLocation):vorchanHitToken({incoming,locationRoll:lostBaseSection?(primaryRoll??locationRoll):locationRoll,primaryRoll,sideChoice,libraryId:state.libraryId,forcedChart:lostBaseSection?'primary':forcedChart,baseBearing});
 if(hit.requiresChoice)return {requiresChoice:true,...hit};
 if(!linkedLocation&&!noOverkill&&state.sectionsLost?.includes(hit.section)){hit.section='primary';hit.token=hitLocation(chart.primary,primaryRoll||locationRoll);hit.candidates=damageSystemCandidates(hit.token,'primary',state.libraryId);}
 const next=structuredClone(state),trace=[];
 if(noOverkill&&state.sectionsLost?.includes(forcedChart))return {requiresChoice:false,state:next,trace,unallocated:damage};
 let candidates=(linkedLocation?(linkedLocation.systemId?[linkedLocation.systemId]:[]):hit.candidates).filter(id=>(!eligibleSystemIds||eligibleSystemIds.includes(id))&&next.tracks[id]&&next.tracks[id].marked<systems.get(id).boxes);
 if(!linkedLocation)candidates=lcvFacingHitCandidates({hull:hullProfile(state.libraryId),candidates,attacker,target});
 if(candidates.length>1&&(!systemChoice||!candidates.includes(systemChoice)))return {requiresChoice:true,choiceType:'system',token:hit.token,choices:candidates};
 if(systemChoice&&candidates.length&&!candidates.includes(systemChoice))throw new RangeError('Invalid defender system choice');
 const selected=linkedLocation?(candidates[0]||null):(systemChoice||candidates[0]||null);
 // Destroyed systems cannot absorb another volley; hit structure instead.
 const medium=hullProfile(state.libraryId)?.class==='medium'||isOrbitalSatellite(hullProfile(state.libraryId))||isLightCombatVessel(hullProfile(state.libraryId));
 const primary=structureId(systems,'primary');
 const sectionStructure=section=>medium?primary:structureId(systems,section)??primary;
 let structure=sectionStructure(hit.section);
 if(shock&&advanced&&!firstOneWeapon){
  // Direct damage still applies; the ordinary EM power-drain conversion is suppressed.
  return applyStandardVolleyCore({state,damage,plasma:false,matter:false,plasmaStream:false,incoming,locationRoll,primaryRoll,sideChoice,systemChoice,eligibleSystemIds,forcedChart,noOverkill,armourPaid,linkedLocation,adaptiveArmour,shock:false,attacker,target,attackerProfile,weaponOrigin,weaponCategory:'electromagnetic-ignore',chooseDiffuser,diffuserTurn,diffuserAttackerId,diffuserRelative});
 }
 if(shock){
  if(hasShadowDiffusers(hull))throw new RangeError('First One Shock Cannon versus Shadow diffusers requires reviewed special damage routing');
  const actualSelected=candidates.includes(selected)?selected:null;
  if(actualSelected){const sys=systems.get(actualSelected);structure=sys.kind==='structure'?actualSelected:sectionStructure(sys.section);}
  else if(hit.token.endsWith('_structure')&&systems.has(hit.token))structure=hit.token;
  if(next.tracks[structure]?.marked===systems.get(structure)?.boxes&&structure!==primary)structure=primary;
  const result=applyShockCannonHit({state:next,systems:[...systems.values()],selected:actualSelected,structure,damage,adaptiveArmour,reactorCapacity:shockReactorCapacityForHull(hullProfile(state.libraryId??LIB.id)||LIB)});
  const n=result.state;n.shipDestroyed=!!n.shipDestroyed||shadowPilotDestroyed(hullProfile(n.libraryId??LIB.id),n)||structureDestroyed(n,systems,'primary')||systems.has('reactor')&&n.tracks.reactor?.marked===systems.get('reactor')?.boxes&&reactorDestroysHull(hullProfile(n.libraryId??LIB.id));
  return {requiresChoice:false,hit:{...hit,systemId:actualSelected},state:n,trace:result.trace,unallocated:0,powerLost:result.powerLost,criticalChecksDeferred:true,postTurnSectionLossDeferred:true};
 }
 let remaining=damage;
 if(selected)remaining=applyToTrack(next,selected,remaining,plasma,trace,systems,{matter,plasmaStream,noOverkill,armourPaid,adaptiveArmour,...armourContext,armourBypass});
 else if(linkedLocation?.systemId&&systems.has(linkedLocation.systemId)){
  const original=systems.get(linkedLocation.systemId);
  structure=sectionStructure(original.section);
 }
 else if(hit.token.endsWith('_structure')&&systems.has(hit.token))structure=hit.token;
 if(noOverkill&&!selected&&next.tracks[structure]?.marked===systems.get(structure)?.boxes)return {requiresChoice:false,state:next,trace,unallocated:damage};
 if(!selected||remaining>0){
  if(selected&&systems.get(selected).kind==='structure')structure=selected;
  // An overkill is routed to its own structural area, not necessarily the hit chart.
  else if(selected)structure=sectionStructure(systems.get(selected).section);
  if(!selected||systems.get(selected).kind!=='structure'){
   if(next.tracks[structure]?.marked===systems.get(structure)?.boxes)structure=primary;
   if(remaining>0)remaining=applyToTrack(next,structure,remaining,plasma,trace,systems,{matter,plasmaStream,noOverkill,armourPaid,adaptiveArmour,...armourContext,armourBypass});
   if(remaining>0&&structure!==primary)remaining=applyToTrack(next,primary,remaining,plasma,trace,systems,{matter,plasmaStream,noOverkill,armourPaid,adaptiveArmour,...armourContext,armourBypass});
  }else if(remaining>0&&structure!==primary){
   remaining=applyToTrack(next,primary,remaining,plasma,trace,systems,{matter,plasmaStream,noOverkill,armourPaid,adaptiveArmour,...armourContext,armourBypass});
  }
 }
 next.destroyedSections=isStarbase(hullProfile(next.libraryId))?baseDestroyedSections(hullProfile(next.libraryId),next):['forward','aft','port','starboard'].filter(section=>structureDestroyed(next,systems,section));
 next.shipDestroyed=!!next.shipDestroyed||shadowPilotDestroyed(hullProfile(next.libraryId??LIB.id),next)||structureDestroyed(next,systems,'primary')||systems.has('reactor')&&next.tracks.reactor?.marked===systems.get('reactor')?.boxes&&reactorDestroysHull(hullProfile(next.libraryId??LIB.id));
 return {requiresChoice:false,hit:{...hit,systemId:selected},state:reconcileBaseReactorDestruction(hullProfile(next.libraryId),next),trace,unallocated:remaining,criticalChecksDeferred:true,postTurnSectionLossDeferred:true};
}
export function vorchanPostTurnStructureLoss(state){
 const next=structuredClone(state);
 for(const section of next.destroyedSections||[])for(const s of hullSystems(state.libraryId).filter(s=>s.section===section)){
  if(!s.verified||!next.tracks[s.id])throw new RangeError('Unverified track prevents automatic section loss: '+s.id);
  const h=hullProfile(state.libraryId),mount=h?.weaponMounts?.find(m=>m.id===s.id);
  if(mount?.attachedSections&&!attachmentSectionsDestroyed(mount,next.destroyedSections))continue;
  next.tracks[s.id].marked=systemDamageCapacity(h,s);
 }
 return next;
}

export function applyFlashSystem({state,systemId,damage,adaptiveArmour=0,armourMultiplier=1,plasma=false,weaponCategory=null,attackerProfile=null,weaponOrigin=null,incoming=null,diffuserRelative=null,diffuserTurn=null,diffuserAttackerId=null,chooseDiffuser=null}){
 if(!state||state.shipDestroyed||!int(damage,1)||!int(adaptiveArmour)||![1,2].includes(armourMultiplier))throw new RangeError('Invalid Flash volley');
 const next=structuredClone(state),hull=hullProfile(state.libraryId),systems=new Map(hullSystems(state.libraryId).map(s=>[s.id,{...s,boxes:systemDamageCapacity(hull,s),armour:isStarbase(hull)?s.armour:petalArmour(hull,state,s)}])),s=systems.get(systemId),trace=[];
 if(!s||!next.tracks[systemId]||next.tracks[systemId].marked>=s.boxes)throw new RangeError('Flash requires a surviving physical system');
 const advanced=hasFirstOneCapability(hull,'advancedArmour'),firstOneWeapon=weaponOrigin===null?isFirstOneWeapon(null,attackerProfile):weaponOrigin==='first-one';
 const remaining=applyToTrack(next,systemId,damage,plasma,trace,systems,{adaptiveArmour,armourMultiplier,advanced,firstOneWeapon,weaponCategory,diffuserContext:{incoming,relative:diffuserRelative,turn:diffuserTurn,attackerId:diffuserAttackerId},chooseDiffuser,flashShadow:hasShadowDiffusers(hull)});
 next.destroyedSections=isStarbase(hull)?baseDestroyedSections(hull,next):['forward','aft','port','starboard'].filter(section=>structureDestroyed(next,systems,section));
 next.shipDestroyed=!!next.shipDestroyed||shadowPilotDestroyed(hullProfile(next.libraryId??LIB.id),next)||structureDestroyed(next,systems,'primary')||systems.has('reactor')&&next.tracks.reactor?.marked===systems.get('reactor')?.boxes&&reactorDestroysHull(hullProfile(next.libraryId??LIB.id));
 return {state:reconcileBaseReactorDestruction(hullProfile(next.libraryId),next),trace,remaining};
}

 // Fighter Bomb recovery, Compendium PDF p243. The landing energy already exhausted one
 // chosen diffuser; overflow cannot be absorbed by another or reduced by armour.
 // The caller supplies the server-selected random surviving physical system.
export function applyShadowRecoveryOverflow(state,amount,systemId){
 const h=hullProfile(state?.libraryId);
 if(!h?.shadow?.fighterBomb||state.shipDestroyed||!Number.isSafeInteger(amount)||amount<1)throw new RangeError('Invalid Fighter Bomb recovery overflow');
 const next=structuredClone(state),systems=new Map(hullSystems(state.libraryId).map(s=>[s.id,{...s,boxes:systemDamageCapacity(h,s),armour:s.armour}])),s=systems.get(systemId),primary=[...systems.values()].find(s=>s.kind==='structure'&&s.section==='primary'),trace=[];
 if(!s?.verified||!primary||next.tracks[systemId]?.marked>=s.boxes)throw new RangeError('Recovery overflow requires a surviving physical system');
 let remaining=applyToTrack(next,systemId,amount,false,trace,systems,{armourBypass:true,bypassDiffuser:true});
 if(remaining&&primary.id!==systemId&&!next.shipDestroyed)remaining=applyToTrack(next,primary.id,remaining,false,trace,systems,{armourBypass:true,bypassDiffuser:true});
 next.shipDestroyed=!!next.shipDestroyed||shadowPilotDestroyed(h,next)||next.tracks[primary.id].marked>=primary.boxes||systems.has('reactor')&&next.tracks.reactor?.marked===systems.get('reactor')?.boxes&&reactorDestroysHull(h);
 return {state:next,trace,remaining};
}

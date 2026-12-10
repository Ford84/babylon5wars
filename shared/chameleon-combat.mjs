import {shieldSelectionForAttack} from './advanced-defences.mjs';
import {burstPowerConstraints} from './burst-beam-rules.mjs';
import {shockReactorCapacityForHull} from './advanced-ship-state.mjs';
import {apparentDefenceTrial,recordCSSAdaptiveExposures} from './chameleon-defences.mjs';
// CSS combat adapters: authoritative snapshots and canonical reducers, never public payloads.
import {chameleonDisguised,classifyChameleonHit,commitApparentDamage,queueChameleonHiddenDamage,observeChameleonDie,takeChameleonHiddenDamage} from './chameleon-sensors.mjs';
import {hullProfile} from './hull-registry.mjs';
import {newCondition} from './ship-condition.mjs';
import {selectedFiringOption,variableRate} from './weapon-rate-of-fire.mjs';
import {resolveFlightAttack} from './centauri-combat-data.mjs';
const fail=m=>{throw new RangeError(m);};
export const cssOf=u=>u?.private_state?.trial?.chameleon;
// Apparent hulls with active special defences require their own false power/
// defensive state. Do not assume their jammer, shields or armour are inactive.
export function chameleonCombatTarget(unit,lookup=hullProfile){
 const css=cssOf(unit);if(!chameleonDisguised(css))return unit;
 const h=lookup(css.disguiseHullId);
 if(!h)fail('Missing registered CSS apparent hull');
 const t=unit.private_state.trial;
 // Power for the new turn is committed before its EW allocation. Do not
 // evaluate a newly programmed apparent shield against last turn's EW stamp.
 const turn=Math.max(t.ewAllocation?.turn??1,t.powerAllocation?.turn??1,css.apparentDefences?.powerTurn??0),defences=apparentDefenceTrial(css,h,turn);
 const condition={...newCondition(h.id),damage:structuredClone(css.apparentDamage),...(css.apparentConditionEffects?{effects:structuredClone(css.apparentConditionEffects)}:{})};
 const dead=h.scs.systems.filter(x=>(condition.damage.tracks[x.id]?.marked??0)>=x.boxes).map(x=>x.id);
 const burst=burstPowerConstraints({condition},turn,dead);
 const loss=(condition.effects.reactorLoss??0)+burst.permanentLoss+(condition.damage.shockPowerLoss??0);
 const poweredOff=dead.includes('reactor')||loss>0&&loss>=shockReactorCapacityForHull(h);
 const powerAllocation={turn,deactivated:[...new Set([...(defences.powerAllocation?.deactivated??[]),...burst.forced])],reactorShutdown:poweredOff||defences.powerAllocation?.reactorShutdown===true};
 // The fake jump recharge is independent of the actual vessel.
 const jumpReset=condition.damage.burstBeam?.jumpReset;
 return {id:unit.id,owner_id:unit.owner_id,label:h.name,q:unit.q,r:unit.r,facing:unit.facing,speed:unit.speed,withdrawn:unit.withdrawn,sameHexPrevious:unit.sameHexPrevious,...(unit.projectedShieldBonus?{projectedShieldBonus:structuredClone(unit.projectedShieldBonus)}:{}),...(unit.shieldTerrain?{shieldTerrain:unit.shieldTerrain}:{}),
 public_state:{libraryId:h.id,hullClass:h.class,rolled:unit.public_state?.rolled},
 private_state:{trial:{libraryId:h.id,movement:{state:{rolled:!!(t.movement?.state?.rolled??unit.public_state?.rolled)}},ewAllocation:structuredClone(t.ewAllocation),condition,...defences,...structuredClone(css.apparentMissileEffects??{}),powerAllocation,...(jumpReset?{jump:{readyTurn:jumpReset.readyTurn}}:{})}}};
}
// A pair contains both outcomes and breakdowns. Only the apparent result is
// eligible for opponent publication; the real result is server/owner private.
export function compareCSSAttack(actual,apparent){
 if(actual.id!==apparent.id||actual.roll!==apparent.roll||actual.targetId!==apparent.targetId||actual.blockers?.length||apparent.blockers?.length)fail('Incompatible CSS attack comparison');
 const hits=classifyChameleonHit({roll:actual.roll,apparentThreshold:apparent.targetNumber,actualThreshold:actual.targetNumber});
 if(hits.actualHit!==actual.hit||hits.apparentHit!==apparent.hit)fail('CSS hit result disagrees with canonical targeting');
 return {actual,apparent,...hits};
}
export const cssReplayMode=(shot,weapon)=>!shot.collateralFor&&!shot.calledShot&&!shot.pulseStack&&(['Standard','Raking','Piercing','Pulse'].includes(shot.mode??'Standard')||shot.mode==='Flash'&&['mag-gun','antimatter-converter'].includes(weapon?.id)||shot.mode==='Special'&&['burst-beam','electro-pulse-gun'].includes(weapon?.id));
// Replay one attack against both records using the ordinary ship-tier reducer.
// Each side has its own hit chart, system choices and (where necessary) dice.
// A shared roll does not mean a shared defender selection or hit-location token.
// No partial damage is returned for an unresolved attack.
export function replayCSSShipAttack({unit,ships,pair,realDamage,publicJournal,privateJournal,publicChoices={},privateChoices={},turn,adjudicate,lookup=hullProfile}){
 const css=cssOf(unit);
 if(!chameleonDisguised(css)||pair.actual.targetId!==unit.id||pair.apparent.targetId!==unit.id||!cssReplayMode(pair.actual,(()=>{const h=lookup(ships.find(x=>x.id===pair.actual.shipId)?.private_state?.trial?.libraryId),m=h?.weaponMounts.find(x=>x.id===pair.actual.mountId);return h?.weapons.find(w=>w.id===m?.weaponId);})()))fail('Unsupported CSS ship attack replay');
 const compare=compareCSSAttack(pair.actual,pair.apparent);
 const apparentUnit=chameleonCombatTarget(unit,lookup);
 const apply=(shot,target,state,journal,choices)=>{
  if(!shot.hit||state.shipDestroyed)return {complete:true,state,outcomes:[],exposures:[]};
  if(!journal)return {complete:false,pending:[{attackId:shot.id,type:'dice'}]};
  if(journal.attackId!==shot.id)fail('Wrong CSS damage journal');
  const r=adjudicate({ships:ships.map(u=>u.id===unit.id?target:u),attacks:[shot],rollJournal:[journal],defenderChoices:{[shot.id]:choices},initialDamage:{[unit.id]:state},turn});
  return r.complete?{complete:true,state:r.states[unit.id],outcomes:r.outcomes,exposures:r.exposures}:{complete:false,pending:r.pending};
 };
 const apparent=apply(compare.apparent,apparentUnit,css.apparentDamage,publicJournal,publicChoices);
 if(!apparent.complete)return {complete:false,publicPending:apparent.pending};
 // Ordinary damage dice are reusable for both hits. The caller must explicitly
 // supply the real hit-location journal (it may need additional location rolls).
 const actual=apply(compare.actual,unit,realDamage,privateJournal,privateChoices);
 if(!actual.complete)return {complete:false,privatePending:actual.pending,publicResult:{hit:compare.apparentHit}};
 return {complete:true,css:compare.apparentHit?recordCSSAdaptiveExposures(commitApparentDamage(css,apparent.state),apparent.exposures,turn):css,realDamage:actual.state,publicResult:{hit:compare.apparentHit,outcomes:apparent.outcomes},privateResult:{hit:compare.actualHit,outcomes:actual.outcomes,exposures:actual.exposures}};
}
// Standard hidden-only hits can obtain a complete private journal from later
// public dice. A matching-sided roll is consumed exactly once per queued attack
// slot. An incomplete journal remains pending; no fabricated final-turn dice.
export function queueCSSStandardHidden(css,pair,weapon,turn){
 const p=compareCSSAttack(pair.actual,pair.apparent);
 if(!p.hiddenOnly||p.actual.mode!=='Standard')fail('Expected a hidden-only standard hit');
 const o=selectedFiringOption(weapon,variableRate(weapon)?{rateOfFireTurns:p.actual.rateOfFireTurns??p.actual.chargeTurns}:{});
 const d=o?.damageDice;if(!d||!Number.isInteger(d.count)||d.count<1||!Number.isInteger(d.sides)||d.sides<2)fail('Missing reviewed CSS damage dice');
 return queueChameleonHiddenDamage(css,{attackId:p.actual.id,turn,context:{kind:'standard-ship'},dice:[{key:'location',sides:20,count:1},{key:'primary',sides:20,count:1},{key:'damage',sides:d.sides,count:d.count}]});
}
export function feedCSSPublicDice(css,rolls){
 let next=css;for(const die of rolls)next=observeChameleonDie(next,die);return next;
}
export function finishCSSStandardHidden(css,attackId){
 const {state,attack}=takeChameleonHiddenDamage(css,attackId);
 if(attack.context.kind!=='standard-ship')fail('Wrong hidden journal kind');
 const dice=Object.fromEntries(attack.dice.map(d=>[d.key,d.rolls]));
 return {css:state,journal:{attackId,locationRoll:dice.location[0],primaryRoll:dice.primary[0],damageDice:dice.damage}};
}
// Flight-level combat uses the existing attack fraction table twice; it must
// not be treated as a binary ship hit. Extra hits on either track are distinct.
export function compareCSSFighterAttack({flight,roll,actualPreview,apparentPreview,interception=0}){
 if(!actualPreview.ready||!apparentPreview.ready||actualPreview.weapon.id!==apparentPreview.weapon.id||!Number.isInteger(interception)||interception>0)fail('Invalid CSS fighter attack');
 const actual=resolveFlightAttack(flight,actualPreview.chanceToHit+interception,roll,actualPreview.weapon);
 const apparent=resolveFlightAttack(flight,apparentPreview.chanceToHit+interception,roll,apparentPreview.weapon);
 return {actual,apparent,sharedHits:Math.min(actual.hits,apparent.hits),hiddenHits:Math.max(0,actual.hits-apparent.hits),apparentOnlyHits:Math.max(0,apparent.hits-actual.hits)};
}

export function cssApparentShieldChoice(attacker,target,turn){
 const selection=shieldSelectionForAttack({attacker,target,turn});
 return selection.requiresChoice?[...selection.choices].sort((a,b)=>b.strength-a.strength||Number(a.absorptionDisabled)-Number(b.absorptionDisabled)||a.id.localeCompare(b.id))[0].id:null;
}

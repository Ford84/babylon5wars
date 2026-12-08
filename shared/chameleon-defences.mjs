import {burstPowerConstraints,burstCriticalModifier} from './burst-beam-rules.mjs';
import {graviticShieldConfig,graviticShieldPowerPlan} from './gravitic-shields.mjs';
import {crewFor} from './crew-rules.mjs';
import {allocateAdaptiveArmour,recordAdaptiveExposure,adaptiveOptions} from './adaptive-armour.mjs';
// Independent simulated shields/jammers. Kitchen Sink 10.6.1, 7.4.1–2.
// Conventional shields, jammers and source-reviewed adaptive armour.
// No real power, real criticals, real system IDs or real armour allocations enter it.
import {initialiseAdvancedState,fixedSystemPower} from './advanced-ship-state.mjs';
import {applyDefensiveCritical} from './advanced-defences.mjs';
import {enhancementCriticalModifier} from './ship-enhancement-rules.mjs';
import {chameleonDisguised} from './chameleon-sensors.mjs';
const fail=m=>{throw new RangeError(m);};
const clone=x=>structuredClone(x);
const systems=h=>h?.scs?.systems?.filter(x=>['shield','jammer','shield-generator','shield-projector'].includes(x.kind))??[];
export function cssConventionalDefencesSupported(h){
 if(!h||h.scs?.systems.some(x=>['shield-projector','thought-shield','thought-shield-generator'].includes(x.kind)))return false;
 try{graviticShieldConfig(h);}catch{return false;}
 return systems(h).every(x=>x.verified===true&&Number.isInteger(x.boxes)&&x.boxes>0&&(x.kind!=='shield'||Number.isInteger(x.shieldFactor)&&x.shieldFactor>=0&&x.arc?.verified===true));
}
function check(css,h){
 if(!chameleonDisguised(css)||h?.id!==css.disguiseHullId||!cssConventionalDefencesSupported(h))fail('Unsupported apparent defence profile');
}
export function initialiseCSSDefences(css,h){
 check(css,h);
 if(!systems(h).length&&!h.adaptiveArmour)return css;
 if(css.apparentDefences)fail('Apparent defences already initialised');
 const a=initialiseAdvancedState(h);
 return {...css,apparentDefences:{revision:1,advancedSystems:{revision:1,shields:clone(a.shields),jammers:clone(a.jammers),adaptiveArmour:clone(a.adaptiveArmour),...(a.graviticGenerators?{graviticGenerators:clone(a.graviticGenerators),graviticPower:null,projectorOrders:null}:{})},announcedAllocated:{},deactivated:[],powerTurn:0,lastCriticalTurn:0}};
}
// False equipment choices are independent of actual reactor allocation.
// This is a limited simulation choice, not a complete apparent reactor budget.
// Only verified independently powered systems may be switched off.
export function commitCSSDefencePower(css,h,turn,deactivated,selected){
 check(css,h);
 const d=css.apparentDefences;
 if(d?.revision!==1||!Number.isInteger(turn)||turn<1||d.powerTurn>=turn||!Array.isArray(deactivated)||new Set(deactivated).size!==deactivated.length)fail('Invalid apparent defence power order');
 const fixed=fixedSystemPower(h),ids=new Set(systems(h).filter(x=>Object.hasOwn(fixed,x.id)).map(x=>x.id));
 if(deactivated.some(id=>!ids.has(id)))fail('Unknown or non-switchable apparent defence');
 const config=graviticShieldConfig(h),dead=h.scs.systems.filter(x=>(css.apparentDamage.tracks?.[x.id]?.marked??0)>=x.boxes).map(x=>x.id);
 const burst=burstPowerConstraints({condition:{damage:css.apparentDamage}},turn,dead);
 const plan=graviticShieldPowerPlan(config,d.advancedSystems,{turn,selected,dead,deactivated:[...new Set([...deactivated,...burst.forced])],shutdown:dead.includes('reactor')});
 // A conservative apparent maximum, not the real reactor budget: permit any
 // legal hypothetical release of other verified fixed loads.
 if(plan){const maximum=Math.max(0,h.extraPower+crewFor(h).extraPower-burst.permanentLoss-burst.brownout+Object.entries(fixed).filter(([id])=>!dead.includes(id)&&(!config.generators[id]||deactivated.includes(id))).reduce((n,[,p])=>n+p,0));if(plan.totalPower>maximum)fail('Apparent gravitic shield power exceeds possible reactor output');}
 return {...css,apparentDefences:{...d,powerTurn:turn,deactivated:[...deactivated],advancedSystems:{...d.advancedSystems,...(plan?{graviticPower:plan}:{})}}};
}
export function apparentDefenceTrial(css,h,turn){
 check(css,h);
 if(!systems(h).length&&!h.adaptiveArmour)return {};
 const d=css.apparentDefences;
 if(d?.revision!==1||!d.advancedSystems||!!d.advancedSystems.adaptiveArmour!==!!h.adaptiveArmour||!Array.isArray(d.deactivated)||d.powerTurn>turn)fail('Apparent special defences require independent CSS defensive state');
 return {advancedSystems:clone(d.advancedSystems),powerAllocation:{turn,deactivated:[...d.deactivated],reactorShutdown:h.scs.systems.some(x=>x.kind==='reactor'&&(css.apparentDamage.tracks?.[x.id]?.marked??0)>=x.boxes)}};
}
// Run only shield/jammer criticals on the apparent damage record. The caller
// supplies the public dice port, not the real damage/critical journal.
// Other apparent criticals and apparent power budget remain separate work.
export function finishCSSDefenceCriticals(css,h,turn,die){
 check(css,h);
 if(!systems(h).length)return {css,results:[]};
 const d=css.apparentDefences;
 if(d?.revision!==1||!Number.isInteger(turn)||turn<1||d.lastCriticalTurn>turn)fail('Invalid apparent defence critical state');
 if(d.lastCriticalTurn===turn)return {css,results:[]};
 const n=clone(css),a=n.apparentDefences.advancedSystems,results=[],ids=new Set(systems(h).map(x=>x.id));
 if(!n.apparentDamage.shipDestroyed)for(const id of new Set(n.apparentDamage.criticalCandidates??[])){
  const sys=systems(h).find(x=>x.id===id),marked=n.apparentDamage.tracks?.[id]?.marked??0;
  const burst=burstCriticalModifier({condition:{damage:n.apparentDamage}},turn,id);
  if(!sys||marked<=0&&!burst||marked>=sys.boxes)continue;
  const roll=die(20);
  if(!Number.isInteger(roll)||roll<1||roll>20)fail('Invalid apparent critical die');
  const modifier=marked+burst+enhancementCriticalModifier(h,{condition:{damage:n.apparentDamage}},id),total=roll+modifier;
  results.push({systemId:id,roll,modifier,total,effects:applyDefensiveCritical(a,id,sys.kind,total)});
 }
 n.apparentDamage.criticalCandidates=(n.apparentDamage.criticalCandidates??[]).filter(id=>!ids.has(id));
 n.apparentDefences.lastCriticalTurn=turn;
 return {css:n,results};
}

export const apparentAdaptiveArmour=css=>css?.apparentDefences?.advancedSystems?.adaptiveArmour??null;
// Only the apparent track's canonical post-shield exposure events are accepted.
// Stable attack IDs deduplicate pulses, beam sub-volleys and checkpoint replay.
export function recordCSSAdaptiveExposures(css,exposures,turn){
 let armour=apparentAdaptiveArmour(css);
 if(!armour||!chameleonDisguised(css))return css;
 for(const e of exposures??[])armour=recordAdaptiveExposure(armour,{attackId:e.attackId,weaponCategory:e.weaponCategory,hit:true,damageBeforeArmour:e.damageBeforeArmour,turn});
 return {...css,apparentDefences:{...css.apparentDefences,advancedSystems:{...css.apparentDefences.advancedSystems,adaptiveArmour:armour}}};
}
export function commitCSSAdaptiveEW(css,h,turn,additions={}){
 check(css,h);
 const armour=apparentAdaptiveArmour(css);
 if(!armour)fail('No apparent adaptive armour');
 const next=allocateAdaptiveArmour(armour,{turn,phase:'ew',additions});
 return {...css,apparentDefences:{...css.apparentDefences,advancedSystems:{...css.apparentDefences.advancedSystems,adaptiveArmour:next}}};
}
export function announceCSSAdaptiveEW(css,turn){
 const armour=apparentAdaptiveArmour(css);
 if(!chameleonDisguised(css)||!armour||armour.lastEWTurn!==turn)return css;
 return {...css,apparentDefences:{...css.apparentDefences,announcedAllocated:clone(armour.allocated)}};
}
export const publicCSSAdaptiveArmour=css=>chameleonDisguised(css)&&apparentAdaptiveArmour(css)?clone(css.apparentDefences.announcedAllocated??{}):null;

export function cssAdaptiveDecisionRequired(css,turn){
 const armour=apparentAdaptiveArmour(css);
 return chameleonDisguised(css)&&!!armour&&armour.lastEWTurn<turn&&Object.values(adaptiveOptions(armour,turn).available).some(n=>n>0);
}

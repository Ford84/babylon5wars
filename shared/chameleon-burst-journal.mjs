// CSS Electro-Burst Beam: Compendium pp87–88 (PDF), Kitchen Sink 8.6.2.
// Canonical no-damage reducer, independent replay per signature.
import {replayBurstBeamHit} from './burst-beam-resolution.mjs';
import {hullProfile} from './hull-registry.mjs';
import {newCondition,criticalChecksForShip,resolveShipCritical} from './ship-condition.mjs';
import {chameleonDisguised} from './chameleon-sensors.mjs';
const fail=m=>{throw new RangeError(m);};
export function prepareCSSBurstJournal({shot,source,target,state,journal,incoming,turn,die,preferences=[],requireChoice=false,choices={}}){
 const out={...structuredClone(journal),damageDice:[],burstJournal:structuredClone(journal.burstJournal??[])};delete out.pending;
 if(!shot.hit||state.shipDestroyed)return out;
 for(let i=0;i<16;i++){
  const r=replayBurstBeamHit({source,target,state,attack:shot,turn,journal:out.burstJournal,incoming});
  if(r.complete)return out;
  const p=r.pending;
  const isRoll=['location','primary'].includes(p.kind),index=out.burstJournal.length;
  if(!isRoll&&requireChoice&&!Object.hasOwn(choices,index))return {...out,pending:{attackId:shot.id,type:'burstChoice',index,choices:p.choices}};
  const value=isRoll?die(20):requireChoice?choices[index]:preferences.find(x=>p.choices.includes(x))??p.choices[0];
  if(!isRoll&&!p.choices.includes(value))fail('Invalid CSS Burst Beam defender choice');
  if(value===undefined)fail('Incomplete CSS Burst Beam decision');
  out.burstJournal.push({kind:p.kind,value});
 }
 fail('CSS Burst Beam journal limit exceeded');
}
// Burst modifiers on otherwise undamaged systems still require a critical.
// Preserve all unrelated apparent critical candidates for later full upkeep.
// The canonical critical resolver knows the normal charts and secondary dice.
export function finishCSSBurstCriticals(css,turn,die){
 if(!chameleonDisguised(css)||css.apparentBurstCriticalTurn===turn||css.apparentDamage.shipDestroyed)return {css,results:[]};
 const burst=css.apparentDamage.burstBeam;
 if(burst?.criticalTurn!==turn)return {css,results:[]};
 const h=hullProfile(css.disguiseHullId);
 if(!h)fail('Missing apparent hull for Burst Beam critical');
 const d=css.apparentDefences;
 let t={libraryId:h.id,condition:{...newCondition(h.id),damage:structuredClone(css.apparentDamage),effects:structuredClone(css.apparentConditionEffects??newCondition(h.id).effects)},...(d?{advancedSystems:structuredClone(d.advancedSystems)}:{}),powerAllocation:{turn,deactivated:[...(d?.deactivated??[])],reactorShutdown:false}};
 const ids=new Set(Object.keys(burst.criticals??{})),results=[];
 for(const check of criticalChecksForShip(t,turn).filter(c=>ids.has(c.systemId)&&c.kind==='damage')){
  const sys=h.scs.systems.find(s=>s.id===check.systemId);
  if(['shield','jammer','shield-generator','shield-projector'].includes(sys.kind))continue;
  if(t.condition.damage.tracks[check.systemId].marked>=sys.boxes)continue;
  const roll=die(20);let r=resolveShipCritical(t,turn,check,roll);
  if(r.requiresSecondary)r=resolveShipCritical(t,turn,check,roll,die(20));
  if(r.result.magazineExplosion)fail('CSS apparent magazine explosion requires specialist tier');
  t=r.trial;results.push(r.result);
 }
 const handled=new Set(results.map(r=>r.systemId));
 t.condition.damage.criticalCandidates=(t.condition.damage.criticalCandidates??[]).filter(id=>!handled.has(id));
 return {css:{...css,apparentDamage:t.condition.damage,apparentConditionEffects:t.condition.effects,apparentBurstCriticalTurn:turn},results};
}

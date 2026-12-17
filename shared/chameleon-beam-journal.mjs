// Construct a reviewed beam damage journal against one immutable damage track.
// The canonical tier reducer replays this journal; this module never commits damage.
import {hullProfile} from './hull-registry.mjs';
import {isStarbase} from './starbase-rules.mjs';
import {rollVorchanDamage} from './vorchan-damage.mjs';
import {beamPlan,piercingSections,applyBeamPart} from './beam-damage.mjs';
import {buildPulseDamage} from './advanced-fire-resolution.mjs';
import {defensiveDamage} from './advanced-defences.mjs';
import {weaponTypeForRecord} from './weapon-types.mjs';
import {hexDistance} from './phases.mjs';
const fail=m=>{throw new RangeError(m);};
export const cssBeamMode=shot=>['Raking','Piercing','Pulse'].includes(shot.mode);
export function prepareCSSBeamJournal({shot,source,target,state,journal,incoming,die,preferences=[]}){
 if(!cssBeamMode(shot)||shot.calledShot||shot.pulseStack||shot.collateralFor)fail('Unsupported CSS beam journal');
 if(!shot.hit||state.shipDestroyed)return structuredClone(journal);
 const h=hullProfile(source.private_state.trial.libraryId),mount=h.weaponMounts.find(x=>x.id===shot.mountId),weapon=h.weapons.find(x=>x.id===mount.weaponId),th=hullProfile(target.private_state.trial.libraryId);
 if(isStarbase(th)||!incoming)fail('CSS beam needs an ordinary hull and resolved incoming direction');
 const adaptive=target.private_state.trial.advancedSystems?.adaptiveArmour,loss=source.private_state.trial.condition?.effects?.weapons?.[shot.mountId]?.damageLoss??0;
 let damage=shot.mode==='Pulse'?buildPulseDamage({weapon,rateOfFireTurns:shot.rateOfFireTurns,targetNumber:shot.targetNumber,attackRoll:shot.roll,volleyRoll:journal.volleyRoll,pulseDamageDice:journal.pulseDamageDice??null,shield:shot.breakdown?.shield,adaptiveArmour:adaptive,damageLoss:loss}):rollVorchanDamage({libraryId:h.id,mountId:shot.mountId,chargeTurns:shot.chargeTurns??3,dice:journal.damageDice,range:hexDistance(source,target),mode:shot.mode,targetClass:th.class,damageLoss:loss});
 if(target.private_state.trial.advancedSystems&&shot.mode!=='Pulse')damage={...damage,...defensiveDamage({damage:damage.damage,shield:shot.breakdown?.shield,adaptiveArmour:adaptive,weaponCategory:weaponTypeForRecord(weapon).id})};
 const out={...structuredClone(journal),subVolleys:[]};
 if(damage.damage===0)return out;
 const preferred=choices=>preferences.find(x=>choices.includes(x))??choices[0];
 let side=null,extras=[];
 if(damage.piercing){
  let sections=piercingSections(th.id,incoming);
  if(!sections){side=preferred(['forward','aft']);sections=piercingSections(th.id,incoming,side);}
  if(!sections)fail('Missing CSS piercing section plan');
  const candidates=[...sections];
  while(extras.length<damage.damage%sections.length){const x=preferred(candidates);extras.push(x);candidates.splice(candidates.indexOf(x),1);}
  out.piercingSide=side;out.piercingExtras=extras;
 }
 const plan=beamPlan(damage,th.id,incoming,side,extras);
 let current=structuredClone(state),armourPaid=[];
 const d20=()=>{const x=die(20);if(!Number.isInteger(x)||x<1||x>20)fail('Invalid CSS location roll');return x;};
 for(const part of plan){
  if(current.shipDestroyed)break;
  if(!part.damage||damage.piercing&&current.sectionsLost?.includes(part.chart)){out.subVolleys.push({});continue;}
  const location={locationRoll:d20(),primaryRoll:null,sideChoice:side,systemChoice:null};
  if(damage.piercing&&part.chart){
   let attempts=0;
   while(th.hitCharts[part.chart]?.find(([lo,hi])=>location.locationRoll>=lo&&location.locationRoll<=hi)?.[2]==='primary'){
    if(++attempts>100)fail('CSS piercing primary redirect limit exceeded');
    location.locationRoll=d20();
   }
  }
  // The canonical reducer only requests a primary roll if its chart needs it.
  let result;
  for(let i=0;i<5;i++){
   result=applyBeamPart({state:current,attacker:source,target,damage,part,location,incoming,armourPaid});
   if(!result.requiresChoice)break;
   if(result.choiceType==='primaryRoll')location.primaryRoll=d20();
   else if(result.choiceType==='hitChart'&&result.choices?.length)location.sideChoice=preferred(result.choices);
   else if(result.choiceType==='system'&&result.choices?.length)location.systemChoice=preferred(result.choices);
   else fail('Unsupported CSS beam location choice');
  }
  if(result.requiresChoice)fail('CSS beam location choice limit exceeded');
  out.subVolleys.push(location);current=result.state;armourPaid.push(...result.trace.map(t=>t.systemId));
 }
 return out;
}

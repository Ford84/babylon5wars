import {npcAttackAllowed} from './battle-ai-scenario.mjs';
import {fighterShieldStrength} from './fighter-advanced-defences.mjs';
import {activeWeaponBehaviourRoute} from './weapon-behaviours.mjs';
// Compendium, PDF pp74–75. Pause actual small-craft movement, not ship movement.
// Decisions and dice belong to the correct player. One ledger per mount per turn.
import {pulsarOpportunity,resolvePulsarOpportunity} from './narn-mine-rules.mjs';
import {hullProfile} from './hull-registry.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {facingDirections} from './weapon-targeting.mjs';
import {fighterFlightStatus,resolveFighterVolleys} from './centauri-combat-data.mjs';
import {fighterOperationalStats} from './fighter-support.mjs';
import {shuttleDefence,shuttleDamageState,applyShuttleVolleys,applyShuttleDamageState} from './flyer-shuttle.mjs';
import {stampFighterDamage} from './fighter-combat.mjs';
import {scopedDice} from './dice.mjs';
const fail=m=>{throw new RangeError(m);};
const record=(s,type,details)=>s.journal.push({turn:s.turn,phase:s.phase,type,...details});
const trial=x=>x.private_state.trial;
const craft=(s,id)=>[...(s.fighterFlights??[]),...(s.shuttles??[])].find(x=>x.id===id);
const slots=x=>x.kind==='fighter-flight'?fighterFlightStatus(x).activeSlots:['craft'];
export function queuePulsarAttack(s,target,{hullFor=hullProfile}={}){
 if(s.phase!=='movement'||!target||target.status!=='deployed'||s.pulsarPending||!['fighter-flight','shuttle','combat-flyer'].includes(target.kind))return false;
 for(const source of s.ships){
  if(source.withdrawn||source.owner_id===target.owner_id||!npcAttackAllowed(s,source.owner_id,target.owner_id))continue;
  const t=trial(source),h=hullFor(t.libraryId),mounts=h.weaponMounts.filter(m=>activeWeaponBehaviourRoute('automatic-proximity-defence',m.weaponId,'ship'));
  if(!mounts.length)continue;
  const c=effectiveCondition(t,s.turn);
  if(c.shipDestroyed||c.commandDisabled||c.powerOff||t.capturedWeaponsLocked)continue;
  for(const mount of mounts){
   if(c.destroyedSystems.includes(mount.id)||t.powerAllocation?.deactivated?.includes(mount.id))continue;
   const key=JSON.stringify([source.id,mount.id]),critical=c.weapons?.[mount.id]??{};
   const o=pulsarOpportunity({source,target,mountId:mount.id,turn:s.turn,ledger:s.pulsarLedgers?.[key],activeSlots:slots(target),stage:'craft-movement',powered:true,rangeLoss:critical.rangeLoss??0,damageLoss:critical.damageLoss??0});
   if(!o)continue;
   const aspect=facingDirections(source,target,{sameHexPrevious:s.approaches?.[source.id]?.[target.id]});
   const p={id:JSON.stringify(['pulsar',s.turn,source.id,mount.id,target.id]),key,opportunity:o,sourceLabel:source.label??source.id,targetLabel:target.label??target.id,selected:o.requiresDefenderSelection?[]:[...o.slots],direction:aspect.requiresChoice?null:aspect.direction,aspects:aspect.choices??['forward','aft','port','starboard'],hitSlots:[]};
   s.pulsarPending=p;prepareRoll(p);record(s,'pulsar_attack_required',{id:p.id,sourceId:o.sourceId,targetId:o.targetId,mountId:o.mountId,count:o.count});return true;
  }
 }
 return false;
}
function prepareRoll(p){
 const o=p.opportunity;
 if(p.selected.length<o.count){p.stage='select';p.actorId=o.defenderId;p.choices=o.slots.filter(x=>!p.selected.includes(x));}
 else if(!p.direction){p.stage='aspect';p.actorId=o.defenderId;p.choices=p.aspects;}
 else {p.stage='roll';p.actorId=o.actorId;p.choices=[];}
}
function prepareDamage(s,p,target){
 const o=p.opportunity,r=p.result;
 if(p.hitSlots.length<r.hits){
  p.stage='hit';p.actorId=o.defenderId;p.choices=p.selected.filter(x=>!p.hitSlots.includes(x));return;
 }
 let trace=[];
 if(target.kind==='fighter-flight'){
  let next=structuredClone(target);
  for(const slot of p.hitSlots){const r=resolveFighterVolleys(next,{slot,direction:p.direction,volleys:[p.result.damagePerHit],shieldStrength:fighterShieldStrength(target),weaponCategory:'particle',weaponOrigin:'younger-race',turn:s.turn,attackId:p.id});next=r.flight;trace.push(...r.results);}
  Object.assign(target,stampFighterDamage(target,next,s.turn));
 }else if(r.hits){const result=applyShuttleVolleys(target,shuttleDamageState(target),{damage:r.damagePerHit});applyShuttleDamageState(target,result.state,s.turn);trace=result.trace;}
 p.trace=trace;p.stage='result';p.actorId=o.actorId;p.choices=[];
 record(s,'pulsar_attack_resolved',{id:p.id,sourceId:o.sourceId,targetId:o.targetId,mountId:o.mountId,roll:r.roll,targetNumber:r.targetNumber,hits:r.hits,hitSlots:p.hitSlots,trace});
}
export function advancePulsarAttack(s,playerId,command,die,options={}){
 const p=s.pulsarPending;
 if(!p||p.actorId!==playerId||command.type!=='pulsar-action'||command.id!==p.id||command.stage!==p.stage)fail('This Pulsar Mine prompt has changed');
 const o=p.opportunity,target=craft(s,o.targetId);if(!target)fail('Missing Pulsar Mine target');
 if(p.stage==='result'){s.pulsarPending=null;return queuePulsarAttack(s,target,options);}
 if(['select','aspect','hit'].includes(p.stage)&&!p.choices.includes(command.value))fail('Choose an eligible Pulsar Mine option');
 if(p.stage==='select'){p.selected.push(command.value);prepareRoll(p);}
 else if(p.stage==='aspect'){p.direction=command.value;prepareRoll(p);}
 else if(p.stage==='roll'){
  const defence=(target.kind==='fighter-flight'?fighterOperationalStats(target).defence:shuttleDefence(target)??{forward:8,aft:8,port:10,starboard:10})[p.direction];
  p.result=resolvePulsarOpportunity({opportunity:o,selectedSlots:p.selected,defence:Math.max(0,defence-fighterShieldStrength(target)),die:scopedDice(die,{actorId:o.actorId,unitId:o.sourceId,targetId:o.targetId,attackId:p.id,label:'Pulsar Mine Attack'})});
  (s.pulsarLedgers??={})[p.key]=p.result.ledger;
  if(p.result.hits===p.selected.length)p.hitSlots=[...p.selected];
  prepareDamage(s,p,target);
 }else if(p.stage==='hit'){p.hitSlots.push(command.value);prepareDamage(s,p,target);}
 else fail('Unknown Pulsar Mine stage');
 return true;
}
export function pulsarBattleView(s){
 const p=s.pulsarPending;if(!p)return null;
 return {id:p.id,stage:p.stage,actorId:p.actorId,sourceLabel:p.sourceLabel,targetLabel:p.targetLabel,choices:p.choices,count:p.opportunity.count,selected:p.selected,hitSlots:p.hitSlots,direction:p.direction,result:p.result??null,trace:p.trace??[]};
}

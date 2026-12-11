import {fighterTendrilChoice} from './shadow-fighter-bombs.mjs';
// One pulse = one independent armour deduction. No dice or player choices
// are invented here. The same reducer is used by prompts and replay.
import {fighterFlightStatus,resolveFighterVolleys} from './centauri-combat-data.mjs';
import {applyShuttleVolleys} from './flyer-shuttle.mjs';
const fail=m=>{throw new RangeError(m)};
export function pulseAllocationOptions({stack,units,states}){
 if(!stack||!Array.isArray(stack.eligibleIds)||!Array.isArray(stack.candidates))fail('Missing verified pulse stack');
 return stack.eligibleIds.flatMap(id=>{
  const unit=units.find(x=>x.id===id),state=states[id],candidate=stack.candidates.find(x=>x.targetId===id);
  if(!unit||!state||!candidate||unit.owner_id!==stack.defenderId||!['forward','aft','port','starboard'].includes(candidate.direction))fail('Invalid immutable pulse target');
  if(state.shipDestroyed)return [];
  if(unit.kind==='fighter-flight')return fighterFlightStatus(state).activeSlots.map(slot=>({key:JSON.stringify([id,slot]),targetId:id,slot,label:unit.label+' · Fighter '+slot}));
  if(unit.kind!=='shuttle'&&unit.kind!=='combat-flyer')fail('Pulse allocation requires small craft');
  return [{key:JSON.stringify([id]),targetId:id,label:unit.label??id}];
 });
}
// Recompute from the immutable input and the persisted prefix. A target
// destroyed by one pulse is not offered for any subsequent pulse.
export function replayPulseAllocation({stack,units,states,damage,assignments=[],shadowTendrils=null,playerId,turn=null,attackId=null,weaponOrigin=null}){
 if(playerId!==stack.defenderId)fail('Only the defender allocates pulses');
 if(!damage?.pulse||!Array.isArray(damage.pulseVolleys)||damage.pulseVolleys.length!==damage.pulseCount||damage.pulseVolleys.some(n=>!Number.isSafeInteger(n)||n<0)||!Array.isArray(assignments)||assignments.length>damage.pulseCount)fail('Invalid pulse count or allocation journal');
 if(shadowTendrils!==null&&(!shadowTendrils||typeof shadowTendrils!=='object'||Array.isArray(shadowTendrils)||Object.keys(shadowTendrils).some(k=>!/^\d+$/.test(k)||Number(k)>=assignments.length||String(Number(k))!==k)))fail('Invalid pulse tendril journal');
 const next={...states},trace=[];
 for(let i=0;i<damage.pulseVolleys.length;i++){
  const choices=pulseAllocationOptions({stack,units,states:next}),amount=damage.pulseVolleys[i];
  if(!choices.length){
   if(assignments.length>i)fail('Pulse assignment after all selected craft destroyed');
   for(let j=i;j<damage.pulseVolleys.length;j++)trace.push({pulse:j+1,rawDamage:damage.pulseVolleys[j],discarded:true});
   return {states:next,trace,complete:true,pending:null};
  }
  if(i>=assignments.length)return {states:next,trace,complete:false,pending:{index:i+1,total:damage.pulseCount,amount,actorId:stack.defenderId,choices}};
  const choice=choices.find(x=>x.key===assignments[i]);
  if(!choice)fail('Choose a surviving selected craft or fighter slot');
  const unit=units.find(x=>x.id===choice.targetId),state=next[choice.targetId],candidate=stack.candidates.find(x=>x.targetId===choice.targetId),direction=candidate.direction;
  if(unit.kind==='fighter-flight'){
   const r=resolveFighterVolleys(state,{slot:choice.slot,direction,volleys:[amount],plasma:!!damage.plasma,matter:!!damage.matter,shieldStrength:candidate.shield?.absorptionDisabled?0:candidate.shield?.strength??0,weaponCategory:damage.weaponCategory??null,weaponOrigin,turn,attackId,requireShadowTendrilChoice:shadowTendrils!==null,shadowTendrilChoices:shadowTendrils!==null&&Object.hasOwn(shadowTendrils,i)?[fighterTendrilChoice(shadowTendrils[i])]:null});
   if(r.requiresChoice)return {states:next,trace,complete:false,pending:{kind:'fighterTendril',index:i+1,total:damage.pulseCount,amount:r.netDamage,actorId:stack.defenderId,choices:r.choices.map(key=>({key,label:key==='damage'?'Accept Physical Damage':'Tendril '+(Number(key.slice(8))+1)}))}};
   next[unit.id]=r.flight;trace.push(...r.results.map(x=>({...x,targetId:unit.id,pulse:i+1,direction})));
  }else{
   const r=applyShuttleVolleys(unit,state,{...damage,pulseVolleys:[amount]});
   next[unit.id]=r.state;trace.push(...r.trace.map(x=>({...x,targetId:unit.id,pulse:i+1,direction,rawDamage:amount})));
  }
 }
 return {states:next,trace,complete:true,pending:null};
}

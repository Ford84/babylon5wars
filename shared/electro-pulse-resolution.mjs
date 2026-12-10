import {hullProfile} from './hull-registry.mjs';
import {weaponTechnologyOrigin} from './first-one-technology.mjs';
import {advancedEMImmune} from './advanced-armour.mjs';
// Compendium Electro-Pulse Gun; Kitchen Sink 8.6.1 and 7.4.5.
// Serializable server-side subprocedure. Only the firing player chooses a
// surviving fighter after normal ship fire; no damage or premature dropout.
import {fighterFlightData,fighterFlightStatus} from './centauri-combat-data.mjs';
import {electroPulseTargetEligible,resolveElectroPulseEffect} from './weapons/electro-pulse-gun.mjs';
const fail=m=>{throw new RangeError(m)};
const id=x=>typeof x==='string'&&x.length>0;
const validTurn=t=>Number.isSafeInteger(t)&&t>0;
const protectedFlight=(f,origin='younger-race')=>f?.kind==='fighter-flight'&&advancedEMImmune(fighterFlightData(f.flightType),null,{technologyOrigin:origin});
export function electroPulseWeaponOrigin(source,attack){
 const h=hullProfile(source?.public_state?.libraryId??source?.private_state?.trial?.libraryId),mount=h?.weaponMounts?.find(m=>m.id===attack?.mountId),weapon=h?.weapons?.find(w=>w.id===mount?.weaponId);
 return weaponTechnologyOrigin(weapon,h);
}
function flightTarget(f){return {kind:'fighter',superHeavy:/super[- ]heavy/i.test(fighterFlightData(f.flightType).class),status:f.status==='deployed'?'active':'inactive'};}
export function beginElectroPulseQueue(turn,shots){
 if(!validTurn(turn)||!Array.isArray(shots)||new Set(shots.map(s=>s.attackId)).size!==shots.length||shots.some(s=>!id(s.attackId)||!id(s.actorId)||!id(s.targetId)||!Number.isSafeInteger(s.targetNumber)||!Number.isSafeInteger(s.damageReducedCriticals??0)||(s.damageReducedCriticals??0)<0))fail('Invalid committed EP attacks');
 return {turn,index:0,shots:structuredClone(shots),selected:null,effects:[],results:[],applied:false};
}
function candidates(queue,flight,origin='younger-race'){
 if(!flight||flight.kind!=='fighter-flight'||protectedFlight(flight,origin)||!electroPulseTargetEligible(flightTarget(flight)))return [];
 return fighterFlightStatus(flight).activeSlots.filter(slot=>!queue.effects.some(e=>e.targetId===flight.id&&e.slot===slot));
}
export function electroPulsePrompt(queue,flights,shuttles=[]){
 const shot=queue.shots[queue.index];if(!shot)return null;
 const flight=flights.find(f=>f.id===shot.targetId),shuttle=shuttles.find(x=>x.id===shot.targetId);
 const slots=flight&&flight.owner_id!==shot.actorId?candidates(queue,flight,shot.weaponOrigin):[];
 const craft=shuttle&&shuttle.owner_id!==shot.actorId&&shuttle.kind==='shuttle'&&shuttle.status==='deployed'&&!queue.effects.some(e=>e.targetId===shuttle.id);
 if(!slots.length&&!craft)return {actorId:shot.actorId,attackId:shot.attackId,targetId:shot.targetId,stage:'no-target',slots:[]};
 return {actorId:shot.actorId,attackId:shot.attackId,targetId:shot.targetId,stage:queue.selected?'roll':craft?'roll':'choose',slots,...(craft?{shuttle:true}:{}),targetNumber:shot.targetNumber};
}
export function advanceElectroPulseQueue(queue,{playerId,attackId,slot,roll,criticalRoll},flights,shuttles=[]){
 if(queue.applied)fail('EP queue already applied');
 const p=electroPulsePrompt(queue,flights,shuttles),q=structuredClone(queue);
 if(!p||p.actorId!==playerId||p.attackId!==attackId)fail('EP prompt or actor changed');
 const shot=q.shots[q.index];
 if(p.stage==='choose'){
  if(!p.slots.includes(slot)||roll!==undefined||criticalRoll!==undefined)fail('Choose surviving fighter before roll');
  q.selected={slot};return q;
 }
 if(p.stage==='no-target'){if(slot!==undefined||roll!==undefined||criticalRoll!==undefined)fail('No eligible target');q.results.push({attackId,skipped:true});}
 else{
  if(!p.shuttle&&!p.slots.includes(q.selected?.slot))fail('Selected fighter no longer eligible');
  if(slot!==undefined||!Number.isInteger(roll)||roll<1||roll>20)fail('Invalid EP attack roll');
  const hit=roll<=shot.targetNumber,critical=shot.damageReducedCriticals??0;
  if((!hit||!critical)&&criticalRoll!==undefined)fail('Unexpected EP effect roll');
  const effect=resolveElectroPulseEffect({target:{kind:p.shuttle?'shuttle':'fighter'},hit,damageReducedCriticals:critical,criticalRoll});
  const result={attackId,targetId:shot.targetId,...(p.shuttle?{}:{slot:q.selected.slot}),roll,hit,...(criticalRoll===undefined?{}:{criticalRoll}),...effect};
  q.results.push(result);if(effect.effect)q.effects.push({attackId,targetId:shot.targetId,...(p.shuttle?{}:{slot:q.selected.slot}),...(shot.weaponOrigin==='first-one'?{weaponOrigin:'first-one'}:{})});
 }
 q.selected=null;q.index++;return q;
}
// Apply only at the end of the combat turn. Craft can still fire until then.
// Destruction or ordinary dropout in intervening tiers takes precedence.
export function finishElectroPulseQueue(queue,turn,flights,shuttles=[]){
 if(queue.turn!==turn||queue.index!==queue.shots.length)fail('EP resolution incomplete or wrong turn');
 const q=structuredClone(queue),f=structuredClone(flights),s=structuredClone(shuttles),events=[];
 if(q.applied)return {queue:q,flights:f,shuttles:s,events};
 for(const e of q.effects){
  if(e.slot!==undefined){const flight=f.find(x=>x.id===e.targetId),x=flight?.fighters.find(y=>y.slot===e.slot);
   if(!flight||!candidates({effects:[]},flight,e.weaponOrigin).includes(e.slot)||!x)continue;
   x.droppedOut=true;x.lastDropoutTurn=turn;if(!fighterFlightStatus(flight).activeCount)flight.status='dropped-out';
  }else{const craft=s.find(x=>x.id===e.targetId);if(!craft||craft.status!=='deployed')continue;craft.status='dropped-out';craft.lastDropoutTurn=turn;}
  events.push({...e,turn,damage:0});
 }
 q.applied=true;return {queue:q,flights:f,shuttles:s,events};
}

// Adapter for authoritative guided ship-fire journal; no physical damage.
export function electroPulseUnitEligible(target){
 if(target?.kind==='fighter-flight')return electroPulseTargetEligible(flightTarget(target))&&fighterFlightStatus(target).activeCount>0;
 return target?.kind==='shuttle'&&target.status==='deployed'&&!target.podAttachment;
}
export function electroPulseCandidates(target,state,effects=[],origin='younger-race'){
 if(!target||!state)return [];
 if(target.kind==='fighter-flight')return candidates({effects},state,origin);
 if(!electroPulseUnitEligible(target)||state.shipDestroyed||effects.some(e=>e.targetId===target.id))return [];
 return ['shuttle'];
}
export function electroPulseCriticalCount(source,mountId){
 const loss=source.private_state?.trial?.condition?.effects?.weapons?.[mountId]?.damageLoss??0;
 if(!Number.isSafeInteger(loss)||loss<0||loss%2)fail('Invalid EP damage critical history');
 return loss/2;
}
export function replayElectroPulseHit({source,target,state,attack,journal,effects=[]}){
 const origin=electroPulseWeaponOrigin(source,attack),slots=electroPulseCandidates(target,state,effects,origin);
 if(!slots.length){if(journal.epSlot!==undefined||journal.epCriticalRoll!==undefined||journal.epSkipped!==true)fail('Invalid exhausted EP target journal');return {attackId:attack.id,skipped:true,damage:0};}
 if(journal.epSkipped||target.kind==='fighter-flight'&&!slots.includes(journal.epSlot)||target.kind==='shuttle'&&journal.epSlot!==undefined)fail('Invalid EP individual target journal');
 const count=electroPulseCriticalCount(source,attack.mountId);
 if(!count&&journal.epCriticalRoll!==undefined)fail('Unexpected EP critical roll');
 const result=resolveElectroPulseEffect({target:{kind:target.kind==='fighter-flight'?'fighter':'shuttle'},hit:true,damageReducedCriticals:count,criticalRoll:journal.epCriticalRoll});
 return {attackId:attack.id,targetId:target.id,...(target.kind==='fighter-flight'?{slot:journal.epSlot}:{}),...(origin==='first-one'?{weaponOrigin:origin}:{}),...result};
}
export function applyBattleElectroPulseDropouts(s,record){
 const q=s.electroPulseDropouts;
 if(!q||q.turn!==s.turn||q.applied)return;
 const r=finishElectroPulseQueue(q,s.turn,s.fighterFlights??[],s.shuttles??[]);
 s.electroPulseDropouts=r.queue;s.fighterFlights=r.flights;s.shuttles=r.shuttles;
 for(const e of r.events)record(s,'electro_pulse_dropout',e);
}

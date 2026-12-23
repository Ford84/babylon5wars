import {settleShadowCampaignBombs} from './campaign-shadow-bombs.mjs';
import {settleCampaignPulse} from './campaign-progression.mjs';
import {check,copy,integer,validateCampaign,canonical} from './campaign-state.mjs';
import {captureCampaignCondition,validateCarryover} from './campaign-condition.mjs';
import {refreshContacts} from './campaign-intelligence.mjs';
const sorted=xs=>[...xs].sort((a,b)=>a.id.localeCompare(b.id));
const same=(a,b)=>a?.kind==='system'&&b?.kind==='system'&&a.systemId===b.systemId&&a.hexId===b.hexId;
const trial=x=>x.private_state.trial;
export const encountersResolved=s=>(s.movement?.encounters??[]).every(e=>['declined','resolved'].includes(e.status));
export function adjacentRetreatHexes(s,l){
 const hexes=s.systems.find(x=>x.id===l.systemId)?.hexes??[],h=hexes.find(x=>x.id===l.hexId);
 return h?hexes.filter(x=>{const q=x.q-h.q,r=x.r-h.r;return Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r))===1;}).map(x=>x.id):[];
}
// Aftermath is derived only from an authoritative finished snapshot; no
// player chooses casualties, winner, damage or replacement stock.
export function reduceAftermath(s,handoff,actor,rules){
 validateCampaign(s);
 const link=s.battleLinks.find(b=>b.gameId===handoff.gameId&&b.unitMap.some(m=>m.ownerId===actor));
 check(link,'Battle not found');
 if(link.status==='resolved'){check(link.battleRevision===handoff.battleRevision,'Battle revision changed');return;}
 const e=s.movement?.encounters.find(x=>x.id===link.encounterId);
 check(s.status==='awaiting-battle'&&e?.status==='battle-active'&&e.battleId===link.gameId,'No active campaign encounter');
 check(integer(handoff.battleRevision,1)&&canonical(handoff.unitMap)===canonical(link.unitMap),'Invalid handoff mapping');
 const b=copy(handoff.state),owners=new Set(link.unitMap.map(m=>m.ownerId));
 check(b.status==='finished'&&integer(b.turn,1)&&(handoff.winner===null||owners.has(handoff.winner))&&(b.winner??null)===handoff.winner,'Invalid finished result');
 const shadowCraft=settleShadowCampaignBombs(b,s.pulse,handoff.winner);
 const shipMap=link.unitMap.filter(m=>m.kind!=='fighter'),fighterMap=link.unitMap.filter(m=>m.kind==='fighter');
 check(Array.isArray(b.ships)&&b.ships.length===shipMap.length&&new Set(b.ships.map(x=>x.id)).size===b.ships.length,'Unexpected tactical roster');
 const entries=shipMap.map(m=>{
  const u=s.units.find(x=>x.id===m.campaignUnitId),ship=b.ships.find(x=>x.id===m.battleUnitId);
  check(u&&ship&&u.ownerId===m.ownerId&&u.taskForceId===m.taskForceId&&owners.has(ship.owner_id)&&trial(ship).libraryId===u.catalogId&&(trial(ship).shipDataRevision??null)===u.dataRevision,'Tactical hull or ownership mismatch');
  return {m,u,ship,destroyed:rules.destroyed(ship,b.turn)};
 });
 const fighterEntries=fighterMap.map(m=>{const u=s.units.find(x=>x.id===m.campaignUnitId),flight=(b.fighterFlights??[]).find(f=>f.id===m.battleUnitId);check(u?.kind==='fighter'&&u.ownerId===m.ownerId&&u.taskForceId===m.taskForceId&&flight?.campaignIndependent===true&&typeof rules.fighterAftermath==='function','Invalid independent flight handoff');const next=rules.fighterAftermath(u,flight,handoff.winner);return {m,u,flight,next};});
 // Independent deployed/escaped flights remain their own strategic units.
 // Landed flights instead enter the ordinary carrier recovery path.
 b.fighterFlights=(b.fighterFlights??[]).flatMap(f=>{
  if(!f.campaignIndependent||f.status==='aboard')return [f];
  const entry=fighterEntries.find(x=>x.flight.id===f.id);
  // Active independent survivors remain on the strategic map. Only the
  // remaining dropped-out airframes enter ordinary field/escape recovery.
  const kept=new Set(entry?.next?.condition.flight.fighters.map(x=>x.slot)??[]);
  const remaining=f.fighters.filter(x=>!kept.has(x.slot));
  return remaining.length?[{...f,fighters:remaining}]:[];
 });
 const surviving=entries.filter(x=>!x.destroyed);
 const craft=[...shadowCraft,...rules.settleCraft(b,surviving.map(x=>x.ship),handoff.winner)];
 const outcomes=[];
 const fleets=s.taskForces.filter(f=>link.taskForceIds.includes(f.id));
 // Compute all conditions before publishing any roster changes.
 for(const x of entries){
  const {u,ship,m}=x,ownerId=ship.owner_id;
  const o={campaignUnitId:u.id,originalOwnerId:m.ownerId,ownerId,catalogId:u.catalogId,taskForceId:m.taskForceId,disposition:x.destroyed?'destroyed':ownerId!==m.ownerId?'captured':ship.withdrawn?'withdrawn':'survived'};
  if(x.destroyed){outcomes.push(o);continue;}
  // Expire target-specific tactical locks at the scenario boundary; the
  // permanent critical modifiers stay in the canonical damage/effects.
  const t=trial(ship);if(t.condition.effects.ewLock)delete t.condition.effects.ewLock;
  for(const c of Object.values(t.condition.effects.commandSystems??{}))if(c.ewLock)delete c.ewLock;
  const p=validateCarryover(captureCampaignCondition(b,ship),u);
  const target=ownerId===m.ownerId?fleets.find(f=>f.id===m.taskForceId):sorted(fleets.filter(f=>f.ownerId===ownerId&&!f.fighterOnly))[0];
  check(target,'Captured ship has no receiving task force');
  const next={...u,ownerId,taskForceId:target.id,condition:p};
  delete next.structuralSeed;
  const loser=handoff.winner===null||ownerId!==handoff.winner;
  if(loser&&(!rules.movementCapability(next).mobile||!adjacentRetreatHexes(s,e.location).length)){
   o.disposition='abandoned';o.condition=p;o.location=copy(e.location);
   // A surviving, mobile-class derelict is not a destroyed wreck. Where
   // strategic logistics are configured, preserve its exact finite condition
   // in the existing tow/recommission ledger rather than discard it.
   if(s.logistics&&!rules.stationaryHull?.(u.catalogId)&&!p.condition.damage.shadowBombs){
    s.logistics.losses.push({id:'loss-'+s.pulse+'-'+s.logistics.losses.length,unitId:u.id,ownerId,pulse:s.pulse,location:copy(e.location),disposition:'derelict',cause:'battle',encounterId:e.id,unit:copy(next),recoveryStatus:'unclaimed'});
   }
  }else{x.next=next;o.resultTaskForceId=target.id;}
  outcomes.push(o);
 }
 for(const x of fighterEntries){const {m,u,flight}=x;const embarked=b.fighterFlights.some(f=>(f.id===flight.id||f.id.startsWith(flight.id+'-aftermath-'))&&f.status==='aboard'&&f.fighters.length>0);const stranded=x.next&&(handoff.winner===null||u.ownerId!==handoff.winner)&&!adjacentRetreatHexes(s,e.location).length;const disposition=stranded?'abandoned':x.next?(flight.status==='escaped'?'withdrawn':'survived'):embarked?'embarked':flight.capturedBy||flight.status==='captured'?'captured':'destroyed';if(stranded)delete x.next;outcomes.push({campaignUnitId:u.id,originalOwnerId:m.ownerId,ownerId:m.ownerId,catalogId:u.catalogId,taskForceId:m.taskForceId,disposition,...(x.next?{resultTaskForceId:m.taskForceId}:{})});}
 const involved=new Set([...entries,...fighterEntries].map(x=>x.u.id));
 s.units=s.units.filter(u=>!involved.has(u.id)).concat([...entries,...fighterEntries].filter(x=>x.next).map(x=>x.next));
 for(const f of fleets){
  if(!s.units.some(u=>u.taskForceId===f.id))continue;
  check(same(f.location,e.location),'Encounter fleet moved before aftermath');
  if(handoff.winner===null||f.ownerId!==handoff.winner){
   f.retreat={encounterId:e.id,from:copy(e.location),duePulse:s.pulse+1};f.mission='combat';delete f.silentPulses;
  }else delete f.retreat;
 }
 s.taskForces=s.taskForces.filter(f=>s.units.some(u=>u.taskForceId===f.id));
 // A lost or defeated tow cannot retain custody of a derelict.
 for(const loss of s.logistics?.losses??[])if(loss.recoveryStatus==='towing'){
  const f=s.taskForces.find(f=>f.id===loss.towFleetId&&f.ownerId===loss.custodianId);
  if(!f||f.retreat||!s.units.some(u=>u.taskForceId===f.id&&u.kind==='ship'&&rules.movementCapability(u).mobile)){
   if(f)delete f.towLossId;loss.recoveryStatus='unclaimed';delete loss.towFleetId;delete loss.custodianId;
  }
 }
 for(const q of s.queues.filter(q=>q.kind==='repair'&&q.status==='repairing'))if(!s.units.some(u=>u.id===q.unitId&&u.ownerId===q.ownerId)||q.serviceUnitId&&!s.units.some(u=>u.id===q.serviceUnitId&&u.ownerId===q.ownerId))q.status='cancelled';
 // A removed fleet can remain as an unconfirmed last-known contact only.
 s.orders=s.orders.filter(o=>s.taskForces.some(f=>f.id===o.taskForceId));
 link.status='resolved';link.battleRevision=handoff.battleRevision;link.winner=handoff.winner;link.outcomes=outcomes;link.craft=craft.map(o=>o.disposition==='recovered-awaiting-transport'&&o.flight?{...o,location:copy(e.location)}:o);
 e.status='resolved';
 refreshContacts(s,rules);
 for(const p of owners){
  const own=outcomes.filter(o=>o.originalOwnerId===p||o.ownerId===p);
  s.journal.push({type:'battle-aftermath',audience:[p],message:'Encounter '+e.id+' resolved: '+(handoff.winner===null?'draw':handoff.winner===p?'victory':'defeat')+'; '+own.filter(o=>o.disposition==='destroyed').length+' destroyed, '+own.filter(o=>o.disposition==='abandoned').length+' abandoned.'});
 }
 if(encountersResolved(s)){s.status='active';settleCampaignPulse(s,rules);}
 validateCampaign(s);
}

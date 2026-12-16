import {surpriseRestricted} from './campaign-readiness.mjs';
// Authoritative bridge from client intent into ordinary fire declaration records.
import {modernMountCard,modernProfiles,planVorlonFire,canonicalModernShots,activeLightningCriticals,settleVorlonDefensiveReservations,releaseUnfiredVorlonShots} from './vorlon-modern-weapons.mjs';
import {isCapacitorHull,capacitorCharge,reconcileCapacitors} from './vorlon-power.mjs';
import {hullProfile} from './hull-registry.mjs';
import {checkMountArc,lineOfSight,targetFireControlIndex} from './weapon-targeting.mjs';
import {elintAttackEffects} from './elint.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {attackId} from './weapon-resolution.mjs';
const check=(v,m)=>{if(!v)throw new RangeError(m)};
export function prepareModernFire({ship,ships,trial,turn,orders,ewSnapshot,elintDisruptions}){
 const hull=hullProfile(trial.libraryId),profiles=modernProfiles(hull),condition=effectiveCondition(trial,turn);
 check(isCapacitorHull(hull)&&profiles,'No verified modern Vorlon weapon profile on this hull');
 check(!trial.vorlonFirePlan||trial.vorlonFirePlan.turn!==turn,'Vorlon fire already committed');
 check(Array.isArray(orders),'Specify Vorlon orders');
 if(!orders.length)return {fire:{shots:[]},trial};
 check(!surpriseRestricted(trial,turn)&&!condition.shipDestroyed&&!condition.commandDisabled&&!condition.powerOff&&!trial.capturedWeaponsLocked&&trial.powerAllocation?.turn===turn,'Weapons unavailable or power not committed');
 const eligibleMounts=(mountId,targetId,role)=>{
  const m=hull.weaponMounts.find(x=>x.id===mountId);
  if(!m?.arc?.verified||condition.destroyedSystems.includes(mountId)||trial.powerAllocation?.deactivated?.includes(mountId))return false;
  if(role==='defensive')return true;
  const target=ships.find(x=>x.id===targetId);
  return !!target&&target.owner_id!==ship.owner_id&&!target.withdrawn&&!target.private_state?.trial?.condition?.damage?.shipDestroyed&&checkMountArc({shooter:ship,target,arc:m.arc,sameHexPrevious:ship.sameHexPrevious?.[target.id]??null}).allowed&&lineOfSight({shooter:ship,target,units:ships}).clear;
 };
 const plan=planVorlonFire({hull,trial,turn,orders,profiles,eligibleMounts,criticalEvents:activeLightningCriticals(trial)});
 const shots=canonicalModernShots(ship.id,plan);
 for(const shot of shots.filter(x=>x.role==='offensive')){
  const target=ships.find(x=>x.id===shot.targetId),klass=target.kind==='fighter-flight'?'fighter':target.kind==='shuttle'?'shuttle':hullProfile(target.public_state?.libraryId)?.class;
  check(shot.vorlon.profile.fireControl[targetFireControlIndex(klass)]!==null,'Weapon cannot target this class');
  if(shot.mode==='Piercing'){const ew=elintAttackEffects({shooter:ship,target,units:ships,initial:ewSnapshot??ships,disruptions:elintDisruptions??[],baseDefence:0});check(!['fighter','shuttle'].includes(klass)&&ew.ownOffensive+ew.offensive>=4,'Piercing requires four effective offensive EW and a ship target');}
 }
 return {fire:{shots},trial:{...trial,vorlonPower:plan.ledger,vorlonFirePlan:{turn,shots:plan.shots,settled:false}}};
}
export function settleModernDefence({state,playerId,assignments,ballisticAssignments=[]}){
 const updates=[];
 for(const ship of state.ships.filter(x=>x.owner_id===playerId)){
  const t=ship.private_state.trial,p=t.vorlonFirePlan;
  if(p?.turn!==state.turn||p.settled)continue;
  const all=canonicalModernShots(ship.id,{shots:p.shots});
  const ids=new Set(assignments.filter(x=>x.shipId===ship.id).map(attackId));
  for(const a of ballisticAssignments.filter(x=>x.shipId===ship.id)){const key=attackId(a);check(!ids.has(key),'Defensive shot cannot intercept twice');ids.add(key);}
  const used=all.filter(x=>x.role==='defensive'&&ids.has(attackId(x))).map(x=>x.vorlon.id);
  const settled=settleVorlonDefensiveReservations({...p,ledger:t.vorlonPower},used);
  updates.push([ship,{...t,vorlonPower:settled.ledger,vorlonFirePlan:{...p,settled:true}}]);
 }
 for(const [ship,t] of updates)ship.private_state.trial=t;
}

 // Called only after earlier combat tiers have applied damage and pruned
 // the remaining declarations/assignments. Ballistic defence has already
 // fired, so its spent keys are retained even when the mount is now destroyed.
export function releaseCancelledModernOrders(state,spentBallisticKeys){
 const remainingOffensive=new Set(state.declarations.flatMap(d=>d.fire.shots.filter(x=>x.role==='offensive').map(attackId)));
 const remainingDefence=new Set(state.defences.flatMap(d=>d.defence.assignments.map(attackId)));
 for(const ship of state.ships){
  const t=ship.private_state.trial,p=t.vorlonFirePlan;
  if(p?.turn!==state.turn||!p.settled)continue;
  const hull=hullProfile(t.libraryId),shots=canonicalModernShots(ship.id,{shots:p.shots});
  const ids=shots.filter(x=>!spentBallisticKeys.has(attackId(x))&&(x.role==='offensive'?!remainingOffensive.has(attackId(x)):!remainingDefence.has(attackId(x)))).map(x=>x.vorlon.id);
  ship.private_state.trial=releaseUnfiredVorlonShots(hull,t,state.turn,ids);
 }
}

// Fire phase availability is not conventional arming readiness. A ship may
// reserve an intercept even if its current target is outside the firing arc.
export function modernFireAvailable(ship,turn){
 const t=ship.private_state.trial,h=hullProfile(t.libraryId),p=modernProfiles(h),c=effectiveCondition(t,turn);
 if(surpriseRestricted(t,turn)||!p||t.vorlonPower?.turn!==turn||!t.vorlonPower.recharged||t.vorlonPower.shutdown||c.shipDestroyed||c.commandDisabled||c.powerOff||t.capturedWeaponsLocked)return false;
 const charge=capacitorCharge(reconcileCapacitors(h,t.vorlonPower,t.condition));
 return h.weaponMounts.some(m=>m.arc?.verified&&!c.destroyedSystems.includes(m.id)&&!t.powerAllocation?.deactivated?.includes(m.id)&&charge>=(modernMountCard(h,m)?.powerRequired??Infinity));
}

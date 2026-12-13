import {hasShipTrait} from './ship-traits.mjs';
import {preExistingDamagePlan} from './unreliable-systems.mjs';
import {applyVorchanStandardVolley,vorchanPostTurnStructureLoss} from './vorchan-damage.mjs';
import {rollDie} from './dice.mjs';
// Kitchen Sink §10.14.4, p201. Each physical track is rolled once at
// setup, even when armour absorbs the result. A six guarantees at least
// one point before capacity/overflow. The standard resolver handles
// actual armour, overkill into the owning structure, and section loss.
// No ordinary permanent critical check is caused by this starting damage:
// damage already marked is used by the applicable unreliable checks,
// and by future ordinary criticals when a surviving system is hit again.
export function initialisePreExistingDamage(hull,damage,die=rollDie,context={}){
 if(!hasShipTrait(hull,'pre-existing-damage')||Object.hasOwn(damage,'preExistingDamageRolls'))return {damage,rolls:null};
 if(damage.shipDestroyed)throw new RangeError('Cannot initialise pre-existing damage on a destroyed hull');
 const plan=preExistingDamagePlan(hull,damage,die,context);
 const systems=new Map(hull.scs.systems.map(s=>[s.id,s]));
 const priorCandidates=[...(damage.criticalCandidates??[])];
 let next=structuredClone(damage);
 const rolls=[];
 for(const p of plan){
  const system=systems.get(p.systemId);
  // No attack direction or location dice: the source names the track.
  // Primary systems use a nominal forward aspect only to satisfy the
  // standard volley interface; the linked physical section is authoritative.
  if(next.shipDestroyed){rolls.push({...p,trace:[],unallocated:p.volley,skipped:'ship-destroyed'});continue;}
  const result=applyVorchanStandardVolley({state:next,damage:p.volley,incoming:system.section==='primary'?'forward':system.section,linkedLocation:{section:system.section,token:system.id,systemId:system.id,candidates:[system.id]}});
  if(result.requiresChoice)throw new RangeError('Pre-existing damage requires exact physical track '+system.id);
  next=result.state;rolls.push({...p,trace:result.trace,unallocated:result.unallocated});
 }
 // Scenario starts after the accumulated damage has been resolved, so
 // already-lost sections are unavailable immediately, not at turn-one end.
 next=vorchanPostTurnStructureLoss(next);
 next.sectionsLost=[...new Set([...(next.sectionsLost??[]),...next.destroyedSections])];
 // Do not clear any independently pending criticals passed by a caller.
 next.criticalCandidates=priorCandidates;
 next.preExistingDamageRolls=rolls;
 return {damage:next,rolls};
}

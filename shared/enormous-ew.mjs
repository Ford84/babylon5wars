import {npcAttackAllowed} from './battle-ai-scenario.mjs';
// Compendium PDF p115 / Kitchen Sink 9.3 — optional offensive EW
// redirection to an intervening enemy enormous unit after movement.
import {lineOfSight} from './weapon-targeting.mjs';
import {activeSmallCraft} from './small-craft-state.mjs';
import {effectiveCondition} from './ship-condition.mjs';
const trial=u=>u.private_state?.trial;
const alive=(u,t)=>!u.withdrawn&&(trial(u)?!effectiveCondition(trial(u),t).shipDestroyed:u.status==='deployed');
const key=u=>u.kind==='shuttle'?u.carrierId+'-shuttle-flight':u.id;
export function enormousEWOptions(s,ownerId=null){
 const units=[...s.ships,...activeSmallCraft(s)].filter(u=>alive(u,s.turn));
 return s.ships.filter(u=>alive(u,s.turn)&&(!ownerId||u.owner_id===ownerId)&&!s.locks?.[u.owner_id]).flatMap(ship=>{
  const a=trial(ship).ewAllocation;
  if(a?.turn!==s.turn)return [];
  return Object.entries(a.offensive??{}).flatMap(([from,points])=>{
   if(!Number.isSafeInteger(points)||points<=0)return [];
   const targets=units.filter(u=>key(u)===from&&u.owner_id!==ship.owner_id&&npcAttackAllowed(s,ship.owner_id,u.owner_id));
   if(!targets.length)return [];
   const blockers=targets.map(t=>lineOfSight({shooter:ship,target:t,units}).blockedBy?.unitId);
   if(!blockers[0]||blockers.some(id=>id!==blockers[0]))return [];
   const target=units.find(u=>u.id===blockers[0]&&u.owner_id!==ship.owner_id&&npcAttackAllowed(s,ship.owner_id,u.owner_id));
   if(!target)return [];
   return [{shipId:ship.id,shipLabel:ship.label,ownerId:ship.owner_id,from,fromLabel:targets[0].label,to:target.id,toLabel:target.label,points}];
  });
 });
}
export const enormousEWActors=s=>[...new Set(enormousEWOptions(s).map(o=>o.ownerId))];
export function commitEnormousEW(s,ownerId,redirects){
 const options=enormousEWOptions(s,ownerId),seen=new Set(),chosen=[];
 if(!Array.isArray(redirects)||redirects.length>options.length||!options.length)throw new RangeError('Invalid enormous-unit EW redirection');
 for(const x of redirects){
  const o=options.find(o=>o.shipId===x.shipId&&o.from===x.from&&o.to===x.to),k=JSON.stringify([x.shipId,x.from]);
  if(!o||seen.has(k))throw new RangeError('Only the intervening enemy enormous unit is eligible');
  seen.add(k);chosen.push(o);
 }
 for(const o of chosen){
  const ship=s.ships.find(u=>u.id===o.shipId),a=trial(ship).ewAllocation;
  delete a.offensive[o.from];a.offensive[o.to]=(a.offensive[o.to]??0)+o.points;
  // ELINT disruption follows the redirected allocation; redirection must
  // never restore removed points or duplicate a sensor allocation.
  for(const d of s.elintDisruptions??[])if(d.targetId===o.shipId&&d.removed?.[o.from]){
   d.removed[o.to]=(d.removed[o.to]??0)+d.removed[o.from];delete d.removed[o.from];
  }
  s.journal.push({turn:s.turn,phase:s.phase,type:'enormous_ew_redirected',...o});
 }
 s.locks[ownerId]=true;
}

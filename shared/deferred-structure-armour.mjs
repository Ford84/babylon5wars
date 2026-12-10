// Compendium: Molecular Disruptor; Kitchen Sink §§8.5.2, 10.18.1.
// One pending loss per successful shot, never one per rake or system hit.
import {hullProfile,hullSystems} from './hull-registry.mjs';
import {hasFirstOneCapability,isFirstOneWeapon} from './first-one-technology.mjs';
const directions=['forward','aft','port','starboard'];
const side=direction=>direction==='port'||direction==='starboard';
const advanced=h=>hasFirstOneCapability(h,'advancedArmour');
// Historical noncanonical advancedRace aliases remain supported when the card
// has no reviewed origin. Explicit weapon origins always override platform aliases.
const advancedWeapon=(weapon,h)=>isFirstOneWeapon(weapon,h)||(!h?.firstOne&&!h?.hybridTechnology&&weapon?.technologyOrigin===undefined&&weapon?.weaponOrigin===undefined&&weapon?.technology?.origin===undefined&&(h?.advancedRace===true||h?.specialRules?.advancedRace===true));
export function facingStructure(h,incoming,relative,sideChoice){
 if(!h||!directions.includes(incoming))throw new RangeError('Invalid facing structure aspect');
 const systems=h.scs.systems,has=id=>systems.some(x=>x.id===id&&x.kind==='structure');
 if(has(incoming+'_structure'))return incoming+'_structure';
 if(side(incoming)&&has('forward_structure')&&has('aft_structure')){
  const section=Number.isFinite(relative)&&Math.abs(relative-90)>1e-8&&Math.abs(relative-270)>1e-8?(relative<90||relative>270?'forward':'aft'):sideChoice;
  if(!['forward','aft'].includes(section))throw new RangeError('Missing facing structure choice for broadside heavy combat ship');
  return section+'_structure';
 }
 if(has('primary_structure'))return 'primary_structure';
 throw new RangeError('No facing structure on '+h.id);
}
export function queueStructureArmourLoss(state,{weapon,attackId,targetHull,sourceHull,incoming,relative,sideChoice,hit=true}){
 if(!hit||weapon?.behaviour?.deferredStructureArmourReduction!==true||!targetHull||state.shipDestroyed||advanced(targetHull)&&!advancedWeapon(weapon,sourceHull))return state;
 if(typeof attackId!=='string'||!attackId)throw new RangeError('Missing armour-loss attack ID');
 const systemId=facingStructure(targetHull,incoming,relative,sideChoice);
 const next=structuredClone(state),pending=next.pendingStructureArmourLoss??=[];
 if(!pending.some(x=>x.attackId===attackId))pending.push({attackId,systemId,amount:1});
 return next;
}
// Use normal armourLoss consumed by every damage resolver; pending data is never
// used by weapons fire. The queue is consumed once, even if no critical dice.
export function applyDeferredStructureArmourLoss(state,hull=hullProfile(state.libraryId)){
 const next=structuredClone(state),events=[],systems=new Map((hull?.scs.systems??hullSystems(state.libraryId)).map(x=>[x.id,x]));
 for(const entry of next.pendingStructureArmourLoss??[]){
  const system=systems.get(entry.systemId);
  if(!system||system.kind!=='structure'||entry.amount!==1)throw new RangeError('Invalid pending structure armour loss');
  if(next.shipDestroyed||next.tracks[system.id]?.marked>=system.boxes)continue;
  const before=Math.max(0,system.armour-(next.armourLoss?.[system.id]??0)),lost=Math.min(before,entry.amount);
  if(lost){next.armourLoss??={};next.armourLoss[system.id]=(next.armourLoss[system.id]??0)+lost;}
  events.push({attackId:entry.attackId,systemId:system.id,armourBefore:before,armourLost:lost,armourAfter:before-lost});
 }
 delete next.pendingStructureArmourLoss;
 return {state:next,events};
}

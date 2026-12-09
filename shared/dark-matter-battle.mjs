import {hexDistance} from './phases.mjs';
import {hexInHazard,environmentalResistance} from './terrain-hazards.mjs';
import {darkMatterPing} from './first-one-environment.mjs';
import {hullProfile} from './hull-registry.mjs';
import {activeSmallCraft} from './small-craft-state.mjs';
import {effectiveCondition} from './ship-condition.mjs';

const hazards=s=>(s.scenario?.terrainHazards??[]).filter(h=>h.type==='dark-matter-cloud');
export const hasDarkMatterZones=s=>hazards(s).length>0;
export const inDarkMatter=(s,unit)=>hazards(s).some(h=>hexInHazard(h,unit));
const profile=u=>u?.private_state?.trial?hullProfile(u.private_state.trial.libraryId):u?.stats??u;
const unitClass=u=>u.kind==='fighter-flight'?'fighter':u.kind==='shuttle'?'shuttle':profile(u)?.class??'medium';
const ownerIds=s=>[...new Set(s.ships.map(x=>x.owner_id))];
const contactMap=s=>(s.darkMatterContacts??={});
const setContact=(s,viewer,target,turn,{current=true,source='ping'}={})=>{
 const all=contactMap(s);all[viewer]??={};
 all[viewer][target.id]={q:target.q,r:target.r,unitClass:unitClass(target),lastSeenTurn:turn,current,source};
};
export function darkMatterContact(s,viewer,targetId){return s.darkMatterContacts?.[viewer]?.[targetId]??null;}
export function darkMatterTargetable(s,viewer,target,turn){
 return !inDarkMatter(s,target)||darkMatterContact(s,viewer,target.id)?.current===true&&darkMatterContact(s,viewer,target.id)?.lastSeenTurn===turn;
}
export function darkMatterLockMultiplier(s,viewer,target,turn){
 if(target?.owner_id===viewer||!inDarkMatter(s,target))return 1;
 const contact=darkMatterContact(s,viewer,target.id);if(!contact)return null;
 return Math.max(1,turn-contact.lastSeenTurn+1);
}
export function darkMatterOffensiveCost(s,viewer,offensive,units,turn){
 let cost=0;
 for(const [targetId,points] of Object.entries(offensive??{})){
  const target=units.find(x=>x.id===targetId);
  const multiplier=target?darkMatterLockMultiplier(s,viewer,target,turn):1;
  if(multiplier===null)return null;
  cost+=points*multiplier;
 }
 return cost;
}
export function darkMatterPublicAttack(attack){
 if(!attack?.darkMatterBlind)return attack;
 const {darkMatterBlind,breakdown,targetNumber,aimHex,...publicAttack}=attack;
 return {...publicAttack,targetNumber:null,breakdown:null,aimHex:{...aimHex}};
}
export function darkMatterSnapshotView(s,viewer,snapshot=[]){
 const units=[...s.ships,...activeSmallCraft(s)],byId=new Map(units.map(u=>[u.id,u]));
 return snapshot.flatMap(item=>{const unit=byId.get(item.id);if(!unit||unit.owner_id===viewer||!inDarkMatter(s,unit))return [item];const contact=darkMatterContact(s,viewer,unit.id);return contact?[{id:item.id,kind:item.kind,owner_id:null,q:contact.q,r:contact.r,contactOnly:true,unitClass:contact.unitClass}]:[];});
}
export function darkMatterBallisticViewUnits(s,viewer,units){
 return units.flatMap(unit=>{
  if(unit.owner_id===viewer||!inDarkMatter(s,unit))return [unit];
  const contact=darkMatterContact(s,viewer,unit.id);
  return contact?.current&&contact.lastSeenTurn===s.turn?[{...unit,q:contact.q,r:contact.r,label:`Unidentified ${contact.unitClass}`}]:[];
 });
}
export function darkMatterViewUnit(s,viewer,unit){
 if(unit.owner_id===viewer||!inDarkMatter(s,unit))return unit;
 const contact=darkMatterContact(s,viewer,unit.id);if(!contact)return null;
 return {...unit,q:contact.q,r:contact.r,speed:undefined,facing:undefined,motionFacing:undefined,owner_id:null,status:undefined,label:`Unidentified ${contact.unitClass}`,contactOnly:true,contactType:contact.unitClass,contactAge:Math.max(1,s.turn-contact.lastSeenTurn+1),contactCurrent:contact.current,sameHexPrevious:undefined,private_state:undefined,public_state:{contactOnly:true,unitClass:contact.unitClass}};
}
export function resolveDarkMatterPings(s){
 const fields=hazards(s);if(!fields.length)return [];
 const units=[...s.ships,...activeSmallCraft(s)],pings=[];
 for(const source of s.ships){
  const ew=source.private_state?.trial?.ewAllocation,amount=ew?.turn===s.turn?ew.pingEW??0:0;
  if(!amount||!inDarkMatter(s,source))continue;
  const hull=hullProfile(source.private_state.trial.libraryId),hasJammer=hull?.scs?.systems?.some(x=>x.kind==='jammer')??false;
  const effect=darkMatterPing(hull,{sensorRating:amount,baseRangePerSensor:5,jammerLikeBenefit:hasJammer});
  if(hasJammer&&!effect.jammerBenefitsRemain)source.private_state.trial.darkMatterJammerDisabledTurn=s.turn;
  // The act of pinging discloses the emitter's location to every opponent.
  for(const viewer of ownerIds(s))if(viewer!==source.owner_id)setContact(s,viewer,source,s.turn,{source:'ping-source'});
  for(const target of units){
   if(target.id===source.id||target.owner_id===source.owner_id||!inDarkMatter(s,target))continue;
   const distance=hexDistance(source,target),targetFirstOne=environmentalResistance(profile(target));
   const range=targetFirstOne?effect.revealRange:effect.pingRange;
   if(distance<=range)for(const viewer of ownerIds(s))if(viewer!==target.owner_id)setContact(s,viewer,target,s.turn,{source:'ping'});
  }
  pings.push({shipId:source.id,ownerId:source.owner_id,pingEW:amount,pingRange:effect.pingRange,revealRange:effect.revealRange,jammerBenefitsRemain:effect.jammerBenefitsRemain});
 }
 return pings;
}
export function noteDarkMatterMovement(s,unit,from,to){
 if(!hazards(s).length||from.q===to.q&&from.r===to.r)return;
 const was=inDarkMatter(s,from),now=inDarkMatter(s,to),turn=s.turn;
 if(!was&&now){for(const owner of ownerIds(s))if(owner!==unit.owner_id)setContact(s,owner,{...unit,...from},turn,{current:false,source:'last-known'});return;}
 if(was&&now){for(const owner of ownerIds(s))if(owner!==unit.owner_id){const c=darkMatterContact(s,owner,unit.id);if(c)c.current=false;}return;}
 if(was&&!now){for(const owner of ownerIds(s))if(owner!==unit.owner_id)setContact(s,owner,{...unit,...to},turn,{current:true,source:'cloud-exit'});}
}

// Existing mechanics only; unsupported research entries cannot be composed.
const active=(id,flags)=>Object.freeze({id,status:'implemented',flags:Object.freeze(flags)});
const pending=id=>Object.freeze({id,status:'unsupported'});
export const WEAPON_BEHAVIOURS=Object.freeze(Object.fromEntries([
 active('independent-array',{independentGuns:2,arrayBarrelCritical:true}),
 active('quad-particle-array',{independentGuns:4,arrayBarrelCritical:true}),
 active('variable-charge',{variableCharge:true}),
 active('armour-erosion',{armourErosion:true}),
 active('deferred-structure-armour-reduction',{deferredStructureArmourReduction:true}),
 active('accuracy-damage',{accuracyDamage:true}),
 active('guardian-interception',{guardianInterception:true}),
 ...['repeat-on-hit','sustained-power-exception','combined-fire','overheat','energy-web','automatic-proximity-defence','hybrid-mode','forced-movement','tractor','ballistic-launch','missile-ammunition','proximity-target','exclusive-energy-fire'].map(pending)
].map(b=>[b.id,b])));
export function composeWeaponBehaviours(ids=[]){
 if(!Array.isArray(ids)||new Set(ids).size!==ids.length)throw new RangeError('Invalid weapon behaviours');
 const flags={};
 for(const id of ids){
  if(!Object.hasOwn(WEAPON_BEHAVIOURS,id))throw new RangeError('Unknown weapon behaviour: '+id);
  const b=WEAPON_BEHAVIOURS[id];
  if(b.status!=='implemented')throw new RangeError('Unsupported weapon behaviour: '+id);
  Object.assign(flags,b.flags);
 }
 return flags;
}
export function hasWeaponBehaviour(record,flag){return record?.behaviour?.[flag]===true;}

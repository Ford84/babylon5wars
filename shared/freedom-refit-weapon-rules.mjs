// League-2 Grome Flak Cannon; Kitchen Sink 8.7.5 and 8.7.9.
export function flakIntercept({count,laser=false,friendly=false,distance=0,enemyInArc=true,friendlyInArc=true}){
 if(!enemyInArc || (friendly && (laser || distance>5 || !friendlyInArc))) return 0;
 const n=Math.max(0,Math.trunc(count));
 const rating=(n>0?3:0)+(n>1?2:0)+Math.max(0,n-2);
 return -(laser?Math.floor(rating/2):rating)||0;
}
export function flakFlash(damage,targets){
 if(!Number.isInteger(damage)||damage<0||!Number.isInteger(targets)||targets<1)throw new RangeError('invalid flash');
 return Array.from({length:targets},(_,i)=>({damage:i===0?damage:Math.floor(damage/4),ignoreArmour:true}));
}
export function useFlak(state,turn,mode){
 if(!['defensive','offensive'].includes(mode)||state.destroyed||state.deactivated||state.lastFiredTurn===turn)throw new Error('flak unavailable');
 return {...state,lastFiredTurn:turn,mode};
}
// Raiders, Pirates & Privateers, printed p. 23; Heavy Gunboat SCS.
export const blastProfiles=Object.freeze({
 'light-blast-cannon':Object.freeze({damage:3,maximum:4,penetratingBonus:1,penetratingCost:5,clusterCost:4,defaultCapacity:30}),
 'medium-blast-cannon':Object.freeze({damage:5,maximum:5,penetratingBonus:2,penetratingCost:10,clusterCost:8,defaultCapacity:20}),
 'heavy-blast-cannon':Object.freeze({damage:8,maximum:6,penetratingBonus:4,penetratingCost:20,clusterCost:12,defaultCapacity:null})
});
export const isBlastWeapon=id=>Object.hasOwn(blastProfiles,id);
export const blastAmmoTypes=id=>isBlastWeapon(id)?['basic','penetrating','cluster']:[];
export const blastCapacity=id=>blastProfiles[id]?.defaultCapacity;
export function blastProfile(id){if(!isBlastWeapon(id))throw new RangeError('Unknown blast weapon');return blastProfiles[id];}
export function blastMountCapacity(hull,mount){
 const id=mount?.weaponId;
 if(!isBlastWeapon(id))throw new RangeError('Unknown blast weapon');
 const capacity=hull?.scs?.ammunitionTracks?.[mount.id]?.capacity??blastCapacity(id);
 if(!Number.isSafeInteger(capacity)||capacity<1)throw new RangeError('Invalid blast capacity');
 return capacity;
}
export function initialBlastAmmo(id,capacity=blastCapacity(id)){
 if(!isBlastWeapon(id))throw new RangeError('Unknown blast weapon');
 if(!Number.isSafeInteger(capacity)||capacity<1)throw new RangeError('Invalid blast capacity');
 return {basic:capacity,penetrating:0,cluster:0};
}
const types=['basic','penetrating','cluster'];
export function blastLoad({basic=20,penetrating=0,cluster=0}={},capacity=20){
 const ammo={basic,penetrating,cluster};
 const total=basic+penetrating+cluster;
 if(types.some(t=>!Number.isSafeInteger(ammo[t])||ammo[t]<0)||total>capacity||(penetrating+cluster)*10>total)throw new RangeError('invalid blast ammunition');
 return ammo;
}
export function fireBlast(state,type='basic',weaponId='medium-blast-cannon'){
 const profile=blastProfile(weaponId);
 if(state.destroyed||state.deactivated||!types.includes(type)||!(state.ammo[type]>0))throw new Error('blast unavailable');
 return {state:{...state,ammo:{...state.ammo,[type]:state.ammo[type]-1}},damagePerPulse:profile.damage+(type==='penetrating'?profile.penetratingBonus:0),groupingRange:type==='cluster'?4:5,volleyBonus:type==='cluster'?1:0,maximumPulses:profile.maximum};
}
export function blastCriticalLoss(ammo,modifiedRoll){
 return Math.min(Object.values(ammo).reduce((a,b)=>a+b,0),Math.max(0,Math.trunc(modifiedRoll)-18));
}
export function removeBlastAmmo(ammo,selection,required){
 if(types.some(t=>!Number.isInteger(selection[t]??0)||(selection[t]??0)<0||(selection[t]??0)>ammo[t])||types.reduce((a,t)=>a+(selection[t]??0),0)!==required)throw new RangeError('invalid ammunition loss selection');
 return Object.fromEntries(types.map(t=>[t,ammo[t]-(selection[t]??0)]));
}
export function destroyBlast(state){return {...state,destroyed:true,ammo:{basic:0,penetrating:0,cluster:0}};}

export function purchaseBlastAmmo(hull,loadout={}){
 if(!loadout||typeof loadout!=='object'||Array.isArray(loadout))throw new RangeError('Invalid blast loadout');
 const mounts=(hull?.weaponMounts??[]).filter(m=>isBlastWeapon(m.weaponId));
 if(Object.keys(loadout).some(id=>!mounts.some(m=>m.id===id)))throw new RangeError('Unknown blast mount');
 const ammunition={};let points=0;
 for(const m of mounts){
  const selection=loadout[m.id]??{};
  if(!selection||typeof selection!=='object'||Array.isArray(selection)||Object.keys(selection).some(k=>!types.includes(k)))throw new RangeError('Invalid blast ammunition selection');
  if(Object.values(selection).some(n=>!Number.isSafeInteger(n)||n<0||n>blastMountCapacity(hull,m)))throw new RangeError('Invalid blast ammunition quantity');
  const capacity=blastMountCapacity(hull,m);
  if(Object.keys(selection).some(t=>!blastAmmoTypes(m.weaponId).includes(t)&&selection[t]!==0))throw new RangeError('Unsupported blast ammunition');
  const penetrating=selection.penetrating??0,cluster=selection.cluster??0;
  const ammo={basic:selection.basic??capacity-penetrating-cluster,penetrating,cluster};
  blastLoad(ammo,capacity);
  if((penetrating+cluster)*10>Object.values(ammo).reduce((a,b)=>a+b,0))throw new RangeError('Special blast ammunition exceeds 10%');
  const profile=blastProfile(m.weaponId);ammunition[m.id]=ammo;points+=profile.penetratingCost*penetrating+profile.clusterCost*cluster;
 }
 return {ammunition,points};
}

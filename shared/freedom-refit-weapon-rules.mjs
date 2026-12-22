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
const types=['basic','penetrating','cluster'];
export function blastLoad({basic=20,penetrating=0,cluster=0}={}){
 const ammo={basic,penetrating,cluster};
 const total=basic+penetrating+cluster;
 if(types.some(t=>!Number.isSafeInteger(ammo[t])||ammo[t]<0)||total>20||(penetrating+cluster)*10>total)throw new RangeError('invalid blast ammunition');
 return ammo;
}
export function fireBlast(state,type='basic'){
 if(state.destroyed||state.deactivated||!types.includes(type)||!(state.ammo[type]>0))throw new Error('blast unavailable');
 return {state:{...state,ammo:{...state.ammo,[type]:state.ammo[type]-1}},damagePerPulse:5+(type==='penetrating'?2:0),groupingRange:type==='cluster'?4:5,volleyBonus:type==='cluster'?1:0,maximumPulses:5};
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
 const mounts=(hull?.weaponMounts??[]).filter(m=>m.weaponId==='medium-blast-cannon');
 if(Object.keys(loadout).some(id=>!mounts.some(m=>m.id===id)))throw new RangeError('Unknown blast mount');
 const ammunition={};let points=0;
 for(const m of mounts){
  const selection=loadout[m.id]??{};
  if(!selection||typeof selection!=='object'||Array.isArray(selection)||Object.keys(selection).some(k=>!types.includes(k)))throw new RangeError('Invalid blast ammunition selection');
  if(Object.values(selection).some(n=>!Number.isSafeInteger(n)||n<0||n>20))throw new RangeError('Invalid blast ammunition quantity');
  const penetrating=selection.penetrating??0,cluster=selection.cluster??0;
  const ammo=blastLoad({basic:selection.basic??20-penetrating-cluster,penetrating,cluster});
  if((penetrating+cluster)*10>Object.values(ammo).reduce((a,b)=>a+b,0))throw new RangeError('Special blast ammunition exceeds 10%');
  ammunition[m.id]=ammo;points+=10*penetrating+8*cluster;
 }
 return {ammunition,points};
}

// B5W 2E Rules Compendium PDF pp38,49,73,86,153,233.
// Shared passive EA web and active interceptor mode policy. No Guardian friendly protection.
const modes=new Set(['offensive','defensive']);
export const INTERCEPTOR_IDS=Object.freeze(['interceptor-prototype','interceptor-mk-i','interceptor-mk-ii','heavy-interceptor-battery','confederation-mk-viii-interceptor','confederation-mk-xii-interceptor']);
export const isInterceptor=w=>INTERCEPTOR_IDS.includes(w?.id);
export function interceptorPowerMode(previous,turn,requested,{heavyBattery=false}={}){
 if(!Number.isSafeInteger(turn)||turn<1)throw new RangeError('Invalid interceptor turn');
 const old=previous??{mode:'defensive'};
 if(!modes.has(old.mode)&&!(old.mode==='switching'&&modes.has(old.pendingMode)&&Number.isSafeInteger(old.readyTurn)))throw new RangeError('Invalid interceptor mode history');
 const current=old.mode==='switching'&&old.readyTurn<=turn?{mode:old.pendingMode}:old;
 const desired=requested??(current.mode==='switching'?current.pendingMode:current.mode);
 if(!modes.has(desired))throw new RangeError('Choose an interceptor mode');
 if(current.mode==='switching'){
  if(desired!==current.pendingMode)throw new RangeError('Interceptor mode change already in progress');
  return {...current};
 }
 if(turn===1||heavyBattery||current.mode===desired)return {mode:desired};
 return {mode:'switching',pendingMode:desired,readyTurn:turn+1};
}
export function interceptorAllowsRole({mode='defensive',role,targetKind,powered=true,destroyed=false}){
 if(!powered||destroyed||mode==='switching')return false;
 return role==='defensive'?mode==='defensive':role==='offensive'&&mode==='offensive'&&['fighter','fighter-flight','shuttle','combat-flyer'].includes(targetKind);
}
// Bearing coverage is supplied by authoritative arc resolution; the web does
// not consume a shot and is independent of the attack's weapon category.
export function interceptorWebModifier({faction,mounts,reactorShutdown=false}){
 if(faction!=='Earth Alliance'||reactorShutdown)return 0;
 if(!Array.isArray(mounts))throw new RangeError('Interceptor mount snapshot required');
 let best=0;
 for(const m of mounts){
  if(!isInterceptor(m.weapon)||m.destroyed||!m.powered||!m.covers||m.mode==='switching')continue;
  const rating=m.weapon.intercept;
  if(!Number.isInteger(rating)||rating>=0)throw new RangeError('Invalid interceptor rating');
  best=Math.min(best,rating);
 }
 return best;
}

// Poseidon Alpha explicitly mixes Mk-II and heavy batteries, both -4.
export function compatibleInterceptorGeneration(weapons){
 const list=weapons.filter(isInterceptor),ids=new Set(list.map(w=>w.id));
 return ids.size<=1||ids.size===2&&ids.has('interceptor-mk-ii')&&ids.has('heavy-interceptor-battery')&&list.every(w=>w.intercept===-4);
}

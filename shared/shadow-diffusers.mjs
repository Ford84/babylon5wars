// Compendium 2E PDF pp237–238. State lives in canonical damage, not ship UI.
export const hasShadowDiffusers=h=>Array.isArray(h?.shadow?.diffusers)&&h.shadow.diffusers.length>0;

const uint=n=>Number.isSafeInteger(n)&&n>=0;

const fail=m=>{throw new RangeError(m)};

export function diffuserIssues(h){
 const p=h?.shadow?.diffusers,systems=h?.scs?.systems??[],physical=systems.filter(s=>s.kind==='energy-diffuser');
 if(p===undefined&&!physical.length)return [];
 if(!Array.isArray(p)||!p.length)return [{path:'shadow.diffusers',message:'Expected printed diffuser configuration'}];
 const issues=[],bad=(path,message)=>issues.push({path,message}),ids=new Set(),tids=new Set();
 for(const [i,d] of p.entries()){
  const path='shadow.diffusers.'+i;
  if(!d||typeof d.systemId!=='string'||ids.has(d.systemId)||!physical.some(s=>s.id===d.systemId&&s.verified===true))bad(path,'Expected unique verified physical diffuser system');
  ids.add(d?.systemId);
  if(!['port','starboard','all'].includes(d?.side)||!uint(d?.dischargeRate)||!d.dischargeRate||!Array.isArray(d?.tendrils)||!d.tendrils.length){bad(path,'Missing source side, discharge rating or tendrils');continue;}
  for(const t of d.tendrils){
   if(!t||typeof t.id!=='string'||!t.id||tids.has(t.id)||!uint(t.capacity)||!t.capacity)bad(path,'Invalid unique printed tendril capacity');
   tids.add(t?.id);
  }
 }
 if(physical.some(s=>!ids.has(s.id)))bad('shadow.diffusers','Every physical diffuser must be mapped');
 if([...ids].some(id=>tids.has(id)))bad('shadow.diffusers','Tendril IDs must differ from system IDs');
 return issues;
}

export function initialShadowDiffusers(h){
 if(!hasShadowDiffusers(h))return undefined;
 if(diffuserIssues(h).length)fail('Unreviewed Shadow diffuser configuration');
 return {devices:h.shadow.diffusers.map(d=>({systemId:d.systemId,side:d.side,dischargeRate:d.dischargeRate,ratePenalty:0,capacityPenalty:0,tendrils:d.tendrils.map(t=>({...t,stored:0,destroyed:false})),destroyedOnce:false})),sideTurn:0,sideChoices:[],dischargedTurn:0};
}

export function shadowDiffuserState(h,damage){
 if(!hasShadowDiffusers(h))return null;
 return damage.shadowDiffusers??initialShadowDiffusers(h);
}

export function diffuserOnline(h,damage,d){
 const s=h.scs.systems.find(s=>s.id===d.systemId),marked=damage.tracks?.[d.systemId]?.marked;
 if(!s||!uint(marked)||marked>s.boxes)fail('Invalid diffuser damage track');
 return marked<s.boxes&&(!d.destroyedOnce||marked===0);
}

export function markDiffuserDestroyed(h,damage,id){
 if(!hasShadowDiffusers(h))return;
 const d=shadowDiffuserState(h,damage).devices.find(d=>d.systemId===id);
 if(!d)return;
 const next=structuredClone(shadowDiffuserState(h,damage)),device=next.devices.find(d=>d.systemId===id);
 const marked=damage.tracks[id].marked;
 if(marked>=h.scs.systems.find(s=>s.id===id).boxes)device.destroyedOnce=true;
 else if(marked===0)device.destroyedOnce=false;
 damage.shadowDiffusers=next;
}

export function sideForShadowHit({incoming,relative=null}){
 if(Number.isFinite(relative)){
  const angle=((relative%360)+360)%360;
  if(Math.abs(angle)<1e-8||Math.abs(angle-180)<1e-8||Math.abs(angle-360)<1e-8)return null;
  return angle<180?'starboard':'port';
 }
 if(['port','starboard'].includes(incoming))return incoming;
 return null;
}

function selectDiffuserSide(state,{incoming,relative=null,turn,attackerId},choose){
 const known=sideForShadowHit({incoming,relative});
 if(known)return known;
 if(!uint(turn)||turn===0||typeof attackerId!=='string'||!attackerId)fail('Indeterminate diffuser side requires verified turn and attack source');
 if(state.sideTurn!==turn){state.sideTurn=turn;state.sideChoices=[];}
 const found=state.sideChoices.find(x=>x.attackerId===attackerId);
 if(found)return found.side;
 const side=choose({kind:'side',choices:['port','starboard']});
 if(!['port','starboard'].includes(side))fail('Invalid diffuser side');
 state.sideChoices.push({attackerId,side});return side;
}

export function absorbShadowTrack(h,damage,amount,context,choose){
 if(!uint(amount))fail('Invalid post-armour damage');
 if(!hasShadowDiffusers(h)||!amount)return {absorbed:0,penetrating:amount,tendrilId:null};
 const state=structuredClone(shadowDiffuserState(h,damage));
 const available=state.devices.filter(d=>diffuserOnline(h,damage,d)&&d.tendrils.some(t=>!t.destroyed&&t.stored<t.capacity));
 if(!available.length)return {absorbed:0,penetrating:amount,tendrilId:null};
 if(typeof choose!=='function')fail('Shadow damage requires an explicit defender choice journal');
 const side=available.every(d=>d.side==='all')?'all':selectDiffuserSide(state,context,choose);
 const eligible=available.filter(d=>d.side===side||d.side==='all').flatMap(d=>d.tendrils.filter(t=>!t.destroyed&&t.stored<t.capacity).map(t=>({id:t.id,systemId:d.systemId,stored:t.stored,capacity:t.capacity,available:t.capacity-t.stored})));
 if(!eligible.length){damage.shadowDiffusers=state;return {absorbed:0,penetrating:amount,tendrilId:null};}
 const choices=['accept-damage',...eligible.map(t=>t.id)];
 const selected=choose({kind:'absorb',choices,amount,side,systemId:context.systemId,tendrils:eligible});
 if(!choices.includes(selected))fail('Invalid tendril selection');
 let absorbed=0;
 if(selected!=='accept-damage'){
  const entry=eligible.find(t=>t.id===selected),t=state.devices.find(d=>d.systemId===entry.systemId).tendrils.find(t=>t.id===selected);
  absorbed=Math.min(amount,t.capacity-t.stored);t.stored+=absorbed;
 }
 damage.shadowDiffusers=state;
 return {absorbed,penetrating:amount-absorbed,tendrilId:selected==='accept-damage'?null:selected};
}

export function diffuserCriticalPlan(total){
 if(!Number.isSafeInteger(total))fail('Invalid modified critical total');
 return total<=10?{lose:0,rateLoss:0,capacityLoss:0}:total<=15?{lose:1,rateLoss:0,capacityLoss:0}:total<=19?{lose:1,rateLoss:1,capacityLoss:0}:total<=24?{lose:1,rateLoss:2,capacityLoss:2}:{lose:2,rateLoss:3,capacityLoss:4};
}

export function diffuserCriticalOptions(h,damage,id,total){
 const d=shadowDiffuserState(h,damage)?.devices.find(d=>d.systemId===id);
 if(!d||!diffuserOnline(h,damage,d))fail('Invalid diffuser critical target');
 const p=diffuserCriticalPlan(total),choices=d.tendrils.filter(t=>!t.destroyed).map(t=>t.id);
 return {...p,lose:Math.min(p.lose,choices.length),choices};
}

export function applyDiffuserCritical(h,damage,id,total,chosen){
 const p=diffuserCriticalOptions(h,damage,id,total);
 if(!Array.isArray(chosen)||chosen.length!==p.lose||new Set(chosen).size!==chosen.length||chosen.some(x=>!p.choices.includes(x)))fail('Choose the required distinct surviving tendrils');
 const next=structuredClone(damage),state=structuredClone(shadowDiffuserState(h,damage)),d=state.devices.find(d=>d.systemId===id);let pain=0;
 for(const t of d.tendrils){
  if(t.destroyed)continue;
  if(chosen.includes(t.id)){pain+=t.capacity;t.destroyed=true;t.stored=0;}
  else t.capacity=Math.max(0,t.capacity-p.capacityLoss);
 }
 d.dischargeRate=Math.max(0,d.dischargeRate-p.rateLoss);d.ratePenalty=(d.ratePenalty??0)+p.rateLoss;d.capacityPenalty=(d.capacityPenalty??0)+p.capacityLoss;
 next.shadowDiffusers=state;
 return {damage:next,pain,plan:p,overflow:d.tendrils.filter(t=>!t.destroyed&&t.stored>t.capacity).map(t=>({id:t.id,stored:t.stored,capacity:t.capacity}))};
}

export function diffuserDischargeOptions(h,damage,turn,{telepathLocked=false}={}){
 const s=shadowDiffuserState(h,damage);
 if(!s||damage.shipDestroyed||telepathLocked||s.dischargedTurn>=turn)return [];
 return s.devices.filter(d=>diffuserOnline(h,damage,d)&&d.dischargeRate>0&&d.tendrils.some(t=>!t.destroyed&&t.stored>0)).map(d=>({systemId:d.systemId,rate:d.dischargeRate,tendrils:d.tendrils.filter(t=>!t.destroyed&&t.stored>0).map(t=>({id:t.id,stored:t.stored,capacity:t.capacity}))}));
}

export function dischargeShadowDiffusers(h,damage,turn,allocations,{telepathLocked=false}={}){
 if(!uint(turn)||turn===0||!Array.isArray(allocations))fail('Invalid diffuser adjustment');
 const original=shadowDiffuserState(h,damage);
 if(!original||original.dischargedTurn>=turn||damage.shipDestroyed)fail('Diffuser adjustment unavailable');
 const options=diffuserDischargeOptions(h,damage,turn,{telepathLocked}),next=structuredClone(damage),state=structuredClone(original),seen=new Set(),used=new Map();
 for(const a of allocations){
  if(!a||!uint(a.amount)||!a.amount||seen.has(a.tendrilId))fail('Invalid or duplicate discharge allocation');
  const option=options.find(d=>d.systemId===a.systemId),t=option?.tendrils.find(t=>t.id===a.tendrilId);
  if(!t||a.amount>t.stored)fail('Unavailable tendril or excessive discharge');
  seen.add(a.tendrilId);const total=(used.get(a.systemId)??0)+a.amount;used.set(a.systemId,total);
  if(total>option.rate)fail('Diffuser discharge limit exceeded');
  state.devices.find(d=>d.systemId===a.systemId).tendrils.find(t=>t.id===a.tendrilId).stored-=a.amount;
 }
 state.dischargedTurn=turn;next.shadowDiffusers=state;return next;
}

export class AwaitDiffuser extends Error{constructor(prompt){super('Shadow diffuser decision required');this.prompt=prompt;}}

export function diffuserReplay(journal=[]){
 if(!Array.isArray(journal))fail('Invalid diffuser decision journal');
 let cursor=0;
 return {choose(prompt){const v=journal[cursor++];if(v===undefined)throw new AwaitDiffuser(prompt);if(!prompt.choices.includes(v))fail('Invalid diffuser replay decision');return v;},finish(){if(cursor!==journal.length)fail('Unused diffuser decisions');}};
}

// Recompute reversible rating penalties after ordinary critical repair. Never
// resurrect a destroyed tendril, release its energy or heal its historical pain.
export function refreshDiffuserRatings(h,damage){
 if(!hasShadowDiffusers(h))return damage;
 const next=structuredClone(damage),state=structuredClone(shadowDiffuserState(h,damage));
 for(const d of state.devices){
  const printed=h.shadow.diffusers.find(x=>x.systemId===d.systemId);
  d.dischargeRate=Math.max(0,printed.dischargeRate-(d.ratePenalty??0));
  for(const t of d.tendrils)if(!t.destroyed)t.capacity=Math.max(0,printed.tendrils.find(x=>x.id===t.id).capacity-(d.capacityPenalty??0));
  if(next.tracks[d.systemId].marked===0)d.destroyedOnce=false;
 }
 next.shadowDiffusers=state;return next;
}

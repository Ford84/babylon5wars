// Compendium PDF pp89–90; Ships of the Fleet Battle Destroyer and Light Cruiser v2.
// Source-reviewed shot profiles. Planner stays behind importer activation gate.
import {payVorlon,reconcileCapacitors} from './vorlon-power.mjs';
const check=(v,m)=>{if(!v)throw new RangeError(m)};
const integer=(n,min=0)=>Number.isSafeInteger(n)&&n>=min;
const tuples=[[1,1,1,8,1,[5,5,8],-4,0],[2,4,2,16,2,[5,5,4],-3,10],[3,12,4,32,3,[5,5,0],-2,15],[4,24,8,64,4,[5,5,null],-1,20]];
function card(t,interceptable){const [prongs,power,count,bonus,rangeHexesPerStep,fireControl,intercept,raking]=t;return {prongs,power,damageDice:{count,sides:10,bonus},rangeHexesPerStep,rangePenaltyPerHex:1,fireControl:[...fireControl],intercept,raking,modes:prongs===1?['Standard']:prongs===2?['Raking']:['Raking','Piercing'],interceptable};}
export const VORLON_MODERN_CARDS=Object.freeze({
 battleDestroyer:{lightning:tuples.slice(0,2).map(t=>card(t,true)),discharge:{power:2,damageDice:{count:2,sides:10,bonus:2},rangeHexesPerStep:2,rangePenaltyPerHex:1,fireControl:[2,3,4],intercept:-2,raking:10,modes:['Raking'],interceptable:true}},
 lightCruiser:{lightning:tuples.map(t=>card(t,false))}
});
const validId=x=>typeof x==='string'&&x.length>0&&x.length<=128;
export function worstLightningCritical(events,mountIds){
 const relevant=events.filter(e=>mountIds.includes(e.mountId));check(relevant.every(e=>integer(e.total,1)&&Array.isArray(e.effects)),'Invalid critical history');
 return [...relevant].sort((a,b)=>b.total-a.total||a.mountId.localeCompare(b.mountId))[0]??null;
}
export function planVorlonFire({hull,trial,turn,orders,profiles,eligibleMounts,criticalEvents=[]}){
 check(hull?.powerModel==='capacitor'&&trial.vorlonPower?.turn===turn&&trial.vorlonPower.recharged&&!trial.vorlonPower.shutdown,'Capacitor weapons unavailable');
 check(Array.isArray(orders)&&orders.length<=100&&typeof eligibleMounts==='function','Invalid fire orders');
 const mounts=new Map(hull.weaponMounts.map(m=>[m.id,m])),used=new Set(),counts=new Map(),events=new Set(),targetOrders=new Set(),shots=[];
 let ledger=reconcileCapacitors(hull,trial.vorlonPower,trial.condition);
 for(const o of orders){
  check(o&&validId(o.id)&&!events.has(o.id)&&['offensive','defensive'].includes(o.role),'Invalid or repeated shot ID');events.add(o.id);
  check(o.role==='offensive'?validId(o.targetId)&&integer(o.order,1)&&o.order<=100:o.targetId===undefined&&o.order===undefined,'Invalid target or order');
  if(o.role==='offensive'){const key=JSON.stringify([o.targetId,o.order]);check(!targetOrders.has(key),'Duplicate attack order');targetOrders.add(key);}
  let p,mountIds,critical=null,number=1;
  if(o.kind==='lightning'){
   mountIds=o.mountIds;
   check(Array.isArray(mountIds)&&mountIds.length>=1&&mountIds.length<=4&&new Set(mountIds).size===mountIds.length,'Select one to four distinct prongs');
   check(mountIds.every(m=>mounts.get(m)?.weaponId==='lightning-cannon'&&!used.has(m)),'Prong unavailable or already declared');
   p=profiles.lightning?.find(x=>x.prongs===mountIds.length);check(p&&p.modes.includes(o.mode),'Unfitted strength or illegal firing mode');
   mountIds.forEach(m=>used.add(m));critical=worstLightningCritical(criticalEvents,mountIds);
  }else if(o.kind==='discharge'){
   mountIds=[o.mountId];check(mounts.get(o.mountId)?.weaponId==='discharge-gun'&&profiles.discharge,'Discharge gun unavailable');
   check(integer(o.powerLevel,1)&&o.powerLevel<=3&&o.mode==='Raking','Invalid discharge power or mode');
   number=(counts.get(o.mountId)??0)+1;check(number<=4,'Discharge gun has four shots per turn');counts.set(o.mountId,number);
   const b=profiles.discharge,boost=o.powerLevel-1;p={...b,power:b.power*o.powerLevel,damageDice:{...b.damageDice,count:b.damageDice.count+boost,bonus:b.damageDice.bonus+boost},intercept:b.intercept-boost};
  }else throw new RangeError('Unknown Vorlon weapon');
  check(mountIds.every(m=>!trial.destroyedSystems?.includes(m)&&!trial.powerAllocation?.deactivated?.includes(m)&&eligibleMounts(m,o.targetId,o.role)),'Weapon destroyed, offline or outside arc');
  check(o.role!=='defensive'||p.intercept<0,'Weapon cannot intercept');
  ledger=payVorlon(ledger,{turn,eventId:'fire:'+o.id,purpose:'weapon',cost:p.power});
  shots.push({id:o.id,kind:o.kind,role:o.role,mountIds:[...mountIds],mountId:mountIds[0],gun:number,mode:o.mode,power:p.power,profile:structuredClone(p),critical,...(o.role==='offensive'?{targetId:o.targetId,order:o.order}:{})});
 }
 return {shots,ledger,settled:false};
}
// Offensive energy is never refunded. Defensive energy is reserved before reveal,
// then unused reservations are released at assignment. Caller must commit once.
export function settleVorlonDefensiveReservations(plan,usedIds){
 check(plan.settled===false,'Defensive reservations already settled');
 check(Array.isArray(usedIds)&&new Set(usedIds).size===usedIds.length&&usedIds.every(id=>plan.shots.some(s=>s.id===id&&s.role==='defensive')),'Invalid defensive assignments');
 const ledger=structuredClone(plan.ledger);let released=0;
 for(const shot of plan.shots.filter(s=>s.role==='defensive'&&!usedIds.includes(s.id))){
  const key='fire:'+shot.id,payment=ledger.payments[key];check(payment?.purpose==='weapon'&&payment.cost===shot.power&&payment.routing,'Missing defensive reservation');
  for(const [id,amount] of Object.entries(payment.routing)){const c=ledger.capacitors[id];c.charge=Math.min(c.intact,c.charge+amount);}
  delete ledger.payments[key];released+=shot.power;
 }
 return {...plan,ledger,released,settled:true};
}

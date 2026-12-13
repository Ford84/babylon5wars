import {cloudStateAt,cloudModeAllowed} from './shadow-special-scenarios.mjs';
// Compendium PDF pp89–90; Ships of the Fleet Battle Destroyer and Light Cruiser v2.
// Source-reviewed shot profiles. Planner stays behind importer activation gate.
import {payVorlon,reconcileCapacitors,modernVorlonArmament} from './vorlon-power.mjs';
const check=(v,m)=>{if(!v)throw new RangeError(m)};
const integer=(n,min=0)=>Number.isSafeInteger(n)&&n>=min;
const tuples=[[1,1,1,8,1,[5,5,8],-4,0],[2,4,2,16,2,[5,5,4],-3,10],[3,12,4,32,3,[5,5,0],-2,15],[4,24,8,64,4,[5,5,null],-1,20]];
function card(t,interceptable){const [prongs,power,count,bonus,rangeHexesPerStep,fireControl,intercept,raking]=t;return {prongs,power,damageDice:{count,sides:10,bonus},rangeHexesPerStep,rangePenaltyPerHex:1,fireControl:[...fireControl],intercept,raking,modes:prongs===1?['Standard']:prongs===2?['Raking']:['Raking','Piercing'],interceptable};}
const dischargeCard=()=>({power:2,damageDice:{count:2,sides:10,bonus:2},rangeHexesPerStep:2,rangePenaltyPerHex:1,fireControl:[2,3,4],intercept:-2,raking:10,modes:['Raking'],interceptable:true});
export function buildModernVorlonCards(a){
 return {...(a.lightningProngs?{lightning:tuples.slice(0,a.lightningProngs).map(t=>card(t,a.lightningInterceptable))}:{}),...(a.discharge?{discharge:dischargeCard()}: {})};
}
const archaicLightning=([prongs,power,count,sides,bonus,rangeHexesPerStep,fireControl,intercept,raking])=>({...card([prongs,power,count,bonus,rangeHexesPerStep,fireControl,intercept,raking],false),weaponId:'lightning-gun',name:'Lightning Gun',shotsPerMount:2,damageDice:{count,sides,bonus}});
const cannonLevels=[[5,4,5,2,[2,3,4],10],[10,6,10,3,[3,3,3],15],[15,8,15,3,[5,3,2],15]].map(([power,count,bonus,rangeHexesPerStep,fireControl,raking])=>({...dischargeCard(),weaponId:'discharge-cannon',name:'Discharge Cannon',shotsPerMount:4,power,damageDice:{count,sides:10,bonus},rangeHexesPerStep,fireControl,raking}));
const pulsarLevels=[4,8].map((power,i)=>({weaponId:'discharge-pulsar',name:'Discharge Pulsar',shotsPerMount:1,power,rangeHexesPerStep:2,rangePenaltyPerHex:1,fireControl:[2,3,5],intercept:-2,interceptable:true,modes:['Pulse'],pulse:{damagePerPulse:i?18:12,baseDice:{count:1,sides:3},maximumPulses:4,volleyCountBonus:true},groupingRange:3}));
export function dischargeLevel(base,level){
 if(!base||!integer(level,1))return null;
 if(base.levels)return base.levels[level-1]??null;
 if(level>3)return null;
 const boost=level-1;return {...base,power:base.power*level,damageDice:{...base.damageDice,count:base.damageDice.count+boost,bonus:base.damageDice.bonus+boost},intercept:base.intercept-boost};
}
export const lightningWeaponId=p=>p?.lightning?.[0]?.weaponId??'lightning-cannon';
export const dischargeWeaponId=p=>p?.discharge?.weaponId??'discharge-gun';
export const VORLON_MODERN_CARDS=Object.freeze({
 battleDestroyer:buildModernVorlonCards({lightningProngs:2,lightningInterceptable:true,discharge:true}),
 lightCruiser:buildModernVorlonCards({lightningProngs:4,lightningInterceptable:false,discharge:false}),
 heavyDestroyer:{lightning:tuples.slice(0,2).map(t=>card(t,true)),discharge:{...cannonLevels[0],levels:cannonLevels}},
 strikeCruiser:{lightning:[[1,1,1,5,8,1,[4,4,7],-4,0],[2,3,1,10,16,2,[4,4,3],-3,10],[3,9,2,10,32,3,[4,4,0],-2,15],[4,18,4,10,64,3,[4,4,null],-1,20]].map(archaicLightning),discharge:{...pulsarLevels[0],levels:pulsarLevels}}
});
const validId=x=>typeof x==='string'&&x.length>0&&x.length<=128;
export function worstLightningCritical(events,mountIds){
 const relevant=events.filter(e=>mountIds.includes(e.mountId));check(relevant.every(e=>integer(e.total,1)&&Array.isArray(e.effects)),'Invalid critical history');
 return [...relevant].sort((a,b)=>b.total-a.total||a.mountId.localeCompare(b.mountId))[0]??null;
}
export function planVorlonFire({hull,trial,turn,orders,profiles,eligibleMounts,criticalEvents=[]}){
 check(hull?.powerModel==='capacitor'&&trial.vorlonPower?.turn===turn&&trial.vorlonPower.recharged&&!trial.vorlonPower.shutdown,'Capacitor weapons unavailable');
 check(Array.isArray(orders)&&orders.length<=100&&typeof eligibleMounts==='function','Invalid fire orders');
 const mounts=new Map(hull.weaponMounts.map(m=>[m.id,m])),used=new Map(),counts=new Map(),events=new Set(),targetOrders=new Set(),shots=[];
 let ledger=reconcileCapacitors(hull,trial.vorlonPower,trial.condition);
 for(const o of orders){
  check(o&&validId(o.id)&&!events.has(o.id)&&['offensive','defensive'].includes(o.role),'Invalid or repeated shot ID');events.add(o.id);
  check(o.role==='offensive'?validId(o.targetId)&&integer(o.order,1)&&o.order<=100:o.targetId===undefined&&o.order===undefined,'Invalid target or order');
  if(o.role==='offensive'){const key=JSON.stringify([o.targetId,o.order]);check(!targetOrders.has(key),'Duplicate attack order');targetOrders.add(key);}
  let p,mountIds,critical=null,number=1;
  if(o.kind==='lightning'){
   mountIds=o.mountIds;
   check(Array.isArray(mountIds)&&mountIds.length>=1&&mountIds.length<=4&&new Set(mountIds).size===mountIds.length,'Select one to four distinct prongs');
   p=profiles.lightning?.find(x=>x.prongs===mountIds.length);check(p&&p.modes.includes(o.mode),'Unfitted strength or illegal firing mode');
   check(mountIds.every(m=>mounts.get(m)?.weaponId===lightningWeaponId(profiles)&&(used.get(m)??0)<(p.shotsPerMount??1)),'Prong unavailable or already declared');
   number=(used.get(mountIds[0])??0)+1;mountIds.forEach(m=>used.set(m,(used.get(m)??0)+1));critical=worstLightningCritical(criticalEvents,mountIds);
  }else if(o.kind==='discharge'){
   mountIds=[o.mountId];check(mounts.get(o.mountId)?.weaponId===dischargeWeaponId(profiles)&&profiles.discharge,'Discharge weapon unavailable');
   p=dischargeLevel(profiles.discharge,o.powerLevel);check(p&&p.modes.includes(o.mode),'Invalid discharge power or mode');
   number=(counts.get(o.mountId)??0)+1;check(number<=(p.shotsPerMount??4),p.shotsPerMount===1?'Discharge Pulsar has one shot per turn':'Discharge weapon has four shots per turn');counts.set(o.mountId,number);
  }else throw new RangeError('Unknown Vorlon weapon');
  const cloud=cloudStateAt(trial,turn);check(!cloud||cloudModeAllowed(p,o.mode,cloud.exposure),'Energy Damping Field prevents this weapon mode');
  check(mountIds.every(m=>!trial.destroyedSystems?.includes(m)&&!trial.powerAllocation?.deactivated?.includes(m)&&eligibleMounts(m,o.targetId,o.role)),'Weapon destroyed, offline or outside arc');
  check(o.role!=='defensive'||p.intercept<0,'Weapon cannot intercept');
  ledger=payVorlon(ledger,{turn,eventId:'fire:'+o.id,purpose:'weapon',cost:p.power});
  shots.push({id:o.id,kind:o.kind,role:o.role,mountIds:[...mountIds],mountId:mountIds[0],gun:number,mode:o.mode,power:p.power,profile:structuredClone(p),critical,...(o.role==='offensive'?{targetId:o.targetId,order:o.order}:{})});
 }
 return {shots,ledger,settled:false};
}
// Energy remains reserved until actual firing. Unassigned defensive reservations
// release at assignment; earlier-tier cancellations are settled separately.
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

 // Per-shot profiles are minted by the server after validation; normal client
 // declarations may never provide this field. Only read from committed orders.
export function modernProfiles(hull){
 const a=modernVorlonArmament(hull);
 if(a)return buildModernVorlonCards(a);
 const key=hull?.vorlonWeaponProfile;
 return hull?.vorlonModernArmament===undefined&&Object.hasOwn(VORLON_MODERN_CARDS,key??'')?VORLON_MODERN_CARDS[key]:null;
}
export function activeLightningCriticals(trial){
 const groups=new Map();
 for(const r of trial.condition?.repairCriticals??[]){
  if(r.completedTurn!==undefined||!integer(r.criticalTotal,1)||!r.criticalEventId)continue;
  if(!['range_penalty_worsened','damage_minus_2_per_die_minimum_1'].includes(r.label))continue;
  const g=groups.get(r.criticalEventId)??{mountId:r.systemId,total:r.criticalTotal,effects:[]};
  g.effects.push(r.label);groups.set(r.criticalEventId,g);
 }
 return [...groups.values()];
}
export function modernShotModifiers(shot,trial){
 if(!shot?.vorlon)return null;
 if(shot.vorlon.kind==='lightning'&&shot.vorlon.mountIds.length>1){
  const effects=shot.vorlon.critical?.effects??[];
  return {rangeLoss:effects.includes('range_penalty_worsened')?1:0,damageLoss:effects.includes('damage_minus_2_per_die_minimum_1')?2:0};
 }
 return trial?.condition?.effects?.weapons?.[shot.mountId]??{};
}
export function modernShotCard(shot,ordinary){
 if(!shot?.vorlon)return ordinary;
 const p=shot.vorlon.profile;
 check(p&&p.modes.includes(shot.mode)&&(p.pulse?shot.mode==='Pulse'&&p.weaponId==='discharge-pulsar':integer(p.damageDice?.count,1)&&[5,10].includes(p.damageDice.sides)),'Invalid committed Vorlon profile');
 return {id:p.weaponId??(shot.vorlon.kind==='lightning'?'lightning-cannon':'discharge-gun'),name:p.name??(shot.vorlon.kind==='lightning'?'Lightning Cannon':'Discharge Gun'),technologyOrigin:'first-one',class:'Electromagnetic',mode:shot.mode,modes:[shot.mode],powerRequired:p.power,maximumRange:null,armingTurns:1,fireControl:[...p.fireControl],rangePenaltyPerHex:-p.rangePenaltyPerHex,rangeHexesPerStep:p.rangeHexesPerStep,intercept:p.intercept,interceptable:p.interceptable,...(p.pulse?{maximumPulses:p.pulse.maximumPulses,groupingRange:p.groupingRange}:{}),firingOptions:[{turns:1,shots:1,...(p.pulse?{pulse:structuredClone(p.pulse)}:{damageDice:{...p.damageDice,perHex:0}})}],behaviour:{armourMode:'normal'}};
}
export function modernInterceptable(shot,ordinary){
 return shot?.vorlon?shot.vorlon.profile.interceptable===true:ordinary;
}
export function modernDamageProfile(shot,{range,damageLoss=0,targetClass=null}){
 const card=modernShotCard(shot,null),p=shot.vorlon.profile;
 const piercingLoss=shot.mode==='Piercing'&&['medium','light_combat'].includes(targetClass)?2:0;
 return {weaponId:card.id,weaponOrigin:'first-one',weaponCategory:'electromagnetic',mode:shot.mode,range,formula:{...p.damageDice,perHex:0,damageLoss:damageLoss+piercingLoss,piercingLoss},crewBonus:0,plasma:false,matter:false,plasmaStream:false,raking:shot.mode==='Raking'?p.raking:null,piercing:shot.mode==='Piercing'};
}
export function rollModernDamage(shot,{dice,...args}){
 const p=modernDamageProfile(shot,args),f=p.formula;
 check(Array.isArray(dice)&&dice.length===f.count&&dice.every(d=>integer(d,1)&&d<=f.sides),'Vorlon damage dice mismatch');
 const effectiveDice=dice.map(d=>Math.max(1,d-f.damageLoss)),raw=effectiveDice.reduce((a,b)=>a+b,f.bonus);
 return {...p,dice:[...dice],effectiveDice,raw,damage:raw};
}
export function canonicalModernShots(shipId,plan){
 return plan.shots.map(({id,kind,mountIds,profile,critical,power,...shot})=>({...shot,shipId,vorlon:{id,kind,mountIds:[...mountIds],profile,critical,power}}));
}

export function modernMountCard(hull,mount){
 const p=modernProfiles(hull),profile=mount?.weaponId===lightningWeaponId(p)?p?.lightning?.[0]:mount?.weaponId===dischargeWeaponId(p)?p?.discharge:null;
 if(!profile)return null;
 const kind=mount.weaponId===lightningWeaponId(p)?'lightning':'discharge';
 const card=modernShotCard({mode:profile.modes[0],vorlon:{kind,profile}},null);
 return {...card,firingOptions:card.firingOptions.map(o=>({...o,shots:profile.shotsPerMount??(kind==='discharge'?4:1)}))};
}

 // Cancel only a server-identified unfired reservation. Preserve the physical
 // intact-capacity ceiling and never recreate energy in destroyed boxes.
export function releaseUnfiredVorlonShots(hull,trial,turn,ids){
 const plan=trial.vorlonFirePlan;
 if(plan?.turn!==turn||!ids.length)return trial;
 check(plan.settled===true&&Array.isArray(ids)&&new Set(ids).size===ids.length&&ids.every(id=>plan.shots.some(s=>s.id===id)),'Invalid unfired reservation cancellation');
 const ledger=reconcileCapacitors(hull,trial.vorlonPower,trial.condition);
 const cancelled=new Set(plan.cancelled??[]);
 for(const shot of plan.shots.filter(s=>ids.includes(s.id)&&!cancelled.has(s.id))){
  const key='fire:'+shot.id,payment=ledger.payments[key];
  if(!payment)continue; // already released as an unused defensive reservation
  check(payment.purpose==='weapon'&&payment.cost===shot.power&&payment.routing,'Invalid cancelled shot payment');
  for(const [id,amount] of Object.entries(payment.routing)){
   const c=ledger.capacitors[id];c.charge=Math.min(c.intact,c.charge+amount);
  }
  delete ledger.payments[key];cancelled.add(shot.id);
 }
 return {...trial,vorlonPower:ledger,vorlonFirePlan:{...plan,cancelled:[...cancelled]}};
}

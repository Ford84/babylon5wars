import {hullProfile} from './hull-registry.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {isCapacitorHull,capacitorCharge,reconcileCapacitors,prepareVorlonAllocation} from './vorlon-power.mjs';
import {dischargeLevel,lightningWeaponId,dischargeWeaponId,modernProfiles,activeLightningCriticals,worstLightningCritical} from './vorlon-modern-weapons.mjs';
import {checkMountArc,lineOfSight,targetFireControlIndex,weaponRangePenalty,facingDirections} from './weapon-targeting.mjs';
import {hexDistance} from './phases.mjs';

const eligible=(o,e)=>e.ownerId&&e.ownerId!==o.actorId&&!e.contactOnly&&!e.destroyed&&!e.withdrawn;
export function aiVorlonPower(o,baseline){
 const ship=o.ownShip,t=ship.private_state.trial,h=hullProfile(t.libraryId);
 if(!isCapacitorHull(h))return baseline;
 const condition=effectiveCondition(t,o.turn);
 const targets=o.enemies.filter(e=>eligible(o,e));
 const charge=reconcileCapacitors(h,t.vorlonPower,t.condition);
 const preview=prepareVorlonAllocation({hull:h,trial:t,turn:o.turn,condition,shutdown:false});
 const live=h.weaponMounts.some(m=>!condition.destroyedSystems.includes(m.id));
 // Remain powered when a useful enemy is nearby; recharge when depleted
 // or when a distant enemy offers no immediate combat opportunity.
 const capacity=Object.values(charge.capacitors).reduce((n,c)=>n+c.intact,0);
 const nearest=Math.min(Infinity,...targets.map(e=>hexDistance(ship,e)));
 const shutdown=!live||preview.allocation.unusedPower<1||nearest>18&&capacitorCharge(charge)<capacity/2;
 return {...baseline,shutdown,purchasedThrust:0,extraEW:0};
}
function combinations(items,n,start=0,chosen=[]){
 if(!n)return [chosen];
 return items.slice(start).flatMap((x,i)=>combinations(items,n-1,start+i+1,[...chosen,x]));
}
function value(ship,target,profile,condition,turn,trial,critical){
 const hull=hullProfile(target.libraryId);
 if(!hull)return 0;
 const fc=profile.fireControl[targetFireControlIndex(hull.class)];
 if(!Number.isFinite(fc))return 0;
 const d=hexDistance(ship,target),a=facingDirections(ship,target);
 const aspects=a.requiresChoice?a.choices??[]:[a.direction];
 const defence=Math.min(...aspects.map(x=>hull.defence?.[x]).filter(Number.isFinite));
 if(!Number.isFinite(defence))return 0;
 const ew=trial.ewAllocation?.turn===turn?trial.ewAllocation.offensive?.[target.id]??0:0;
 const penalty=weaponRangePenalty({range:d,penaltyPerStep:-(profile.rangePenaltyPerHex+(critical?.effects.includes('range_penalty_worsened')?1:0)),hexesPerStep:profile.rangeHexesPerStep});
 const hit=Math.max(0,Math.min(20,defence+fc+ew-(target.defensiveEW??0)+penalty*(ew?1:2)+(condition.fireModifier??0)));
 const damage=profile.pulse?profile.pulse.damagePerPulse*2:profile.damageDice.count*((profile.damageDice.sides+1)/2-(critical?.effects.includes('damage_minus_2_per_die_minimum_1')?2:0))+profile.damageDice.bonus;
 return hit/20*damage;
}
// Repeatedly compare all affordable prong combinations / discharge levels.
// Validator receives only proposed orders; charge is debited by the engine.
export function aiVorlonFire(o,baseline,targetId,{validateOrders=()=>true}={}){
 const ship=o.ownShip,t=ship.private_state.trial,h=hullProfile(t.libraryId),p=modernProfiles(h),condition=effectiveCondition(t,o.turn);
 if(!p||!t.vorlonPower?.recharged||t.vorlonPower.shutdown||condition.shipDestroyed||condition.commandDisabled||condition.powerOff||t.capturedWeaponsLocked)return baseline;
 let charge=capacitorCharge(reconcileCapacitors(h,t.vorlonPower,t.condition));
 const available=h.weaponMounts.filter(m=>m.arc?.verified&&!condition.destroyedSystems.includes(m.id)&&!t.powerAllocation?.deactivated?.includes(m.id));
 const targets=o.enemies.filter(e=>eligible(o,e)).sort((a,b)=>Number(b.id===targetId)-Number(a.id===targetId)||hexDistance(ship,a)-hexDistance(ship,b)||a.id.localeCompare(b.id)).slice(0,8).map(e=>({...e,owner_id:e.ownerId,public_state:{libraryId:e.libraryId,rolled:!!e.rolled},hullClass:hullProfile(e.libraryId)?.class}));
 const used=new Map(),counts=new Map(),orders=[],criticals=activeLightningCriticals(t);
 for(let step=0;step<16&&charge>0;step++){
  const candidates=[];
  for(const target of targets){
   if(!lineOfSight({shooter:ship,target,units:[...targets,...(o.friendlyPositions??[])]}).clear)continue;
   const mounts=available.filter(m=>checkMountArc({shooter:ship,target,arc:m.arc,sameHexPrevious:ship.sameHexPrevious?.[target.id]??null}).allowed);
   const prongs=mounts.filter(m=>m.weaponId===lightningWeaponId(p)&&(used.get(m.id)??0)<(p.lightning?.[0]?.shotsPerMount??1)).map(m=>m.id);
   for(const profile of p.lightning??[]){
    if(profile.power>charge)continue;
    for(const ids of combinations(prongs,profile.prongs)){
     const score=value(ship,target,profile,condition,o.turn,t,worstLightningCritical(criticals,ids));
     if(score>0)candidates.push({score,power:profile.power,order:{kind:'lightning',mountIds:ids,mode:profile.modes[0],targetId:target.id}});
    }
   }
   if(p.discharge)for(const m of mounts.filter(m=>m.weaponId===dischargeWeaponId(p)&&(counts.get(m.id)??0)<(p.discharge.shotsPerMount??4)))for(let level=1;level<=(p.discharge.levels?.length??3);level++){
    const profile=dischargeLevel(p.discharge,level),power=profile.power;if(power>charge)continue;
    const score=value(ship,target,profile,condition,o.turn,t,null);
    if(score>0)candidates.push({score,power,order:{kind:'discharge',mountId:m.id,powerLevel:level,mode:profile.modes[0],targetId:target.id}});
   }
  }
  // Prefer useful damage now but preserve charge when a cheaper shot is nearly
  // as effective. Target preference is small and never overrides legality.
  candidates.sort((a,b)=>(b.score*(b.order.targetId===targetId?1.15:1)-b.power*.7)-(a.score*(a.order.targetId===targetId?1.15:1)-a.power*.7)||a.power-b.power||JSON.stringify(a.order).localeCompare(JSON.stringify(b.order)));
  let selected=null;
  for(const c of candidates.slice(0,64)){
   const order={...c.order,id:'ai-'+(orders.length+1),role:'offensive',order:orders.filter(x=>x.targetId===c.order.targetId).length+1};
   if(validateOrders([...orders,order])){selected={...c,order};break;}
  }
  if(!selected)break;
  orders.push(selected.order);charge-=selected.power;
  for(const id of selected.order.mountIds??[])used.set(id,(used.get(id)??0)+1);
  if(selected.order.kind==='discharge')counts.set(selected.order.mountId,(counts.get(selected.order.mountId)??0)+1);
 }
 return {...baseline,fire:{shots:[],vorlonOrders:orders}};
}

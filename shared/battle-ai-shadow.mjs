// Tactical policy only. Authoritative Fighter Bomb commands still validate every order.
import {physicalMountArc} from './weapon-targeting.mjs';
import {hexDistance} from './phases.mjs';
import {MAP_PRESETS,boardContains} from './battle-setup.mjs';
const enemies=o=>[...(o.enemies??[]).filter(e=>e.ownerId&&e.ownerId!==o.actorId&&!e.contactOnly&&!e.destroyed&&!e.withdrawn),...(o.enemyFighters??[]).filter(e=>e.owner_id!==o.actorId&&!e.contactOnly&&e.status==='deployed')].filter(e=>Number.isInteger(e.q)&&Number.isInteger(e.r));
// Search is bounded by the printed 10-hex arc, not map size. No hidden contacts.
export function aiShadowBombFire(o,baseline,options,preferredTargetId,{validateOrder=()=>true}={}){
 if(options?.bays){
  let remaining=options.maximum;const orders=[];
  for(const bay of options.bays){
   if(!remaining)break;
   const next=aiShadowBombFire(o,baseline,{...bay,maximum:Math.min(bay.maximum,remaining)},preferredTargetId,{validateOrder:r=>validateOrder([...orders,{...r,hangarId:bay.hangarId}])});
   const order=next!==baseline?next.fire.fighterBomb:null;
   if(order){orders.push({...order,hangarId:bay.hangarId});remaining-=order.count;}
  }
  return orders.length?{...baseline,fire:{...baseline.fire,fighterBomb:orders}}:baseline;
 }
 const u=o.ownShip;
 if(!u||u.owner_id!==o.actorId||!options?.ready||!options.maximum||options.shipId!==u.id)return baseline;
 const targets=enemies(o).sort((a,b)=>Number(b.id===preferredTargetId)-Number(a.id===preferredTargetId)||hexDistance(u,a)-hexDistance(u,b)||a.id.localeCompare(b.id));
 if(!targets.length)return baseline;
 const target=targets[0],map=MAP_PRESETS[o.mapPreset]??MAP_PRESETS.standard,radius=Math.min(10,options.range),candidates=[];
 for(let dq=-radius;dq<=radius;dq++)for(let dr=-radius;dr<=radius;dr++){
  const p={q:u.q+dq,r:u.r+dr},distance=hexDistance(u,p);
  if(distance<1||distance>radius||!boardContains(map,p)||!physicalMountArc({shooter:u,target:p,arc:options.arc}).allowed)continue;
  const remaining=hexDistance(p,target);
  if(remaining>=hexDistance(u,target))continue;
  candidates.push({...p,remaining,distance});
 }
 candidates.sort((a,b)=>a.remaining-b.remaining||a.distance-b.distance||a.q-b.q||a.r-b.r);
 for(const {q,r} of candidates){const order={q,r,count:options.maximum};if(validateOrder(order))return {...baseline,fire:{...baseline.fire,fighterBomb:order}};}
 return baseline;
}
// Reabsorb only eligible linked fighters; avoid provisional overflow and leave
// healthy fighters fighting unless there is no identified enemy remaining.
export function aiShadowRecovery(o,baseline,options){
 const hasEnemy=enemies(o).length>0,remaining=new Map(),orders=[];
 for(const v of options??[])for(const d of v.devices??[])remaining.set(d.systemId,d.capacity);
 for(const v of [...(options??[])].sort((a,b)=>b.transfer-a.transfer||a.id.localeCompare(b.id))){
  if(hasEnemy&&v.transfer<5)continue;
  if(!v.transfer){orders.push({id:v.id,device:null});continue;}
  const device=(v.devices??[]).filter(d=>(remaining.get(d.systemId)??0)>=v.transfer).sort((a,b)=>remaining.get(b.systemId)-remaining.get(a.systemId)||a.systemId.localeCompare(b.systemId))[0];
  if(!device)continue;
  remaining.set(device.systemId,remaining.get(device.systemId)-v.transfer);orders.push({id:v.id,device:device.systemId});
 }
 return orders.length?{...baseline,shadowRecover:orders}:baseline;
}

// Only rendezvous with the living original carrier of an intact linked fighter.
// The same five-point threshold as aiShadowRecovery, and actual free capacity.
export function aiShadowRendezvous(flight,carriers){
 const home=carriers.find(c=>c.id===flight.carrierId&&c.owner_id===flight.owner_id&&c.available===true);
 if(!home)return null;
 const worthReturning=flight.fighters.some(f=>!f.destroyed&&!f.droppedOut&&!f.shadowSevered&&f.damage<12&&home.activeLinks.includes(f.shadowBombLink)&&f.damage+(f.shadowDiffuser?.tendrils??[]).reduce((a,b)=>a+b,0)>=5&&home.capacity>=f.damage+(f.shadowDiffuser?.tendrils??[]).reduce((a,b)=>a+b,0));
 return worthReturning?home.position:null;
}

// Stationary Outpost can only improve its facing, never translate. Reuse
// server-validated movement choices and visible targets, without hidden orders.
export function aiOutpostPivot(o,options,mounts,targetId){
 const u=o.ownShip,target=enemies(o).filter(e=>e.q!==u.q||e.r!==u.r).sort((a,b)=>Number(b.id===targetId)-Number(a.id===targetId)||hexDistance(u,a)-hexDistance(u,b)||a.id.localeCompare(b.id))[0];
 if(!target)return null;
 const score=ship=>mounts.reduce((n,m)=>n+Number(physicalMountArc({shooter:ship,target,arc:m.arc}).allowed),0);
 let best=score(u),action=null;
 for(const group of options)for(const c of group.choices??[]){if(c.action.type!=='outpost-pivot')continue;const value=score(c.position);if(value>best){best=value;action=c.action;}}
 return action?{type:'move',action}:null;
}

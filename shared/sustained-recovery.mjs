// Fastest arc recovery is not quantified in the printed rule. Use the
// fewest travelled hexes, then fewest committed primitives, among legal
// movement paths with uninterrupted LOS. A bounded search fails closed.
import {movementOptions} from './movement-options.mjs';
import {commitMovement} from './movement-commit.mjs';
import {checkMountArc,lineOfSight} from './weapon-targeting.mjs';
import {MAP_PRESETS} from './battle-setup.mjs';
const movement=u=>u.private_state?.trial?.movement;
const cmp=(a,b)=>a[0]-b[0]||a[1]-b[1];
const plus=(a,b)=>[a[0]+b[0],a[1]+b[1]];
function key(u){
 const m=movement(u),{history,version,...state}=m.state;
 return JSON.stringify([u.q,u.r,u.facing,u.speed,state,m.engineThrustSpent,Object.entries(m.thrusterLedger??{}).sort(([a],[b])=>a.localeCompare(b))]);
}
export function recoveryCost(before,after){
 return [Math.max(0,(movement(after)?.state?.moved??0)-(movement(before)?.state?.moved??0)),1];
}
export function shortestArcRecovery(start,{goal,clear,successors,keyOf=key,maxStates=256,maxEdges=4096}){
 if(!clear(start))return {status:'unreachable'};
 const queue=[{unit:start,cost:[0,0]}],best=new Map([[keyOf(start),[0,0]]]);let states=0,edges=0;
 while(queue.length){
  queue.sort((a,b)=>cmp(a.cost,b.cost));const n=queue.shift();
  if(cmp(n.cost,best.get(keyOf(n.unit)))!==0)continue;
  if(goal(n.unit))return {status:'found',cost:n.cost};
  if(++states>maxStates)return {status:'limit'};
  for(const next of successors(n.unit)){
   if(++edges>maxEdges)return {status:'limit'};
   if(!clear(next.unit))continue;
   const cost=plus(n.cost,next.cost),k=keyOf(next.unit),old=best.get(k);
   if(old&&cmp(old,cost)<=0)continue;
   best.set(k,cost);queue.push({unit:next.unit,cost});
  }
 }
 return {status:'unreachable'};
}
export function legalRecoveryStep({before,after,target,record,turn,mapPreset='standard',blockingHexes=[]}){
 if(!movement(before)?.state||movement(before).turn!==turn||!movement(after)?.state)return {allowed:false,reason:'Missing committed movement state'};
 const bounds=MAP_PRESETS[mapPreset];
 const clear=u=>u.q>=0&&u.q<bounds.columns&&u.r>=0&&u.r<bounds.rows&&lineOfSight({shooter:u,target,blockingHexes}).clear;
 const goal=u=>checkMountArc({shooter:u,target,arc:record.arc,sameHexPrevious:record.approach}).allowed;
 const successors=u=>{
  // Enumerate the same server-validated allocations the player can submit.
  // Limit advances to one hex so intermediate LOS is always checked.
  const next=[];
  for(const o of movementOptions(u,turn,mapPreset))for(const c of o.choices){
   if(c.action.type==='advance'&&c.action.hexes!==1)continue;
   try{
    const r=commitMovement({ship:u,turn,action:c.action,mapPreset});
    const v={...u,...r.nextShip,private_state:r.nextPrivateState};
    next.push({unit:v,cost:recoveryCost(u,v)});
   }catch{}
  }
  return next;
 };
 const opts={goal,clear,successors};
 const shortest=shortestArcRecovery(before,opts);
 if(shortest.status!=='found')return {allowed:false,reason:'Fastest recovery not verified: '+shortest.status};
 const remaining=shortestArcRecovery(after,opts);
 if(remaining.status!=='found')return {allowed:false,reason:'Corrective route not verified: '+remaining.status};
 const actual=plus(recoveryCost(before,after),remaining.cost);
 return {allowed:cmp(actual,shortest.cost)===0,reason:'Corrective manoeuvre must follow a shortest legal route',shortest:shortest.cost,remaining:remaining.cost};
}

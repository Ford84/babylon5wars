// Kitchen Sink §§9.9.6, 9.9.8 (printed pp175–176).
// Staged, server-side mine lifecycle. Callers must settle each entry before
// further travel, supply canonical lock-on/defence information and damage
// through the ordinary combat engine. Never send this master state to clients.
import {mineDistance,mineAttackNumber,mineDamage} from './specialist-warfare.mjs';
const need=(v,m)=>{if(!v)throw new RangeError(m);};
const int=(n,min=0)=>Number.isSafeInteger(n)&&n>=min;
const key=v=>typeof v==='string'&&v.length>0&&!['__proto__','constructor','prototype'].includes(v);
const coord=v=>Number.isSafeInteger(v?.q)&&Number.isSafeInteger(v?.r);
const ready=(m,turn)=>m.kind==='dew'&&!m.destroyed&&!m.pending&&(!m.lastFiredTurn||turn-m.lastFiredTurn>=m.rechargeTurns);
const valid=(m,u,turn)=>{
 need(key(m?.id)&&key(m.side)&&coord(m)&&['proximity','captor','dew'].includes(m.kind),'Invalid mine');
 need(key(u?.id)&&key(u.side)&&coord(u)&&['capital','medium','fighter'].includes(u.targetClass)&&int(turn,1),'Invalid mine target');
 need(int(m.range,1),'Invalid mine range');
};
function targetRange(m,u){const n=m.targetRanges?.[u.targetClass];return int(n,1)&&n<=m.range?n:0;}
function qualifies(m,u,range){return !m.destroyed&&!m.pending&&m.side!==u.side&&u.live!==false&&range>0&&mineDistance(m,u)<=range;}
function order(m,u,turn,kind){return {kind,mineId:m.id,targetId:u.id,targetSide:u.side,turn,origin:{q:m.q,r:m.r},entry:{q:u.q,r:u.r},...(kind==='proximity'?{damage:m.damage,requiresDefenderFighterChoice:u.targetClass==='fighter'&&u.isFlight===true}:{})};}
// Movement input is a SINGLE entered hex. No look-ahead across the remaining
// path: immediate damage may stop a unit before it reaches another mine.
export function mineEntryTrigger(mine,unit,turn,{lockOn=true}={}){
 valid(mine,unit,turn);need(typeof lockOn==='boolean','Invalid lock-on result');
 if(mine.kind==='dew'||mine.active)return null;
 let range=targetRange(mine,unit);
 if(mine.kind==='captor'&&!lockOn)range=Math.min(range,Math.floor(mine.range/2));
 if(!qualifies(mine,unit,range))return null;
 const pending=order(mine,unit,turn,mine.kind);
 return {mine:{...mine,active:true,pending},event:pending,immediate:mine.kind==='proximity',interceptable:mine.kind==='captor'};
}
// DEW selects the first eligible unit to FINISH movement, not a unit merely
// crossing the range. An explicit ordered caller is required.
export function mineMovementEnd(mine,unit,turn,{lockOn=true}={}){
 valid(mine,unit,turn);need(typeof lockOn==='boolean','Invalid lock-on result');
 if(mine.kind!=='dew')return null;
 need(int(mine.rechargeTurns,1),'DEW weapon recharge must be source-reviewed');
 if(!ready(mine,turn))return null;
 let range=targetRange(mine,unit);
 if(!lockOn)range=Math.min(range,Math.floor(mine.range/2));
 if(!qualifies(mine,unit,range))return null;
 const pending=order(mine,unit,turn,'dew');
 return {mine:{...mine,active:true,pending},event:pending,immediate:false,interceptable:true};
}
// Proximity damage is guaranteed and cannot be intercepted. The defender
// selects an affected fighter, and the normal damage engine handles shields.
export function settleProximity(mine,{targetId,turn,damageApplied}){
 const p=mine?.pending;need(p?.kind==='proximity'&&p.targetId===targetId&&p.turn===turn&&damageApplied===true,'Resolve the immediate proximity damage first');
 const next={...mine,destroyed:true};delete next.pending;return next;
}
// Captor impact is the ballistic impact tier: no range penalty and no
// degradation of defensive fire. No rechecking target range after launch.
export function captorImpactNumber(mine,{targetId,turn,defence,defensiveEW=0,interception=0}){
 const p=mine?.pending;
 need(p?.kind==='captor'&&p.targetId===targetId&&p.turn===turn&&!mine.destroyed,'No pending captor attack');
 need(int(defence)&&int(defensiveEW)&&Number.isSafeInteger(interception)&&interception<=0&&Number.isSafeInteger(mine.accuracy),'Invalid captor modifiers');
 return defence+mine.accuracy-defensiveEW+interception;
}
export function settleCaptor(mine,{targetId,turn,roll,defence,defensiveEW=0,interception=0}){
 need(int(roll,1)&&roll<=20,'Invalid captor die');
 const toHit=captorImpactNumber(mine,{targetId,turn,defence,defensiveEW,interception}),hit=roll<=toHit;
 const next={...mine,destroyed:true};delete next.pending;
 return {mine:next,toHit,hit,damage:hit?mine.damage:0,origin:mine.pending.origin,defensiveDegradation:false};
}
// The caller calculates the DEW weapon's ordinary to-hit with the reviewed
// weapon card, current target and canonical defensive modifiers. No shot at
// <=0; a missed actual shot still spends readiness. Activation stays visible.
export function settleDew(mine,{targetId,turn,toHit,roll=null}){
 const p=mine?.pending;need(p?.kind==='dew'&&p.targetId===targetId&&p.turn===turn&&!mine.destroyed,'No pending DEW attack');
 need(Number.isSafeInteger(toHit),'Invalid DEW hit number');
 const next={...mine};delete next.pending;
 if(toHit<=0){need(roll===null,'DEW must not roll an impossible shot');return {mine:next,fired:false,hit:false};}
 need(int(roll,1)&&roll<=20,'Invalid DEW die');next.lastFiredTurn=turn;
 return {mine:next,fired:true,hit:roll<=toHit,toHit,origin:p.origin};
}
// Enemy target visibility must come from authoritative side contact records.
// Damage is an already rolled volley, not an amount provided by the client.
export function settleShotAtMine(mine,{visible,rangePenalty,fireControl,generalLock=0,specificEW=0,damaging=true,proximity=false,roll,damage}){
 need(!mine.destroyed&&!mine.pending,'Mine is no longer a stationary target');
 need(int(roll,1)&&roll<=20&&int(damage),'Invalid mine-target shot');
 const toHit=mineAttackNumber({mine,visible,rangePenalty,fireControl,generalLock,specificEW,damaging,proximity});
 const hit=roll<=toHit;
 return {mine:hit?mineDamage(mine,damage):{...mine},hit,toHit,damage:hit?damage:0};
}

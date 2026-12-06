// Deterministic stationary ship-fire benchmark. No new combat rules.
import {createBattle,requiredActors,executeResearchStep,RULES_REVISION} from '../../../shared/automated-battle.mjs';
import {hullProfile} from '../../../shared/hull-registry.mjs';
import {newVorchanTrialState} from '../../../shared/vorchan-trial-library.mjs';
import {effectiveCondition} from '../../../shared/ship-condition.mjs';
import {validateFireDeclaration,validateDefensiveAssignment} from '../../../shared/fire-orders.mjs';
import {weaponReadiness} from '../../../shared/weapon-readiness.mjs';
import {independentGunCount} from '../../../shared/independent-guns.mjs';
import {variableRate} from '../../../shared/weapon-rate-of-fire.mjs';
import {hexDistance} from '../../../shared/phases.mjs';
import {boardContains,MAP_PRESETS} from '../../../shared/battle-setup.mjs';
export const BALANCE_VERSION='stationary-duel-1';
export const BALANCE_LIMITS=Object.freeze({maxPairs:12,maxTurns:6,maxActions:2500,ranges:[3,6,12]});
const sum=a=>a.reduce((s,x)=>s+x,0);
const trial=x=>x.private_state.trial;
const int=(n,lo,hi)=>Number.isSafeInteger(n)&&n>=lo&&n<=hi;
export function seededDie(seed){
 if(!int(seed,0,4294967295))throw new RangeError('Seed must be an unsigned 32-bit integer');
 let x=seed>>>0;
 return sides=>{if(!int(sides,2,1000))throw new RangeError('Invalid die');const limit=Math.floor(4294967296/sides)*sides;let v;do{x=(x+0x6D2B79F5)>>>0;let z=x;z=Math.imul(z^(z>>>15),z|1);z^=z+Math.imul(z^(z>>>7),z|61);v=(z^(z>>>14))>>>0;}while(v>=limit);return v%sides+1;};
}
export function balanceConfig(c={}){
 const seed=c.seed??42,pairs=c.pairs??3,turns=c.turns??3,range=c.range??6;
 if(!int(seed,0,4294967295)||!int(pairs,1,BALANCE_LIMITS.maxPairs)||!int(turns,1,BALANCE_LIMITS.maxTurns)||!BALANCE_LIMITS.ranges.includes(range))throw new RangeError('Invalid balance test settings');
 return {seed,pairs,turns,range};
}
function chooseFire({state:s,actorId,ship,ships,command}){
 const source=ships.find(x=>x.id===ship.id),target=ships.find(x=>x.owner_id!==actorId&&!effectiveCondition(trial(x),s.turn).shipDestroyed),h=hullProfile(trial(source).libraryId);
 if(!target)return command;
 const shots=[];let order=1;
 for(const m of h.weaponMounts){
  const w=h.weapons.find(w=>w.id===m.weaponId);
  const modes=w.modes.filter(mode=>!['Defensive','Sustained','Piercing'].includes(mode));
  // Choose the longest currently ready printed interval, then first supported offensive mode.
  const rates=variableRate(w)?[...new Set(w.firingOptions.map(o=>o.turns))].sort((a,b)=>b-a):[null];
  for(let gun=1;gun<=independentGunCount(w);gun++){
   let chosen=null;
   for(const rate of rates){
    for(const mode of modes){
     const shot={shipId:source.id,targetId:target.id,mountId:m.id,gun,role:'offensive',order,mode,...(rate==null?{}:{rateOfFireTurns:rate})};
     if(!weaponReadiness({mountId:m.id,gun,turn:s.turn,trial:trial(source),mode,rateOfFireTurns:rate}).ready)continue;
     try{validateFireDeclaration({playerId:actorId,ships,fire:{shots:[shot]},turn:s.turn,ewSnapshot:s.ewSnapshot,elintDisruptions:s.elintDisruptions});chosen=shot;break;}catch(e){if(!(e instanceof RangeError))throw e;}
    }if(chosen)break;
   }
   if(chosen){shots.push(chosen);order++;continue;}
   // Out-of-arc or defensive-only weapons may reserve interception if legal.
   if(!w.intercept)continue;
   for(const rate of rates){
    const mode=w.modes.includes('Defensive')?'Defensive':w.modes[0];
    const shot={shipId:source.id,mountId:m.id,gun,role:'defensive',mode,...(rate==null?{}:{rateOfFireTurns:rate})};
    if(!weaponReadiness({mountId:m.id,gun,turn:s.turn,trial:trial(source),mode,rateOfFireTurns:rate}).ready)continue;
    try{validateFireDeclaration({playerId:actorId,ships,fire:{shots:[shot]},turn:s.turn,ewSnapshot:s.ewSnapshot,elintDisruptions:s.elintDisruptions});shots.push(shot);break;}catch(e){if(!(e instanceof RangeError))throw e;}
   }
  }
 }
 return {...command,fire:{shots}};
}
function policy(ctx){
 const {state:s,actorId,ship,command,ships}=ctx;
 if(command.type==='fire')return chooseFire(ctx);
 if(command.type==='ew'&&!command.commandSystemId){
  const e=effectiveCondition(trial(ship),s.turn);
  if(!e.ewLock){const available=e.sensorStrength+(e.sensorStrength>0?(trial(ship).powerAllocation?.extraEW??0):0),target=ships.find(x=>x.owner_id!==actorId),n=Math.floor(available/2);return {...command,defensive:available-n,offensive:target&&n?{[target.id]:n}:{}};}
 }
 if(command.type==='defence'){
  const reserved=s.declarations.filter(d=>d.playerId===actorId).flatMap(d=>d.fire.shots.filter(x=>x.role==='defensive'));
  const attacks=s.declarations.filter(d=>d.playerId!==actorId).flatMap(d=>d.fire.shots.filter(x=>x.role==='offensive'));
  const assignments=[];const used=new Set();
  for(const d of reserved)for(const a of attacks){
   const attackId=a.shipId+':'+a.mountId+':'+a.gun;if(used.has(attackId))continue;
   const item={shipId:d.shipId,mountId:d.mountId,gun:d.gun,attackId};
   try{validateDefensiveAssignment({playerId:actorId,ships,declarations:s.declarations,assignments:[...assignments,item],directions:command.directions});assignments.push(item);used.add(attackId);break;}catch(e){if(!(e instanceof RangeError))throw e;}
  }
  return {...command,assignments};
 }
 return command;
}
const metric=()=>({shots:0,hits:0,rawDamage:0,damageReceived:0,damageFraction:0,damageInflicted:0,survived:true,powerTurns:0,shutdownTurns:0,deactivatedSystemTurns:0});
export function simulateBalanceDuel(hull,reference,config,index){
 const c=balanceConfig(config);
 if(!int(index,0,c.pairs*2-1)||!hull.experimentalTest||hullProfile(hull.id)!==hull||reference.id!==hull.experimentalTest.referenceId||reference.dataRevision!==hull.experimentalTest.referenceRevision)throw new RangeError('Missing scoped approved hull or matching reference');
 // Same seed per mirrored pair; the side assignment reverses (not a claim of independent draws).
 const seed=(c.seed+Math.imul(Math.floor(index/2),2654435761))>>>0,die=seededDie(seed),flip=index%2===1;
 const left={q:4,r:20,facing:0},right={q:4+c.range,r:20-c.range,facing:3};
 if(!boardContains(MAP_PRESETS['standard-rect'],left)||!boardContains(MAP_PRESETS['standard-rect'],right)||hexDistance(left,right)!==c.range)throw Error('Invalid benchmark geometry');
 const sides=flip?[reference,hull]:[hull,reference],players=[{user_id:'p1'},{user_id:'p2'}],rows=sides.map((h,i)=>{
  const p=i?right:left,id=i?'b':'a',owner_id=players[i].user_id;
  return {id,owner_id,label:h.name,...p,speed:0,private_state:{trial:{...newVorchanTrialState(id,owner_id,p.q,p.r,p.facing),libraryId:h.id,shipDataRevision:h.dataRevision,fighterFlights:{},fighterComplement:[]}}};
 });
 let s=createBattle(rows,players,'standard-rect',{combatFlow:'guided',operations:false,interactiveDice:false,initialDie:die});
 const ids={custom:flip?'b':'a',reference:flip?'a':'b'},metrics={custom:metric(),reference:metric()},byId=new Map(Object.entries(ids).map(([k,id])=>[id,metrics[k]]));
 let actions=0;
 while(s.status==='active'&&s.turn<=c.turns){
  if(++actions>BALANCE_LIMITS.maxActions)throw Error('Research action cap reached at '+s.phase+' turn '+s.turn);
  const actor=requiredActors(s)[0];if(!actor)throw Error('No required actor at '+s.phase);
  s.journal=[];
  s=executeResearchStep(s,actor,policy,die);
  for(const event of s.journal){
   if(event.type==='weapons_fired')for(const a of event.attacks??[]){const m=byId.get(a.shipId);if(m){m.shots++;if(a.hit)m.hits++;if(!a.damageDiscarded)m.rawDamage+=Number.isFinite(a.damage)?a.damage:0;}}
   if(event.type==='power_committed'){const m=byId.get(event.shipId);if(m){m.powerTurns++;m.shutdownTurns+=Number(!!event.allocation?.reactorShutdown);m.deactivatedSystemTurns+=event.allocation?.deactivated?.length??0;}}
  }
 }
 for(const [key,id] of Object.entries(ids)){
  const ship=s.ships.find(x=>x.id===id),h=hullProfile(trial(ship).libraryId),m=metrics[key],d=trial(ship).condition.damage;
  m.damageReceived=sum(Object.values(d.tracks).map(t=>t.marked??0));m.damageFraction=m.damageReceived/sum(h.scs.systems.map(x=>x.boxes));m.survived=!effectiveCondition(trial(ship),s.turn).shipDestroyed&&!ship.withdrawn;
 }
 metrics.custom.damageInflicted=metrics.reference.damageReceived;metrics.reference.damageInflicted=metrics.custom.damageReceived;
 const winner=s.status==='finished'?(s.winner===rows.find(x=>x.id===ids.custom).owner_id?'custom':s.winner?'reference':'mutual-destruction'):'turn-limit';
 return {index,seed,mirrored:flip,turnsCompleted:s.status==='finished'?Math.min(s.turn,c.turns):Math.min(s.turn-1,c.turns),winner,actions,...metrics};
}
export function summariseBalance(hull,reference,config,results){
 const c=balanceConfig(config),good=results.filter(r=>!r.error),failed=results.filter(r=>r.error);
 const avg=(k,v)=>good.length?sum(good.map(r=>r[k][v]))/good.length:null;
 const side=(k,h)=>({id:h.id,name:h.name,revision:h.dataRevision,combatPoints:h.combatPoints,survivalRate:avg(k,'survived'),meanShots:avg(k,'shots'),meanHits:avg(k,'hits'),meanRawDamage:avg(k,'rawDamage'),meanDamageInflicted:avg(k,'damageInflicted'),meanDamageReceived:avg(k,'damageReceived'),meanDamageFraction:avg(k,'damageFraction'),damagePer100CP:good.length?100*avg(k,'damageInflicted')/h.combatPoints:null,meanShutdownTurns:avg(k,'shutdownTurns'),meanDeactivatedSystemTurns:avg(k,'deactivatedSystemTurns')});
 return {version:BALANCE_VERSION,rulesRevision:RULES_REVISION,config:c,requested:c.pairs*2,completed:good.length,failed:failed.length,complete:good.length===c.pairs*2,custom:side('custom',hull),reference:side('reference',reference),outcomes:Object.fromEntries(['custom','reference','mutual-destruction','turn-limit'].map(k=>[k,good.filter(r=>r.winner===k).length])),results,limitations:['Stationary bow-to-bow ships; no tactical movement or purchased thrust.','No fighters, ballistic launches, jump or boarding operations; sustained and piercing modes excluded. Hull-only CP excludes separately purchased fighters.','Half EW offensive, remainder defensive when unlocked; longest ready firing interval, deterministic defender choices.','Mirrored pairs share seeds; outcomes are not independent trials.','Damage inflicted is remaining marked enemy hull boxes, including indirect destruction, not raw weapon damage.','Turn-limit outcomes are censored, not victories. No automatic CP calibration or approval.']};
}

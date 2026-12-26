import {ballisticInterceptionValue,saturationInterceptionValue} from './ai-ballistic-value.mjs';
import {fighterDefensiveReserve,resolveFighterDefensiveFire} from './fighter-defensive-fire.mjs';
import {planFighterLaunches} from './partial-fighter-launch.mjs';
import {validateCarrierBayOrders} from './carrier-bay-operations.mjs';
import {configuredCarrierHull} from './hangar-bays.mjs';
import {shipAIRole} from './battle-ai-roles.mjs';
import {hullProfile} from './hull-registry.mjs';
import {fighterMovementOptions,moveFighter,fighterCombatPivot} from './small-craft-movement.mjs';
import {fighterFlightData} from './centauri-combat-data.mjs';
import {fighterWeaponReadiness,fighterOrderKeys} from './fighter-weapons.mjs';
import {fighterWeaponArc,fighterTargeting} from './fighter-targeting.mjs';
import {fighterShipPreview} from './fighter-ship-combat.mjs';
import {isVorlonAssaultFighter} from './vorlon-assault-fighter.mjs';
import {enormousBlockingHexes,bearingDegrees,lineOfSight} from './weapon-targeting.mjs';
import {hexDistance} from './phases.mjs';
import {advanceHex,movementHeading} from './movement-rules.mjs';
import {MAP_PRESETS,boardContains} from './battle-setup.mjs';

export function aiHangarCommand(ship,options,baseline,hasEnemy,{ownFlights=[],validateTransfer=()=>true}={}){
 if(options.autonomousShuttleOperation?.kind==='carrier-transfer'||!options.available||!options.rate)return baseline;
 const t=ship.private_state.trial,h=configuredCarrierHull(hullProfile(t.libraryId),t.hangarConversions);
 const vorlon=h?.faction==='Vorlon Empire',stationary=shipAIRole(h)==='stationary-combat',preserve=vorlon||stationary;
 const damaged=(id,slot)=>{const f=ownFlights.find(x=>x.id===id),x=f?.fighters.find(x=>x.slot===slot);return !!x&&(x.pilot==='injured'||x.damage>=Math.ceil(fighterFlightData(f.flightType).structureBoxes*.4));};
 // An armed installation launches its available combat air patrol at the first
 // legal hangar opportunity, even before a hostile target is detected.
 const openingLaunch=stationary&&(options.fighterAboard??[]).some(f=>f.activeSlots.some(slot=>!damaged(f.id,slot)));
 // Mandatory losses must be resolved in the same transaction, not prevent
 // launches from surviving bays. Never select a slot already marked for loss.
 const losses=new Set(baseline.loss??[]);
 if(options.lossRequired>losses.size)return baseline;
 const recover=[];
 if(preserve&&!openingLaunch)for(const x of (options.fighterSupport?.recover??[]).filter(x=>!hasEnemy||damaged(x.flightId,x.slot)).sort((a,b)=>Number(!!b.individual)-Number(!!a.individual)||a.id.localeCompare(b.id))){
  if(recover.length>=options.rate)break;
  if(validateTransfer({...baseline,recoverFighters:[...recover,x.id]}))recover.push(x.id);
 }
 const candidates=(hasEnemy||openingLaunch)?(options.fighterAboard??[]).flatMap(f=>f.activeSlots.filter(slot=>!preserve||!damaged(f.id,slot)).map(slot=>f.id+':'+slot)).filter(id=>!losses.has(id)).sort():[];
 let selected=[];
 for(const id of candidates){
  if(selected.length+recover.length>=options.rate)break;
  const slots=[...selected,id];
  try{
   planFighterLaunches(options,{launchFighterSlots:slots,loss:baseline.loss??[]});
   validateCarrierBayOrders(h,options,{loss:baseline.loss??[],launch:[],launchFighters:[],launchFighterSlots:slots,recover:[],tractorRecover:[],recoverFighters:recover});
   if(validateTransfer({...baseline,launchFighterSlots:slots,recoverFighters:recover}))selected=slots;
  }catch(e){if(!(e instanceof RangeError))throw e;}
 }
 return selected.length||recover.length?{...baseline,...(selected.length?{launchFighterSlots:selected}:{}),...(recover.length?{recoverFighters:recover}:{})}:baseline;
}
const shipTargets=o=>o.enemies.filter(e=>e.ownerId!==o.actorId&&!e.contactOnly&&!e.destroyed&&!e.withdrawn&&hullProfile(e.libraryId)).map(e=>({...e,owner_id:e.ownerId,public_state:{libraryId:e.libraryId,rolled:!!e.rolled}}));
const targets=o=>[...shipTargets(o),...(o.enemyFighters??[]).filter(f=>f.owner_id!==o.actorId&&f.status==='deployed'&&!f.contactOnly)];
const nearest=(f,ts)=>[...ts].sort((a,b)=>hexDistance(f,a)-hexDistance(f,b)||a.id.localeCompare(b.id))[0];
function bearingError(f,t){const angle=bearingDegrees(f,t).angle;if(!Number.isFinite(angle))return 180;const d=((angle-(-60+60*f.facing))%360+360)%360;return Math.min(d,360-d);}
function endpoint(f,map){let p={q:f.q,r:f.r};for(let i=0;i<f.movement.remaining;i++){p=advanceHex(p,movementHeading(f));if(!boardContains(map,p))return null;}return {...f,...p};}
function positionScore(f,t,map,recovering=false){const end=endpoint(f,map);if(!end)return -10000;const distance=hexDistance(end,t),individual=isVorlonAssaultFighter(fighterFlightData(f.flightType));if(recovering){const headingPenalty=t.speed!==0&&movementHeading(end)!==movementHeading(t)?2:0;const approachPenalty=distance>0?bearingError({...end,facing:movementHeading({...end,speed:end.speed||1})},t)/30:0;return -5*distance-headingPenalty-approachPenalty-2*Math.max(0,Math.abs(t.speed)-Math.abs(end.speed))-.6*Math.abs(Math.abs(end.speed)-Math.abs(t.speed))-f.movement.spent*.2;}return -3*Math.abs(distance-(individual?2:1))-bearingError(end,t)/30-f.movement.spent*.3-Math.abs(f.speed)*.15;}
export function stationFighterTarget(flight,enemies,home){
 if(!home)return nearest(flight,enemies);
 return [...enemies].filter(e=>hexDistance(home,e)<=15).sort((a,b)=>Number(b.kind==='fighter-flight')-Number(a.kind==='fighter-flight')||hexDistance(home,a)-hexDistance(home,b)||hexDistance(flight,a)-hexDistance(flight,b)||a.id.localeCompare(b.id))[0]??home;
}
export function aiFighterMovement(o,flight,baseline,{nebula=false,recoveryCarrier=null,stationHome=null}={}){
 const target=recoveryCarrier??stationFighterTarget(flight,targets(o),stationHome),map=MAP_PRESETS[o.mapPreset]??MAP_PRESETS.standard,recovering=!!recoveryCarrier;
 if(!target||!flight.movement)return baseline;
 const initial=positionScore(flight,target,map,recovering);
 const candidates=[];
 for(const {action} of fighterMovementOptions(flight)){
  if(!['advance','speed','turn','slide','pivot'].includes(action.type))continue;
  try{
   const next=moveFighter(flight,action,{nebula});
   if(action.type==='speed'&&(next.speed<0||next.speed>8))continue;
   const score=positionScore(next,target,map,recovering);
   candidates.push({action,score});
  }catch(e){if(!(e instanceof RangeError))throw e;}
 }
 candidates.sort((a,b)=>b.score-a.score||JSON.stringify(a.action).localeCompare(JSON.stringify(b.action)));
 return candidates[0]?.score>initial+.05?{type:'move',action:candidates[0].action}:baseline;
}
export function aiFighterPivot(o,flight){
 const target=nearest(flight,targets(o));if(!target)return null;
 const initial=bearingError(flight,target),choices=[];
 for(const steps of [-3,-2,-1,1,2,3])try{const f=fighterCombatPivot(flight,steps);choices.push({steps,error:bearingError(f,target)});}catch(e){if(!(e instanceof RangeError))throw e;}
 choices.sort((a,b)=>a.error-b.error||Math.abs(a.steps)-Math.abs(b.steps)||a.steps-b.steps);
 return choices[0]?.error<initial?{type:'fighter-combat-pivot',unitId:flight.id,steps:choices[0].steps}:null;
}
// Scores use public geometry and the existing preview. An exact, small
// slot-subset search prevents double-spending independent/combined shots.
function expectedFighterDamage(w){
 if(Number.isFinite(w.fixedDamage))return w.fixedDamage;
 const m=/^(\d+)d(\d+)([+-]\d+)?$/i.exec(w.damage??'');
 return m?Number(m[1])*(Number(m[2])+1)/2+Number(m[3]??0):0;
}
export function aiFighterOrders(o,flights,{validateOrder=()=>true,ballisticAttacks=[],firstOneRules={},stationHomes={}}={}){
 const enemies=targets(o),blockingHexes=enormousBlockingHexes([...enemies,...(o.friendlyPositions??[])]),orders=[],predictedCoverage=new Map();
 for(const f of flights.filter(x=>x.owner_id===o.actorId&&x.status==='deployed')){
  const stationary=!!stationHomes[f.carrierId];
  const data=fighterFlightData(f.flightType),options=fighterWeaponReadiness(data,f,o.turn).filter(w=>w.ready&&!w.snapFire),individual=isVorlonAssaultFighter(data);
  const ranked=[...enemies].sort((a,b)=>hexDistance(f,a)-hexDistance(f,b)||a.id.localeCompare(b.id)).slice(0,8),choices=[];
  for(const w of options){
   let best=null;
   for(const target of ranked)try{
    if(!fighterWeaponArc(f,target,bearingDegrees(f,target),w)||!lineOfSight({shooter:f,target,blockingHexes}).clear)continue;
    const order={attackerId:f.id,targetId:target.id,weaponId:w.id};
    if(!validateOrder(order))continue;
    const preview=target.kind==='fighter-flight'?fighterTargeting: fighterShipPreview;
    const opts={weaponId:w.id,turn:o.turn,blockingHexes};
    const initial=preview(f,target,opts);
    if(!initial.allowed)continue;
    const scores=(initial.incoming?.requiresChoice?initial.incoming.choices.map(direction=>preview(f,target,{...opts,defenderDirection:direction}).chanceToHit):[initial.chanceToHit]).filter(Number.isFinite);
    const hit=Math.max(0,Math.min(20,Math.min(...scores)));
    const damage=expectedFighterDamage(w);
    if(hit<=0||damage<=0)continue;
    const score=hit*damage/20*(w.guns??1)*(stationHomes[f.carrierId]&&target.kind==='fighter-flight'?2:1);
    if(!best||score>best.score)best={order,score,keys:fighterOrderKeys(f,data,w.id)};
   }catch(e){if(!(e instanceof RangeError))throw e;}
   if(best)choices.push(best);
   const defensive={attackerId:f.id,weaponId:w.id,role:'defensive',defensiveInterceptMission:true};
   let prevented=0;
   const allocations=aiFighterBallisticAssignments([f],[defensive],ballisticAttacks,o.turn,firstOneRules,stationary?new Map(predictedCoverage):new Map(),stationary?value=>{prevented+=value;}:null);
   const defensiveScore=stationary?prevented:allocations.length*4;
   if(allocations.length&&defensiveScore>0)choices.push({order:defensive,score:defensiveScore,keys:fighterOrderKeys(f,data,w.id)});
  }
  // All current individual weapons have four shared slots (seven modes).
  // Ordinary flights keep the same shared-key rule, including tail guns.
  let plans=[{orders:[],keys:new Set(),score:0}];
  for(const c of choices){
   const added=plans.filter(x=>c.keys.every(k=>!x.keys.has(k))).map(x=>{
    const next=[...x.orders,c.order];
    let score=x.score+c.score;
    if(stationary&&c.order.role==='defensive'){
     const offensiveScore=next.filter(order=>order.role!=='defensive').reduce((n,order)=>n+(choices.find(choice=>choice.order===order)?.score??0),0);
     let prevented=0;
     aiFighterBallisticAssignments([f],next,ballisticAttacks,o.turn,firstOneRules,new Map(predictedCoverage),value=>{prevented+=value;});
     score=offensiveScore+prevented;
    }
    return {orders:next,keys:new Set([...x.keys,...c.keys]),score};
   });
   plans=[...plans,...added].sort((a,b)=>b.score-a.score||b.orders.length-a.orders.length||JSON.stringify(a.orders).localeCompare(JSON.stringify(b.orders))).slice(0,64);
  }
  orders.push(...plans[0].orders);
  // Commit only the winning plan; speculative candidates never consume coverage.
  aiFighterBallisticAssignments([f],plans[0].orders,ballisticAttacks,o.turn,firstOneRules,predictedCoverage,stationary?()=>{}:null);
 }
 return orders;
}

// Use the authoritative defensive resolver to check each candidate group.
export function aiFighterBallisticAssignments(flights,orders,attacks,turn,firstOneRules={},coverage=new Map(),onValue=null){
 const out=[],used=new Set();
 for(const o of orders.filter(x=>x.role==='defensive'&&x.defensiveInterceptMission)){
  const flight=flights.find(f=>f.id===o.attackerId);if(!flight)continue;
  try{
   const reserve=fighterDefensiveReserve(flight,turn,o.weaponId);
   for(const group of reserve.groups){
    if(used.has(group.id))continue;
    const ranked=attacks.flatMap(attack=>{
     try{
      const result=resolveFighterDefensiveFire({flight,turn,weaponId:o.weaponId,assignments:[{groupId:group.id,attackId:attack.id}],attacks:[attack],defensiveInterceptMission:true,firstOneRules});
      const m=result.modifiers[attack.id],covered=coverage.get(attack.id)??{automatic:0,modifier:0},remaining=Math.max(0,(attack.count??1)-covered.automatic),automatic=m.contributions.filter(c=>c.automaticIntercept).length;
      const estimate={...attack,count:attack.count??1},delta={modifier:covered.modifier,automatic:covered.automatic,gain:Math.max(0,-m.total),automaticGain:automatic};
      const score=onValue&&!Number.isSafeInteger(estimate.targetNumber)?Array.from({length:20},(_,i)=>saturationInterceptionValue({...estimate,...delta,targetNumber:i+1})).reduce((a,b)=>a+b,0)/20:ballisticInterceptionValue(estimate,delta);
      return [{attack,automatic,score,value:delta.gain}];
     }catch(e){if(e instanceof RangeError)return [];throw e;}
    }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.attack.id.localeCompare(b.attack.id));
    if(ranked.length){const x=ranked[0];onValue?.(x.score);out.push({flightId:flight.id,groupId:group.id,attackId:x.attack.id});used.add(group.id);const old=coverage.get(x.attack.id)??{automatic:0,modifier:0};coverage.set(x.attack.id,{...old,automatic:old.automatic+x.automatic,modifier:old.modifier+x.value});}
   }
  }catch(e){if(!(e instanceof RangeError))throw e;}
 }
 return out;
}

import {hangarGrappleOptions} from './hangar-grapple.mjs';
import {interruptFighterHangar} from './fighter-hangar.mjs';
import {interruptHangarOperations} from './hangar-duration.mjs';
import {refreshPods} from './breaching-pod-battle.mjs';
import {sourceGrapple,refreshGrapples,grappleTransferOptions} from './grappling-claw-battle.mjs';
import {incomingBallisticShips} from './ballistic-ship-tier.mjs';
import {ballisticProfile} from './ballistic-battle.mjs';
import {independentGunCount} from './array-weapons.mjs';
import {shotTargets} from './pulse-target-interface.mjs';
import {fighterDefensiveReserve,resolveFighterDefensiveFire} from './fighter-defensive-fire.mjs';
import {weaponTypeForRecord} from './weapon-types.mjs';
import {incomingShipAspects} from './small-craft-pulse.mjs';
import {battleShieldDecisions} from './shield-decisions.mjs';
import {tractorTargetLink} from './battle-tractors.mjs';
import {activeCombatFlyers} from './flyer-shuttle.mjs';
import {facingDirections as flyerDirections} from './weapon-targeting.mjs';
import {advancedFireReadiness,verifiedSustainedConditions} from './advanced-fire-resolution.mjs';
import {adaptiveDecisionRequired,commitAdaptiveDecision} from './advanced-defences.mjs';
import {activeSmallCraft,jumpAvailability,jumpCheck,hangarOptions,currentMover} from './vorchan-operations.mjs';
import {hullProfile} from './vorchar.mjs';
import {fixedEWForUnits,elintBudget} from './elint.mjs';
import {movementOptions} from './movement-options.mjs';
import {weaponReadiness} from './weapon-readiness.mjs';
import {facingDirections,checkMountArc as __arc} from './weapon-targeting.mjs';
import {validateDefensiveAssignment} from './fire-orders.mjs';
import {attackId} from './weapon-resolution.mjs';
import {effectiveCondition} from './ship-condition.mjs';
const trial=x=>x.private_state.trial;
const live=(x,t)=>!x.withdrawn&&!effectiveCondition(trial(x),t).shipDestroyed;
const record=(s,type,details)=>{s.journal.push({turn:s.turn,phase:s.phase,type,...details});};
export function advanceAutomaticPhases(s,die,{members,next,markShip,checkVictory,startMovement,completeTurn,attackShips,finishEW,requiredActors,beginFighterOrders,combat}){
 // Iterate only through phases whose remaining work has no player decision.
 for(let step=0;step<12&&s.status==='active';step++){
  if(s.carrierEscape||s.ballisticPending||s.grapplePending||s.podPending)break;
  refreshPods(s);refreshGrapples(s);
  const phase=s.phase;let changed=false;
  // Ship-only phases must not require orders from owners without operational ships.
  if(s.operations&&['power','ew_commit','jump_formation','vortex_closure','hangar'].includes(phase)){
   for(const id of new Set([...s.ships,...activeSmallCraft(s)].map(x=>x.owner_id)))if(!s.ships.some(x=>x.owner_id===id&&live(x,s.turn))&&!s.locks[id]){s.locks[id]=true;changed=true;}
  }
  if(phase==='power'&&members(s).every(p=>s.locks[p])){next(s,'initiative');continue;}
  if(s.operations&&phase==='jump_formation'){
   for(const ship of s.ships.filter(x=>!['shuttle','fighter-flight'].includes(x.kind)&&live(x,s.turn)&&!s.locks[x.owner_id]&&!s.unitPhaseLocks?.[x.id]))if(!jumpAvailability(s,ship).ready){const p=s.jumpPoints.find(p=>p.shipId===ship.id&&p.status==='open');if(p&&hullProfile(trial(ship).libraryId).jumpDelay&&!effectiveCondition(trial(ship),s.turn).powerOff&&!effectiveCondition(trial(ship),s.turn).destroyedSystems.includes('jump_aft_centre'))jumpCheck(s,ship,die);markShip(s,ship);changed=true;}
   if(checkVictory(s)){changed=true;}else if(members(s).every(p=>s.locks[p])){startMovement(s,die);changed=true;}
  }else if(s.operations&&phase==='vortex_closure'){
   for(const ship of s.ships.filter(x=>!['shuttle','fighter-flight'].includes(x.kind)&&live(x,s.turn)&&!s.locks[x.owner_id]&&!s.unitPhaseLocks?.[x.id]))if(!s.jumpPoints.some(p=>p.shipId===ship.id&&p.status==='open'&&p.activeTurn<=s.turn)){markShip(s,ship);changed=true;}
   if(members(s).every(p=>s.locks[p])){next(s,'hangar');changed=true;}
  }else if(s.operations&&phase==='hangar'){
   for(const ship of s.ships.filter(x=>!['shuttle','fighter-flight'].includes(x.kind)&&live(x,s.turn)&&!s.locks[x.owner_id]&&!s.unitPhaseLocks?.[x.id])){const o=hangarOptions(s,ship);if(!o.lossRequired&&(!o.available||!o.aboard.length&&!o.recover.length&&!o.fighterAboard.length&&!o.tractorRecover?.length&&!o.fighterSupport.recover.length&&!o.fighterSupport.ammo.length&&!o.fighterSupport.pilots.length&&!o.fighterSupport.combine.length)){if(!o.available){interruptHangarOperations(s,ship);interruptFighterHangar(s,ship);}markShip(s,ship);changed=true;}}
   if(members(s).every(p=>s.locks[p])){completeTurn(s);changed=true;}
  }else if(phase==='ew_commit'){
   for(const ship of s.ships.filter(x=>!['shuttle','fighter-flight'].includes(x.kind)&&live(x,s.turn)&&!s.locks[x.owner_id]&&!s.unitPhaseLocks?.[x.id])){
    const t=trial(ship),e=effectiveCondition(t,s.turn),available=e.sensorStrength+(e.sensorStrength?t.powerAllocation.extraEW:0);
    const fixed=fixedEWForUnits(e.ewLock,attackShips(s)),previous=fixed?fixed.defensive+Object.values(fixed.offensive).reduce((a,b)=>a+b,0)+elintBudget(fixed.elint):0;
    if(!adaptiveDecisionRequired(t,s.turn)&&(available===0||fixed&&available>=previous)){commitAdaptiveDecision(t,s.turn);t.ewAllocation={turn:s.turn,defensive:available&&fixed?fixed.defensive:0,offensive:available&&fixed?fixed.offensive:{},elint:available&&fixed?structuredClone(fixed.elint||{}):{},available,unallocated:Math.max(0,available-(available?previous:0))};markShip(s,ship);changed=true;record(s,'ew_automatic',{shipId:ship.id,reason:available?'Command-Fixed Allocation':'No Active Sensors'});}
   }
   if(members(s).every(p=>s.locks[p])){finishEW(s,die);changed=true;}
  }else if(phase==='movement'){
   const actor=requiredActors(s)[0],ship=s.operations?currentMover(s):s.ships.find(x=>x.owner_id===actor);
   if(ship&&sourceGrapple(s,ship.id)&&!grappleTransferOptions({...s,grappleMoverId:ship.id},ship.owner_id).some(o=>o.canDeliver||o.recover.length)){s.unitLocks[ship.id]=true;changed=true;}
   else if(ship&&(!s.operations||!['shuttle','fighter-flight'].includes(currentMover(s)?.kind))&&!tractorTargetLink(s,ship.id)&&!sourceGrapple(s,ship.id)&&trial(ship).movement.state.remaining===0&&movementOptions(ship,s.turn,s.mapPreset).length===0&&!hangarGrappleOptions(s,ship).length){if(s.operations)s.unitLocks[ship.id]=true;else s.locks[actor]=true;record(s,'movement_automatic',{shipId:ship.id,reason:'No Remaining Movement Or Working Manoeuvre'});changed=true;}
   if(s.operations?!currentMover(s):members(s).every(p=>s.locks[p])){beginFighterOrders(s);changed=true;}
  }else if(phase==='fire_commit'){
   const ships=attackShips(s);
   for(const ship of ships.filter(x=>!['shuttle','fighter-flight'].includes(x.kind)&&live(x,s.turn)&&!s.locks[x.owner_id]&&!s.unitPhaseLocks?.[x.id])){
    const enemies=ships.filter(x=>x.owner_id!==ship.owner_id&&(['shuttle','fighter-flight'].includes(x.kind)||live(x,s.turn)));
    const hull=hullProfile(trial(ship).libraryId);
    const any=hull.weaponMounts.some(m=>{
     if(ballisticProfile(m.weaponId))return false;
     const w=hull.weapons.find(w=>w.id===m.weaponId),a=trial(ship).advancedSystems?.sustained?.[m.id];
     const ordinary=Array.from({length:independentGunCount(m.weaponId)},(_,i)=>i+1).some(gun=>weaponReadiness({trial:trial(ship),mountId:m.id,turn:s.turn,gun,rateOfFireTurns:w.firingOptions.length>1?Math.min(...w.firingOptions.map(o=>o.turns)):null}).ready)&&enemies.some(enemy=>__arc({shooter:ship,target:enemy,arc:m.arc,sameHexPrevious:ship.sameHexPrevious?.[enemy.id]??null}).allowed);
     if(ordinary)return true;
     if(!a||!w.modes.includes('Sustained')||!weaponReadiness({trial:trial(ship),mountId:m.id,turn:s.turn,mode:'Sustained'}).ready)return false;
     return enemies.some(enemy=>{try{return advancedFireReadiness({weapon:w,trial:trial(ship),mountId:m.id,turn:s.turn,order:{mode:'Sustained'},conditions:verifiedSustainedConditions({source:ship,target:enemy,mount:m,turn:s.turn})}).ready;}catch{return false;}});
    });
    const ballisticChoice=(s.ballisticSalvos??[]).some(a=>a.sourceId===ship.id&&!a.cancelled&&!a.resolved)||incomingBallisticShips(s,ships,ship.owner_id).some(a=>hull.weaponMounts.some(m=>hull.weapons.find(w=>w.id===m.weaponId)?.intercept<0));
    if(!any&&!ballisticChoice){s.declarations.push({playerId:ship.owner_id,fire:{shots:[]}});markShip(s,ship);record(s,'fire_automatic',{shipId:ship.id,reason:'No Legal Weapon Fire'});changed=true;}
   }
   if(members(s).every(p=>s.locks[p])){next(s,'fire_resolution');record(s,'fire_revealed',{declarations:s.declarations});changed=true;}
  }else if(phase==='fire_resolution'&&!s.combatStarted){
   const ships=attackShips(s);
   for(const ship of ships.filter(x=>!['shuttle','fighter-flight'].includes(x.kind)&&live(x,s.turn)&&!s.locks[x.owner_id]).filter((x,i,a)=>a.findIndex(y=>y.owner_id===x.owner_id)===i)){
    const incoming=s.declarations.flatMap(d=>d.fire.shots.filter(x=>x.role==='offensive'&&ships.some(y=>y.id===x.targetId&&y.owner_id===ship.owner_id)));
    const reserves=s.declarations.filter(d=>d.playerId===ship.owner_id).flatMap(d=>d.fire.shots.filter(x=>x.role==='defensive'));
    const boundary=incomingShipAspects(s.declarations,ships,ship.owner_id).size>0;
    const canIntercept=reserves.some(reserve=>incoming.some(shot=>{try{return validateDefensiveAssignment({playerId:ship.owner_id,ships,declarations:s.declarations,assignments:[{shipId:reserve.shipId,mountId:reserve.mountId,gun:reserve.gun,attackId:attackId(shot)}]}).assignments.length>0;}catch{return false;}}));
    const flyerIncoming=Object.values(s.flyerOrders??{}).flat().filter(o=>ships.some(x=>x.id===o.targetId&&x.owner_id===ship.owner_id));
    const fighterOrders=Object.values(s.fighterOrders??{}).flat();
    const fighterDefence=fighterOrders.filter(o=>o.role==='defensive').some(o=>{const flight=ships.find(x=>x.id===o.attackerId&&x.owner_id===ship.owner_id);if(!flight)return false;return incoming.some(shot=>{try{const source=ships.find(x=>x.id===shot.shipId),targets=shotTargets(shot,ships),h=hullProfile(source.public_state.libraryId),w=h.weapons.find(w=>w.id===h.weaponMounts.find(m=>m.id===shot.mountId).weaponId),attack={id:attackId(shot),source,target:targets[0],targets,interceptable:weaponTypeForRecord(w).interceptable===true},g=fighterDefensiveReserve(flight,s.turn,o.weaponId).groups[0];return !!resolveFighterDefensiveFire({flight,turn:s.turn,weaponId:o.weaponId,assignments:[{groupId:g.id,attackId:attack.id}],attacks:[attack]}).modifiers[attack.id];}catch{return false;}});});
    if(!boundary&&!canIntercept&&!fighterDefence&&!flyerIncoming.length&&!incomingBallisticShips(s,ships,ship.owner_id).length&&!battleShieldDecisions(s,ships,ship.owner_id).length){s.defences.push({playerId:ship.owner_id,defence:{assignments:[]},directions:{}});s.locks[ship.owner_id]=true;record(s,'defence_automatic',{shipId:ship.id,reason:'No Defensive Decision Required'});changed=true;}
   }
   if(members(s).every(p=>s.locks[p])){combat(s,die);changed=true;}
  }
  if(!changed||s.combatStarted)break;
 }
}

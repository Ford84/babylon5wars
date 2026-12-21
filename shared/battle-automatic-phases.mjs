import {surrenderPrompt} from './ship-surrender.mjs';
import {refreshShadowTelepathy} from './shadow-special-battle.mjs';
import {liveShip as live} from './battle-state-access.mjs';
import {phaseRule} from './battle-phase-registry.mjs';
import {privatePhaseActor} from './battle-private-phases.mjs';

import {refreshPods} from './breaching-pod-battle.mjs';
import {refreshGrapples} from './grappling-claw-battle.mjs';

import {activeSmallCraft} from './vorchan-operations.mjs';

export function advanceAutomaticPhases(s,die,{members,next,markShip,checkVictory,startMovement,completeTurn,attackShips,finishEW,requiredActors,beginFighterOrders,startFighterDeclarations,combat}){
 // Iterate only through phases whose remaining work has no player decision.
 for(let step=0;step<12&&s.status==='active'&&!s.dimensionalClosureReady&&!s.dimensionalTurnReady;step++){
  if(privatePhaseActor(s)||s.carrierEscape||s.ballisticPending||s.energyMinePending||s.pulsarPending||s.meteorPending||s.minePending||s.dewPending||s.collisionPending||s.grapplePending||s.podPending||s.boardingPending||s.forcedJumpPending)break;
  refreshPods(s);refreshGrapples(s);if(s.shadowTelepaths)refreshShadowTelepathy(s);
  if((s.shadowAutonomousDeployment||s.campaignIndependentFlights)&&!s.combatStarted&&members(s).length<2&&checkVictory(s))break;
  const phase=s.phase;let changed=false;
  // Ship-only phases must not require orders from owners without operational ships.
  if(s.operations&&(['power','ew_commit','jump_formation','vortex_closure','hangar'].includes(phase)||(s.shadowAutonomousDeployment||s.campaignIndependentFlights)&&phase==='fire_commit')){
   for(const id of new Set([...s.ships,...activeSmallCraft(s)].map(x=>x.owner_id)))if(!s.ships.some(x=>x.owner_id===id&&live(x,s.turn))&&!s.locks[id]){s.locks[id]=true;changed=true;}
  }
  if(phase==='power'&&!surrenderPrompt(s)&&members(s).every(p=>s.locks[p])){next(s,'initiative');continue;}
  const advance=phaseRule(phase)?.automatic;
  if(advance&&advance(s,die,{members,next,markShip,checkVictory,startMovement,completeTurn,attackShips,finishEW,requiredActors,beginFighterOrders,startFighterDeclarations,combat}))changed=true;
  if(!changed||s.combatStarted)break;
 }
}

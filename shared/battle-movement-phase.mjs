import {projectTrial} from './ship-condition.mjs';
import {hullSystems} from './vorchar.mjs';
import {VORCHAN_LIBRARY_RECORD as LIB} from './vorchan-trial-library.mjs';
import {activeShuttles,activeFighterFlights,newShuttleMovement,newFighterMovement} from './vorchan-operations.mjs';
import {newStagedMovement} from './staged-movement.mjs';
import {orientationAtMovementStart,normaliseHaltedPivot} from './orientation-stage.mjs';
import {effectiveCondition} from './ship-condition.mjs';
const trial=x=>x.private_state.trial;
const live=(x,t)=>!x.withdrawn&&!effectiveCondition(trial(x),t).shipDestroyed;
const record=(s,type,details)=>{s.journal.push({turn:s.turn,phase:s.phase,type,...details});};
export function initialiseMovementPhase(s,{next,checkVictory}){
 next(s,'movement');
 for(const ship of s.ships.filter(x=>live(x,s.turn))){
  const t=trial(ship),old=t.movement?.state;
  const state=old?{...orientationAtMovementStart({...old,turn:s.turn-1},s.turn),q:ship.q,r:ship.r,speed:ship.speed,remaining:Math.abs(ship.speed),moved:0,thrustSpent:0,started:false,history:[],slideDirection:null,normalSinceSlide:true,version:0}:newStagedMovement(ship);
  Object.assign(state,normaliseHaltedPivot(state));state.turn=s.turn;ship.facing=state.facing;ship.speed=state.speed;
  t.movement={turn:s.turn,purchasedThrust:t.powerAllocation.purchasedThrust,engineThrustSpent:0,thrusterLedger:{},state};
  const e=effectiveCondition(t,s.turn);
  if(e.engineShort==='runaway'&&!e.powerOff){
   const thrust=Math.max(0,10-t.condition.effects.engineLoss),main=['aft_port_thrust','aft_starboard_thrust'].filter(id=>e.thrusterRatings[id]>0);
   if(main.length){
    if(state.pivotActive||state.pivotInProgress){const d=t.condition.damage.tracks.primary_structure;d.marked=Math.min(hullSystems(t.libraryId).find(system=>system.id==='primary_structure').boxes,d.marked+thrust);}
    else{ship.speed+=Math.floor(thrust/LIB.accelerationCost);state.speed=ship.speed;state.remaining=Math.abs(ship.speed);}
    const ledger=Object.fromEntries(Object.entries(e.thrusterRatings).map(([id,rating])=>[id,{rating,used:0}]));
    for(let i=0;i<thrust;i++)ledger[main[i%main.length]].used++;
    t.movement.thrusterLedger=ledger;t.movement.engineThrustSpent=thrust;state.thrustSpent=thrust;state.started=true;
    record(s,'forced_acceleration',{shipId:ship.id,thrust,speed:ship.speed});
   }
  }
  if(!Object.keys(t.movement.thrusterLedger).length)t.movement.thrusterLedger=Object.fromEntries(Object.entries(e.thrusterRatings).map(([id,rating])=>[id,{rating,used:0}]));
  ship.private_state.trial=projectTrial(t,s.turn);
 }
 if(s.operations){for(const x of activeShuttles(s))newShuttleMovement(x);for(const x of activeFighterFlights(s))newFighterMovement(x);}
 checkVictory(s);
}

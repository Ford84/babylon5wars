import {fighterFlightData,fighterFlightStatus} from './centauri-combat-data.mjs';
import {repairDropoutPenalty} from './fighter-repair.mjs';
import {rollDice} from './dice.mjs';

// Resolve each EM missile's separate, non-physical dropout check at end turn.
// Unlike automatic EP dropout, the source applies +5 to the normal D10 check.
export function resolveEmMissileFighterDropouts(flights,turn,die){
 if(!Array.isArray(flights)||!Number.isSafeInteger(turn)||turn<1||typeof die!=='function')throw new RangeError('Invalid EM fighter dropout state');
 const next=structuredClone(flights),events=[];
 for(const flight of next){
  const data=fighterFlightData(flight.flightType);
  for(const fighter of flight.fighters??[]){
   const checks=(fighter.emMissileChecks??[]).filter(x=>x.turn===turn);
   fighter.emMissileChecks=(fighter.emMissileChecks??[]).filter(x=>x.turn!==turn);
   if(!fighter.emMissileChecks.length)delete fighter.emMissileChecks;
   for(const check of checks){
    if(fighter.destroyed||fighter.droppedOut||fighter.damage>=data.structureBoxes)break;
    const [roll]=rollDice(die,10,1,{actorId:flight.owner_id,unitId:flight.id,attackId:check.attackId,label:'EM Missile Fighter Drop-Out'});
    const remaining=data.structureBoxes-fighter.damage,modifier=5+repairDropoutPenalty(fighter)+(data.specialRules?.dropoutModifier??0);
    fighter.lastDropoutTurn=turn;fighter.droppedOut=roll+modifier>remaining;
    events.push({flightId:flight.id,slot:fighter.slot,attackId:check.attackId,roll,modifier,remaining,droppedOut:fighter.droppedOut});
   }
  }
  if(flight.status==='deployed'&&!fighterFlightStatus(flight).activeCount)flight.status=fighterFlightStatus(flight).eliminated?'destroyed':'dropped-out';
 }
 return {flights:next,events};
}

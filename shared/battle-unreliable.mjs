import {hullProfile} from './hull-registry.mjs';
import {effectiveCondition,projectTrial} from './ship-condition.mjs';
import {resolveUnreliableTurn} from './unreliable-systems.mjs';
import {rollDie} from './dice.mjs';
// Called once at scenario creation and at each transition to power. The
// existing command dice transaction owns/replays later turn rolls. Initial
// setup uses the server's initialDie port (as with ablated armour).
export function beginBattleUnreliableTurn(battle,die=rollDie){
 for(const ship of battle.ships){
  const t=ship.private_state.trial;
  if(ship.withdrawn||effectiveCondition(t,battle.turn).shipDestroyed)continue;
  const h=hullProfile(t.libraryId);
  const r=resolveUnreliableTurn(h,t,battle.turn,die,{actorId:ship.owner_id,unitId:ship.id});
  if(!r.results.length)continue;
  ship.private_state.trial=projectTrial(r.trial,battle.turn);
  battle.journal.push({turn:battle.turn,phase:'power',type:'unreliable_systems_checked',shipId:ship.id,results:r.results});
 }
 return battle;
}

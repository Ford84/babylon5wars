import {survivingIndependentOwners} from './campaign-fighters.mjs';
import {scenarioAutonomousOwners} from './shadow-autonomous-scenario.mjs';
import {effectiveCondition} from './ship-condition.mjs';
// Common authoritative battle accessors; no viewer data or rule defaults.
export const trialOf=x=>x.private_state.trial;
export const liveShip=(x,t)=>!x.withdrawn&&!effectiveCondition(trialOf(x),t).shipDestroyed;
export const livingShipOwners=s=>[...new Set([...s.ships.filter(x=>liveShip(x,s.turn)).map(x=>x.owner_id),...scenarioAutonomousOwners(s),...survivingIndependentOwners(s)])];
export const recordBattleEvent=(s,type,details)=>{s.journal.push({turn:s.turn,phase:s.phase,type,...details});};
export const failBattle=m=>{throw new RangeError(m);};

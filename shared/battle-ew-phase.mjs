import {revealBattleMineEW} from './battle-minefield.mjs';
import {revealFighterAdaptiveEW} from './fighter-advanced-defences.mjs';
import {announceCSSAdaptiveEW,publicCSSAdaptiveArmour} from './chameleon-defences.mjs';
import {chooseCommandSystem,hasBackupCommand} from './command-systems.mjs';
import {hullProfile} from './hull-registry.mjs';
import {projectTrial} from './ship-condition.mjs';
import {resolveDarkMatterPings,inDarkMatter} from './dark-matter-battle.mjs';
import {ewPositionSnapshot,disruptionQueue} from './elint.mjs';
const trial=x=>x.private_state.trial;
const record=(s,type,details)=>{s.journal.push({turn:s.turn,phase:s.phase,type,...details});};
export function finishEWPhase(s,die,{attackShips,next,beginJump}){
 for(const ship of s.ships){const t=trial(ship),hull=hullProfile(t.libraryId);if(hasBackupCommand(hull)&&t.ewAllocation?.turn===s.turn){ship.private_state.trial=projectTrial(chooseCommandSystem(hull,t,t.ewAllocation.commandSystemId),s.turn);}}
 const pings=resolveDarkMatterPings(s);
 revealBattleMineEW(s);
 record(s,'ew_allocations_revealed',{allocations:s.ships.map(x=>({shipId:x.id,ownerId:x.owner_id,shipLabel:x.label,...trial(x).ewAllocation,...(inDarkMatter(s,x)?{visibleTo:[x.owner_id]}:{})}))});
 for(const allocation of revealFighterAdaptiveEW(s))record(s,'fighter_adaptive_armour_allocated',allocation);
 for(const ping of pings)record(s,'dark_matter_ping_resolved',ping);
 // Announce only the simulated allocation, and only after all EW commitments.
 for(const ship of s.ships){const t=trial(ship),before=t.chameleon,next=announceCSSAdaptiveEW(before,s.turn);
  if(next!==before){t.chameleon=next;record(s,'css_apparent_adaptive_allocated',{shipId:ship.id,allocated:publicCSSAdaptiveArmour(next)});}
 }
 const projectors=s.ships.flatMap(u=>{const p=trial(u).advancedSystems?.projectorOrders;return p?.turn===s.turn?Object.entries(p.targets).map(([projectorId,target])=>({sourceId:u.id,projectorId,target})):[];});
 if(projectors.length)record(s,'shield_projectors_announced',{assignments:projectors});
 const units=attackShips(s);s.ewSnapshot=ewPositionSnapshot(units);
 const {queue,journal}=disruptionQueue(units,die);s.elintDisruptions=queue;
 for(const result of journal)record(s,'elint_disruption_tiebreak',result);
 if(queue.length)next(s,'ew_disruption');else beginJump(s,die);
}


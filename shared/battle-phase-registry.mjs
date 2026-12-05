import {PLAY_PHASES} from './battle-phase-data.mjs';
import {PHASE_ACTORS} from './battle-phase-actors.mjs';
import {PHASE_COMMANDS} from './battle-phase-commands.mjs';
import {PHASE_AUTOMATIC} from './battle-phase-automatic.mjs';
import {handlePower} from './battle-command-power.mjs';
import {handleEw} from './battle-command-ew.mjs';
import {handleOperations} from './battle-command-operations.mjs';
import {handleMovement} from './battle-command-movement.mjs';
import {handleCombat} from './battle-command-combat.mjs';
const shipCommands={
 power:[handlePower],ew_commit:[handleEw],ew_disruption:[handleEw],
 jump_formation:[handleOperations],vortex_closure:[handleOperations],hangar:[handleOperations],
 movement:[handleOperations,handleMovement],fire_commit:[handleCombat],fire_resolution:[handleCombat],critical_resolution:[handleCombat]
};
export function createPhaseRegistry(phases,{actors={},commands={},automatic={},shipCommands={}}={}){
 const byId=new Map();
 for(const phase of phases){
  if(byId.has(phase.id))throw Error('Duplicate phase: '+phase.id);
  byId.set(phase.id,Object.freeze({...phase,requiredActors:actors[phase.id],command:commands[phase.id],automatic:automatic[phase.id],shipCommands:Object.freeze([...(shipCommands[phase.id]??[])])}));
 }
 for(const map of [actors,commands,automatic,shipCommands])for(const id of Object.keys(map))if(!byId.has(id))throw Error('Unknown phase rule: '+id);
 return Object.freeze({get:id=>byId.get(id)??null,ids:Object.freeze([...byId.keys()])});
}
export const PHASE_REGISTRY=createPhaseRegistry(PLAY_PHASES,{actors:PHASE_ACTORS,commands:PHASE_COMMANDS,automatic:PHASE_AUTOMATIC,shipCommands});
export const phaseRule=PHASE_REGISTRY.get;

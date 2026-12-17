// Compatibility exports: new implementations are faction-neutral operations modules.
export {SHUTTLE,activeShuttles,activeFighterFlights,activeSmallCraft,currentMover,shuttleCombatUnit,shuttleView} from './small-craft-state.mjs';
export {enableOperations} from './operations-initialisation.mjs';
export {jumpDestination,jumpAvailability,jumpCheck,openJumpPoint,checkPointRange,noteEntry,entryOptions,enterJump,closePoint,vortexClosure,checkMaintainedJump,settleJumpClosure,jumpClosureReason} from './jump-operations.mjs';
export {hangarOptions,applyHangar} from './carrier-operations.mjs';
export {newShuttleMovement,moveShuttle,shuttleMovementOptions,newFighterMovement,moveFighter,fighterMovementOptions,fighterCombatPivot} from './small-craft-movement.mjs';

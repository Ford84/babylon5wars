// Reinforcements-1 Tishann SCS p1: one Light Molecular Torpedo per two turns.
// Other existing ammunition profiles retain their per-turn launch allowance.
export function fighterAmmoRemainingThisTurn(fighter,profile,turn){
 if(!Number.isSafeInteger(turn)||turn<1)throw new RangeError('Invalid launch turn');
 const interval=profile.launchIntervalTurns??1;
 if(!Number.isSafeInteger(interval)||interval<1||!Number.isSafeInteger(profile.launchRate)||profile.launchRate<1)throw new RangeError('Invalid launch cadence');
 if(fighter.destroyed||fighter.droppedOut)return 0;
 const stored=fighter.ammunition?.[profile.id]??0;
 if(!Number.isSafeInteger(stored)||stored<0||stored>profile.capacity)throw new RangeError('Invalid ammunition count');
 const last=fighter.ammoLaunchTurn;
 if(last!==undefined&&(!Number.isSafeInteger(last)||last<1||last>turn))throw new RangeError('Invalid launch history');
 if(last!==undefined&&last!==turn&&turn-last<interval&&(fighter.ammoLaunched?.[profile.id]??0)>0)return 0;
 const used=last===turn?(fighter.ammoLaunched?.[profile.id]??0):0;
 if(!Number.isSafeInteger(used)||used<0||used>profile.launchRate)throw new RangeError('Invalid launch count');
 return Math.min(stored,profile.launchRate-used);
}

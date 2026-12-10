// Compendium p234: all hangar bay activities take twice as long in limited
// autonomy. Ordinary HCV shuttle launches/recoveries occupy two consecutive
// hangar steps. This is a discrete-turn interpretation of the duration rule.
import {isCapacitorHull,vorlonAutonomous} from './vorlon-power.mjs';
const check=(v,m)=>{if(!v)throw new RangeError(m)};
export function autonomousShuttlePlan(hull,trial,turn,options,{launch,recover,loss}){
 const supported=isCapacitorHull(hull)&&['battleDestroyer','heavyDestroyer'].includes(hull.vorlonWeaponProfile),pending=trial.autonomousShuttleOperation;
 if(!supported)return {launch,recover,defer:false,pending:null};
 if(pending){
  check(!launch.length&&!recover.length,'Finish the pending autonomous shuttle operation before declaring new orders');
  check(turn>=pending.completeTurn,'Pending autonomous shuttle operation is not ready');
  const valid=turn===pending.completeTurn&&options.available&&pending.launch.every(id=>options.aboard.includes(id)&&!loss.includes(id))&&pending.recover.every(id=>options.recover.includes(id))&&pending.launch.length+pending.recover.length<=options.rate&&options.lossOptions.length-loss.length-pending.launch.length+pending.recover.length<=options.capacity;
  return {launch:valid?pending.launch:[],recover:valid?pending.recover:[],defer:false,pending:null,completed:valid,cancelled:!valid};
 }
 if(!vorlonAutonomous(hull,trial)||!launch.length&&!recover.length)return {launch,recover,defer:false,pending:null};
 return {launch,recover,defer:true,pending:{startedTurn:turn,completeTurn:turn+1,launch:[...launch],recover:[...recover]}};
}

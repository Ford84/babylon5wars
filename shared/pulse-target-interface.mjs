// Stack attacks retain one attack identity and one interception modifier.
// The anchor is for display/animation only, never the exclusive target.
import {declaredTargetIds,validatePulseTargetSelection} from './small-craft-pulse.mjs';
import {guardianCanProtect} from './guardian-array.mjs';
export function shotTargets(shot,units){
 return declaredTargetIds(shot).map(id=>units.find(x=>x.id===id)).filter(Boolean);
}
export function canProtectShot({defender,source,shot,units,mount,directions={}}){
 const targets=shotTargets(shot,units);
 if(targets.length!==declaredTargetIds(shot).length)return false;
 // A legal protector of a selected unit intercepts the one incoming shot.
 // This is a stack-wide penalty, never a second roll or a per-pulse penalty.
 return targets.some(target=>guardianCanProtect({defender,source,target,mount,direction:directions[source?.id+':'+target.id]??shot.direction}));
}
export function eligiblePulseAdditions({source,shot,weapon,mount,units,turn}){
 if(shot.mode!=='Pulse'||shot.role!=='offensive')return [];
 const anchor=units.find(x=>x.id===shot.targetId);
 if(!anchor)return [];
 return units.filter(u=>u.id!==anchor.id).filter(u=>{
  try{validatePulseTargetSelection({source,shot:{...shot,targetIds:[anchor.id,u.id]},weapon,mount,units,turn});return true;}catch{return false;}
 });
}
export function togglePulseTarget(shot,id,checked){
 if(id===shot.targetId)return shot;
 const ids=new Set(declaredTargetIds(shot));if(checked)ids.add(id);else ids.delete(id);
 return {...shot,targetIds:[...ids]};
}

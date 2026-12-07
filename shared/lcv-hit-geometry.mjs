import {physicalMountArc} from './weapon-targeting.mjs';
import {isLightCombatVessel} from './reactor-survival.mjs';
import {lcvBearingPriority} from './lcv-rules.mjs';
// Damage location uses the physical arc, not power/readiness or a grapple fire restriction.
export function lcvFacingHitCandidates({hull,candidates,attacker,target}){
 if(!isLightCombatVessel(hull)||!attacker||!target)return candidates;
 const prev=attacker.sameHexPrevious?.[target.id],sameHexPrevious=prev?{shooter:prev.target,target:prev.shooter}:null;
 const bearing=candidates.filter(id=>{
  const s=hull.scs.systems.find(x=>x.id===id);
  const arc=s?.kind==='weapon'?hull.weaponMounts.find(m=>m.id===id)?.arc:s?.kind==='shield'?s.arc:null;
  return arc&&physicalMountArc({shooter:target,target:attacker,arc,sameHexPrevious}).allowed;
 });
 return lcvBearingPriority(hull,candidates,bearing);
}

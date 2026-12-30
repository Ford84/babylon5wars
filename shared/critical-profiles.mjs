// Catalogue selectors for the same critical rules used by the game.
import {isBlastWeapon} from './freedom-refit-weapon-rules.mjs';
const ordinary=(id,detail='')=>({id,status:'ordinary',tableSource:'shared/critical-tables.mjs',effectSource:'shared/ship-condition.mjs',detail});
const specialist=(id,source,detail)=>({id,status:'specialised',tableSource:null,effectSource:source,detail});
const noCheck=id=>({id,status:'no-ordinary-check',tableSource:null,effectSource:'shared/ship-condition.mjs',detail:'Excluded from ordinary damage critical checks.'});
const profiles={
 thruster:ordinary('thruster','Overthrust also triggers a separate check.'),
 engine:ordinary('engine','An engine short can require a secondary roll.'),
 sensor:ordinary('sensor','Multiple sensor arrays and starbases can apply effects locally.'),
 reactor:ordinary('reactor','Hull type and previous containment breaches affect the outcome.'),
 command:ordinary('command','Backup command and destroyed command systems have special handling.'),
 hangar:ordinary('hangar','Independent bays can track effects separately.'),
 'weapon-basic':ordinary('weapon-basic','The printed basic table omits 13; the current scenario treats it as no additional effect.'),
 'weapon-array':ordinary('weapon-array','A barrel can be destroyed; a repeat can destroy the array.'),
 'weapon-antimatter':ordinary('weapon-antimatter','Range and accuracy penalties do not stack.'),
 'weapon-blast':ordinary('weapon-blast','Ammunition loss depends on the modified roll and remaining ammunition.'),
 'control-sensor':ordinary('control-sensor','Uses sensor effects while operational; destruction can invoke command effects.'),
 'self-repair':specialist('self-repair','shared/ship-condition.mjs','Self-repair rate can be halved.'),
 defensive:specialist('defensive','shared/advanced-defences.mjs','Defensive equipment uses its specialised resolver.'),
 'energy-diffuser':specialist('energy-diffuser','shared/shadow-equipment.mjs','Tendril selection and capacity depend on the system state.'),
 capacitor:specialist('capacitor','shared/vorlon-power.mjs','Capacitor charge and recharge effects depend on current state.'),
 'aegis-sensor-pod':specialist('aegis-sensor-pod','shared/ship-condition.mjs','A specialised pod check can disable the pod.'),
 'regenerative-projector':specialist('regenerative-projector','shared/regenerative-shields.mjs','Regeneration and destruction use the regenerative shield resolver.'),
 structure:specialist('structure','shared/ship-condition.mjs','Ordinary structure has no damage critical; attached external rails can require a check.'),
 'warp-engine':specialist('warp-engine','shared/battle-warp.mjs','Warp damage is handled by the specialised warp rules.'),
 pilot:specialist('pilot','shared/shadow-equipment.mjs','Specialised pilot damage handling depends on the hull.'),
 'phasing-drive':specialist('phasing-drive','shared/shadow-equipment.mjs','Specialised phasing damage handling depends on the hull.'),
 'reload-rack':specialist('reload-rack','shared/missile-magazine.mjs','Magazine criticals depend on the launcher and ammunition state.'),
 ...Object.fromEntries(['jump-engine','cargo','passengers','quarters','tractor','grappling-claw'].map(id=>[id,noCheck(id)]))
};
export function criticalProfileForSystem(kind,weapon=null){
 let id=kind;
 if(kind==='weapon'){
  if(!weapon?.id)return {id:'weapon-unresolved',status:'needs-review',tableSource:null,effectSource:null,detail:'A registered weapon ID is required.'};
  id=isBlastWeapon(weapon.id)?'weapon-blast':weapon.class==='Antimatter'?'weapon-antimatter':
   weapon.behaviour?.arrayBarrelCritical===true?'weapon-array':'weapon-basic';
 }else if(kind==='drive')id='engine';
 else if(kind==='control')id='control-sensor';
 else if(['shield','jammer','shield-generator','shield-projector'].includes(kind))id='defensive';
 return profiles[id]??{id:'unresolved',status:'needs-review',tableSource:null,effectSource:null,
  detail:'No ordinary critical rule has been linked for this component kind.'};
}

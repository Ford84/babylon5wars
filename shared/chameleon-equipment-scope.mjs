import {advancedSystemConfig,initialiseAdvancedState} from './advanced-ship-state.mjs';
import {cssConventionalDefencesSupported} from './chameleon-defences.mjs';
import {isCapacitorHull} from './vorlon-power.mjs';
const keys=x=>Object.keys(x??{}).sort().join('|');
const record=x=>x&&typeof x==='object'&&!Array.isArray(x);
export function cssRealEquipmentSupported(h,a){
 if(!h||isCapacitorHull(h)||!cssConventionalDefencesSupported(h))return false;
 try{
  const c=advancedSystemConfig(h),initial=initialiseAdvancedState(h);
  if(c.tractors.length||Object.keys(c.sustained).length||Object.values(c.gravitic?.emitters??{}).some(e=>e.projector))return false;
  if(!initial)return !a;
  if(!record(a)||keys(a)!==keys(initial)||a.revision!==initial.revision)return false;
  if(!record(a.tractorReservations)||keys(a.tractorReservations)||!record(a.sustained)||keys(a.sustained)||!Array.isArray(a.combatFlyers)||a.combatFlyers.length)return false;
  if(!record(a.shields)||!record(a.jammers)||keys(a.shields)!==keys(initial.shields)||keys(a.jammers)!==keys(initial.jammers))return false;
  if(Object.values(a.shields).some(s=>!record(s)||!Number.isInteger(s.criticalLoss)||s.criticalLoss<0||typeof s.absorptionDisabled!=='boolean'))return false;
  if(Object.values(a.jammers).some(s=>!record(s)||typeof s.critical!=='string'))return false;
  if(!!a.adaptiveArmour!==!!initial.adaptiveArmour)return false;
  if(c.gravitic&&(!record(a.graviticGenerators)||keys(a.graviticGenerators)!==keys(initial.graviticGenerators)||a.projectorOrders?.targets&&keys(a.projectorOrders.targets)))return false;
  return true;
 }catch{return false;}
}

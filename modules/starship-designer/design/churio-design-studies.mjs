// Load editable hardware studies of the existing House Churio records.
// House-rule supply is assigned to each additional mount; no unrestricted power credit.
import {VARLA_PRIDO,CHURIO_MOGRATH} from '../../../shared/churio-ships.mjs';
import {newDraft,weaponTemplates} from './ship-designer.mjs';
import {verifiedBase} from '../valuation/valuation-quote.mjs';
import {getBuiltinShip} from '../../../shared/ship-catalog.mjs';
import {assignHit,setDraftArc} from '../scs/scs-combat-draft.mjs';
export const CHURIO_STUDIES=Object.freeze([{id:VARLA_PRIDO.id,name:'Varla Prido'},{id:CHURIO_MOGRATH.id,name:'Confederation Mograth'}]);
export function churioStudy(id){
 const actual=[VARLA_PRIDO,CHURIO_MOGRATH].find(h=>h.id===id);
 if(!actual)throw new RangeError('Unknown House Churio study');
 const d=newDraft(actual.customRefit.baseId),base=verifiedBase(d.baseId).hull;
 const templates=weaponTemplates().filter(t=>getBuiltinShip(t.hullId)?.automaticCombatReady&&verifiedBase(t.hullId).hull.serviceYear<=d.year);
 d.name=(id===VARLA_PRIDO.id?'Varla Prido':'Confederation Mograth')+' – Experimental Refit';
 d.enhancements=[{rule:'elite_crew'}];
 const mapped=new Map(base.scs.systems.map(s=>[s.id,s.id]));
 for(const m of actual.weaponMounts.filter(m=>!base.weaponMounts.some(b=>b.id===m.id))){
  const donors=templates.filter(t=>t.weaponId===m.weaponId),t=donors.find(t=>t.armour===m.armour&&t.boxes===m.damageBoxes)??donors[0];
  if(!t)throw new RangeError('No executable donor template for '+m.weaponId);
  const mountId='draft_mount_'+d.operations.length;
  d.operations.push({type:'add-mount',templateId:t.id,section:m.section});
  if(t.armour!==m.armour)d.operations.push({type:'edit-system',id:mountId,field:'armour',value:m.armour});
  if(t.boxes!==m.damageBoxes)d.operations.push({type:'edit-system',id:mountId,field:'boxes',value:m.damageBoxes});
  d.combat=setDraftArc(d.combat,mountId,m.arc.start,m.arc.coverageDegrees);
  const assigned=actual.weapons.find(w=>w.id===m.weaponId).powerRequired;
  d.operations.push({type:'edit-system',id:mountId,field:'dedicatedPower',value:assigned});
  mapped.set(m.id,mountId);
 }
 const targets=(...ids)=>({ids:ids.map(id=>mapped.get(id))});
 if(id===VARLA_PRIDO.id){
  d.operations.push({type:'edit-system',id:'hangar',field:'boxes',value:actual.scs.systems.find(s=>s.id==='hangar').boxes},{type:'edit-hull',field:'fighters',value:actual.hangar.fighters},{type:'edit-hull',field:'initiativeBonus',value:actual.initiativeBonus});
  d.combat=assignHit(d.combat,'forward',4,9,targets('twin_5','twin_6','twin_7','twin_8','twin_13','twin_14'));
  d.combat=assignHit(d.combat,'aft',13,14,targets('heavy_15'));
  d.allowUnofficial=true;d.enhancements.push({rule:'expert_navigator'},{rule:'expert_security_officer',authoritarian:true});
  d.fighters=[{...actual.fixedFighterComplement}];
 }else{
  d.operations.push({type:'add-system',templateId:'centauri-primus-v3-2e-sf|jump_aft_centre',section:'aft',jumpDelay:actual.jumpDelay});
  const jump=actual.scs.systems.find(s=>s.id==='jump_aft_centre');
  d.operations.push({type:'edit-system',id:'jump_aft_centre',field:'armour',value:jump.armour},{type:'edit-system',id:'jump_aft_centre',field:'boxes',value:jump.boxes},{type:'edit-hull',field:'shuttles',value:actual.hangar.shuttles},{type:'edit-hull',field:'turnDelayDivisor',value:actual.turnDelayDivisor});
  for(const s of actual.scs.systems.filter(s=>s.kind==='thruster'))d.operations.push({type:'edit-system',id:s.id,field:'iconValue',value:s.iconValue});
  d.combat=assignHit(d.combat,'primary',6,9,targets('guardian','guardian_7','guardian_8'));
  d.combat=assignHit(d.combat,'aft',9,10,{ids:['jump_aft_centre']});
  d.enhancements.push({rule:'advanced_engine_module'},...actual.customRefit.advancedDefensiveTargetingMounts.map(id=>({rule:'advanced_defensive_targeting',target:mapped.get(id)})));
 }
 const dedicatedWeaponPower=d.operations.filter(o=>o.field==='dedicatedPower').reduce((n,o)=>n+o.value,0);
 if(dedicatedWeaponPower!==actual.customRefit.dedicatedWeaponPower)throw new RangeError('Recorded dedicated supply does not match new mounts');
 return {draft:d,modelId:base.id,dedicatedWeaponPower};
}

// Expanded experimental approval. Only source-backed runtime equipment and supported effects.
import {advancedEngineRatio} from '../../../shared/advanced-engine-module.mjs';
import {materialiseDraft} from '../design/ship-designer.mjs';
import {buildShipyardSnapshot,shipyardModels} from './shipyard-snapshot.mjs';
import {getBuiltinShip} from '../../../shared/ship-catalog.mjs';
import {hullModel} from '../../../shared/ship-assets.mjs';
import {engineeringReview} from '../engineering/ship-engineering-review.mjs';
import {generalSystemPower} from '../../../shared/advanced-ship-state.mjs';
import {crewFor} from '../../../shared/crew-rules.mjs';
import {enhancementMovementHull} from '../../../shared/ship-enhancement-rules.mjs';
import {priceEnhancements,priceFighters} from '../valuation/valuation-enhancements.mjs';
import {fighterPurchase} from '../../../shared/fleet-setup.mjs';
import {verifiedBase} from '../valuation/valuation-quote.mjs';
import {validateShipRecord} from '../../../shared/ship-validation.mjs';
const fail=m=>{throw new RangeError(m)};
export function compileTestHull(saved,{designId,revision,combatPoints,reviewNote,confirmed}){
 if(confirmed!==true||typeof reviewNote!=='string'||reviewNote.trim().length<12||reviewNote.length>1000)fail('Explicit experimental review and rationale required');
 if(!Number.isSafeInteger(combatPoints)||combatPoints<1||combatPoints>10000)fail('Enter an explicit experimental CP value');
 const d=saved.draft,{design,base}=materialiseDraft(d),official=getBuiltinShip(base.id);
 if(!official?.selectable||!official.automaticCombatReady||saved.reference.dataRevision!==base.dataRevision)fail('Reference must be a currently verified playable revision');
 if(d.mode!=='refit'||base.fixedFighterComplement||base.uniqueVessel||base.customRefit)fail('Experimental approval requires a conventional reference refit');
 const conventional=new Set(['twin-array','heavy-array','battle-laser','matter-cannon','guardian-array','light-particle-beam','particle-projector','assault-laser','tactical-laser','medium-plasma-cannon','sentinel-point-defence']);
 const oldSystems=new Map(base.scs.systems.map(s=>[s.id,s])),current=new Map(design.scs.systems.map(s=>[s.id,s]));
 const weaponEditIds=new Set(),replaced=new Set();
 for(const op of d.operations){
  if(op.type==='add-mount'||op.type==='replace-mount'){
   const [donorId,mountId]=op.templateId.split('|'),donor=verifiedBase(donorId).hull,source=donor.weaponMounts.find(m=>m.id===mountId);
   if(!getBuiltinShip(donorId)?.automaticCombatReady||!source||!conventional.has(source.weaponId))fail('New mount requires an executable conventional weapon template');
   if(d.year!=null&&donor.serviceYear>d.year)fail('Weapon template donor postdates the design scenario; choose a reviewed earlier source');
   if(op.type==='replace-mount'){if(!oldSystems.has(op.id)&&!weaponEditIds.has(op.id))fail('Unknown replacement target');replaced.add(op.id);}
   else weaponEditIds.add('draft_mount_'+d.operations.indexOf(op));
  }else if(op.type==='add-system'){
   const [donorId,systemId]=op.templateId.split('|'),donor=verifiedBase(donorId).hull,s=donor.scs.systems.find(x=>x.id===systemId);
   if(!getBuiltinShip(donorId)?.automaticCombatReady||s?.kind!=='jump-engine'||s.id!=='jump_aft_centre'||(op.section??s.section)!=='aft'||!Number.isSafeInteger(s.powerRequired)||s.powerRequired<1)fail('Jump installation requires a playable source drive with known power and aft position');
   if(d.year!=null&&donor.serviceYear>d.year)fail('Jump drive donor postdates the scenario');
  }else if(op.type==='remove-system'){
   if(oldSystems.get(op.id)?.kind!=='weapon'&&!weaponEditIds.has(op.id))fail('Only weapon installations may be removed in this approval tier');
  }else if(op.type==='edit-system'){
   const s=current.get(op.id)??oldSystems.get(op.id);
   if(!s||!(['armour','boxes'].includes(op.field)&&['weapon','structure','engine','sensor','reactor','command','thruster','hangar','jump-engine'].includes(s.kind)||op.field==='dedicatedPower'&&s.kind==='weapon'||op.field==='iconValue'&&['engine','sensor','thruster'].includes(s.kind)&&oldSystems.has(op.id)))fail('System edit not supported for experimental activation');
  }else if(op.type==='edit-hull'){
   if(!['extraPower','initiativeBonus','enginePower','engineThrust','fighters','shuttles','jumpDelay','turnDelayDivisor'].includes(op.field)&&!op.field.startsWith('defence:'))fail('Hull capability not supported for experimental activation');
  }else fail('New specialist or structural topology is not supported for experimental activation');
 }
 const allowedEnhancements=new Set(['elite_crew','ultra_elite_crew','expert_navigator','expert_security_officer','improved_reactor','advanced_defensive_targeting','advanced_engine_module']);
 if(d.enhancements.some(e=>!allowedEnhancements.has(e.rule)))fail('Optional enhancement has no approved runtime conversion; use an explicitly supported hardware edit instead');
 if(d.year==null&&d.enhancements.length)fail('Scenario year required for optional enhancement approval');
 if(d.enhancements.some(e=>e.rule==='advanced_engine_module')&&d.operations.some(o=>o.type==='edit-hull'&&['enginePower','engineThrust'].includes(o.field)))fail('Use the Advanced Engine Module or a direct engine ratio edit, not both');
 const explicitPower=d.operations.some(o=>o.type==='edit-hull'&&o.field==='extraPower');
 if(explicitPower&&d.enhancements.some(e=>e.rule==='improved_reactor'))fail('Use either explicit surplus or Improved Reactor; avoid double-counting added power');
 // Do not trust a preserved declared surplus after installing/removing equipment.
 const fresh=buildShipyardSnapshot(d,saved.modelId);
 const power=fresh.engineering.power;
 const surplus=explicitPower?design.extraPower:power.unchangedReactorSurplus;
 const engineering=engineeringReview({design,base,draft:d,scenario:{reactorIncrease:explicitPower?Math.max(0,power.requiredReactorIncrease):0}});
 if(!fresh.geometry.geometryComplete||!fresh.combat.coverageComplete||engineering.counts.blocked)fail('Resolve geometry, combat and engineering blockers before test approval: '+engineering.checks.filter(x=>x.status==='blocked').map(x=>x.code+' '+x.detail).join('; '));
 const priced=priceEnhancements(design,base.combatPoints,d.enhancements,{allowUnofficial:d.allowUnofficial,year:d.year,allowDraftTargets:true});
 if(priced.issues.length)fail('Unresolved optional enhancement pricing');
 const crewQuality=d.enhancements.some(e=>e.rule==='ultra_elite_crew')?'ultra-elite':d.enhancements.some(e=>e.rule==='elite_crew')?'elite':base.crewQuality??'standard';
 const officers=[...(base.officers??[]),...d.enhancements.filter(e=>e.rule.startsWith('expert_')).map(e=>e.rule.replaceAll('_','-'))];
 const reactorBonus=engineering.power.reactorBonus;
 const extraPower=surplus+reactorBonus;
 const fixed=generalSystemPower(design);
 if(extraPower+crewFor({crewQuality}).extraPower+Object.entries(fixed).filter(([id])=>current.get(id)?.kind!=='jump-engine').reduce((n,[,p])=>n+p,0)<0)fail('Declared operational power deficit cannot be covered');
 const fighterFlights={};
 priceFighters(design,d.fighters);
 const partial=d.fighters.some(f=>f.count%6!==0);
 if(partial){if(d.fighters.length!==1)fail('Partial flights require a single fighter type in this experimental tier');design.fixedFighterComplement=structuredClone(d.fighters[0]);}
 else for(const f of d.fighters)fighterFlights[f.id]=f.count/6;
 const fighterCost=fighterPurchase(design,fighterFlights).points;
 const advancedDefensiveTargetingMounts=d.enhancements.filter(e=>e.rule==='advanced_defensive_targeting').map(e=>e.target);
 const engineModule=d.enhancements.some(e=>e.rule==='advanced_engine_module')?{original:structuredClone(design.engineEfficiency),improved:advancedEngineRatio(design.engineEfficiency)}:null;
 const selected=saved.modelId??base.id;
 if(!shipyardModels().some(m=>m.id===selected))fail('Assign an existing textured Centauri hull model');
 const model=hullModel(selected),{id:modelId,label,faction,url,format,...modelConfig}=model;
 const geometry=new Map(fresh.geometry.systems.map(s=>[s.id,s]));
 const scs={...base.scs,systems:design.scs.systems.map(s=>({...s,...geometry.get(s.id),verified:true,geometryBoxCount:s.boxes}))};
 const arcs=new Map(fresh.combat.weaponArcs.map(a=>[a.id,a.arc]));
 const mounts=design.weaponMounts.map(m=>({...m,arc:{...arcs.get(m.id),verified:true}}));
 const hull={...design,id:'custom-test:'+designId+':'+revision,name:d.name,combatPoints,dataRevision:revision,source:{publication:'Experimental personal shipyard',revision:'Design revision '+revision,classification:'experimental',referenceId:base.id},scs,hitCharts:structuredClone(d.operations.some(o=>['add-mount','replace-mount','remove-system','add-system'].includes(o.type))||Object.values(d.combat?.charts??{}).some(rows=>rows.some(x=>x!==null))?fresh.combat.hitCharts:base.hitCharts),hitLocationOverrides:structuredClone(d.operations.some(o=>['add-mount','replace-mount','remove-system','add-system'].includes(o.type))||Object.values(d.combat?.charts??{}).some(rows=>rows.some(x=>x!==null))?fresh.combat.hitLocationOverrides:base.hitLocationOverrides??{}),extraPower,crewQuality,officers,advancedDefensiveTargetingMounts,...(engineModule?{advancedEngineModule:engineModule,engineEfficiency:engineModule.improved}:{}),...(reactorBonus?{improvedReactor:true}:{}),damageDiagram:{...base.damageDiagram,totalBoxes:scs.systems.reduce((n,s)=>n+s.boxes,0)},weaponMounts:mounts,modelUrl:model.url,modelFormat:model.format,modelConfig:structuredClone(modelConfig),selectable:true,automaticCombatReady:true,completeForAutomaticCombat:true,experimentalTest:{designId,revision,referenceId:base.id,referenceRevision:base.dataRevision,reviewNote:reviewNote.trim(),ownerReviewed:true,official:false,approvalTier:'1.8',specialist:{advancedDefensiveTargetingMounts,engineModule,jumpInstalled:!base.jumpDelay&&!!design.jumpDelay,fixedFighterComplement:design.fixedFighterComplement??null},power:{referenceSurplus:base.extraPower,loadDelta:power.demandDelta,generalLoadDelta:power.generalDemandDelta,dedicatedWeaponPower:power.dedicatedWeaponPower,dedicatedByMount:power.dedicatedByMount,unchangedReactorSurplus:power.unchangedReactorSurplus,explicitSurplus:explicitPower?surplus:null,reactorBonus,operationalSurplus:extraPower},fighterFlights,fighterCost,duelTotalCP:combatPoints+fighterCost}};
 // The artwork is generated from the pinned damage tracks, not the original source sheet.
 delete hull.scsImage;delete hull.importContractVersion;delete hull.activationEvidence;
 hull.verification={sourceReviewed:false,readyForCombat:true,experimentalOnly:true};
 enhancementMovementHull(hull,{}); // fail early on an unsupported navigator turn fraction
 const audit=validateShipRecord(hull);if(!audit.valid)fail('Runtime hull validation: '+audit.issues.map(i=>i.path+': '+i.message).join('; '));
 return hull;
}

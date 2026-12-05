// First experimental approval tier: conventional source-topology refits only.
import {materialiseDraft} from './ship-designer.mjs';
import {buildShipyardSnapshot,shipyardModels} from './shipyard-snapshot.mjs';
import {getBuiltinShip} from './ship-catalog.mjs';
import {hullModel} from './ship-assets.mjs';
import {validateShipRecord} from './ship-validation.mjs';
const fail=m=>{throw new RangeError(m)};
export function compileTestHull(saved,{designId,revision,combatPoints,reviewNote,confirmed}){
 if(confirmed!==true||typeof reviewNote!=='string'||reviewNote.trim().length<12||reviewNote.length>1000)fail('Explicit experimental review and rationale required');
 if(!Number.isSafeInteger(combatPoints)||combatPoints<1||combatPoints>10000)fail('Enter an explicit experimental CP value');
 const d=saved.draft,{design,base}=materialiseDraft(d),official=getBuiltinShip(base.id);
 if(!official?.selectable||!official.automaticCombatReady||saved.reference.dataRevision!==base.dataRevision)fail('Reference must be a currently verified playable revision');
 if(d.mode!=='refit'||d.enhancements.length||d.fighters.length||base.fixedFighterComplement||base.uniqueVessel||base.customRefit)fail('Initial test tier supports standard crew source-topology refits without optional enhancements or purchased fighters');
 if(d.operations.some(o=>o.type!=='edit-system'||!['armour','boxes'].includes(o.field)||!['weapon','structure'].includes(base.scs.systems.find(s=>s.id===o.id)?.kind)))fail('Initial test tier permits weapon/structure armour and damage capacity edits only');
 if(Object.values(d.combat?.charts??{}).some(rows=>rows.some(r=>r!==null)))fail('Custom hit charts need further combat acceptance; preserve original chart assignments');
 const fresh=buildShipyardSnapshot(d,saved.modelId);
 if(!fresh.geometry.geometryComplete||!fresh.combat.coverageComplete||fresh.engineering.counts.blocked)fail('Resolve geometry, combat and engineering blockers before test approval');
 const selected=saved.modelId??base.id;
 if(!shipyardModels().some(m=>m.id===selected))fail('Assign an existing textured Centauri hull model');
 const model=hullModel(selected),{id:modelId,label,faction,url,format,...modelConfig}=model;
 const geometry=new Map(fresh.geometry.systems.map(s=>[s.id,s]));
 const scs={...base.scs,systems:design.scs.systems.map(s=>({...s,...geometry.get(s.id),verified:true,geometryBoxCount:s.boxes}))};
 const arcs=new Map(fresh.combat.weaponArcs.map(a=>[a.id,a.arc]));
 const mounts=design.weaponMounts.map(m=>({...m,arc:{...arcs.get(m.id),verified:true}}));
 const hull={...design,id:'custom-test:'+designId+':'+revision,name:d.name,combatPoints,dataRevision:revision,source:{publication:'Experimental personal shipyard',revision:'Design revision '+revision,classification:'experimental',referenceId:base.id},scs,hitCharts:structuredClone(base.hitCharts),hitLocationOverrides:structuredClone(base.hitLocationOverrides??{}),damageDiagram:{...base.damageDiagram,totalBoxes:scs.systems.reduce((n,s)=>n+s.boxes,0)},weaponMounts:mounts,modelUrl:model.url,modelFormat:model.format,modelConfig:structuredClone(modelConfig),selectable:true,automaticCombatReady:true,completeForAutomaticCombat:true,experimentalTest:{designId,revision,referenceId:base.id,referenceRevision:base.dataRevision,reviewNote:reviewNote.trim(),ownerReviewed:true,official:false}};
 // The artwork is generated from the pinned damage tracks, not the original source sheet.
 delete hull.scsImage;delete hull.importContractVersion;delete hull.activationEvidence;
 hull.verification={sourceReviewed:false,readyForCombat:true,experimentalOnly:true};
 const audit=validateShipRecord(hull);if(!audit.valid)fail('Runtime hull validation: '+audit.issues.map(i=>i.path+': '+i.message).join('; '));
 return hull;
}

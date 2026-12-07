// Valuation-only design documents. Never insert a draft into HULL_PROFILES.
import {validateCombatOverrides,reconcileCombatOverrides} from '../scs/scs-combat-draft.mjs';
import {validateLayoutOverrides} from '../scs/scs-design-layout.mjs';
import {DEFAULT_DESIGNER_RACE,getRaceProfile,resolveReference,raceForHull,requireRaceCapability} from '../technology/race-registry.mjs';
import {verifiedBase,quoteShip} from '../valuation/valuation-quote.mjs';
import {dedicatedWeaponSupply} from '../../../shared/advanced-ship-state.mjs';
import {shipWeapon,WEAPON_CATALOG} from '../../../shared/weapon-catalog.mjs';
const sections=['forward','port','starboard','aft','primary'];
const fail=m=>{throw new RangeError(m)};
const integer=(v,label,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max?v:fail('Invalid '+label);
const clone=x=>structuredClone(x);
const core=new Set(['engine','sensor','reactor','command','hangar']);
export function designerBases(raceId=DEFAULT_DESIGNER_RACE){const p=getRaceProfile(raceId);if(p.capabilities.references!=='available')return [];return p.referenceRows.flatMap(([id])=>{try{const {hull,cp}=verifiedBase(id,p.id);return [{id,name:hull.name,cp,class:hull.class,year:hull.serviceYear}]}catch{return []}});}
export function weaponTemplates(raceId=DEFAULT_DESIGNER_RACE){
 const profile=getRaceProfile(raceId),types=new Map();if(profile.capabilities.construction!=='available')return [];
 for(const {id} of designerBases(raceId)){
  const {hull}=verifiedBase(id,raceId);
  for(const m of hull.weaponMounts){
   if(!profile.weaponIds.includes(m.weaponId)||!WEAPON_CATALOG[m.weaponId])continue;
   const s=hull.scs.systems.find(s=>s.id===m.id&&s.verified===true);
   if(!s||!m.arc?.verified)continue;
   const key=m.weaponId+':'+m.armour+':'+m.damageBoxes+':'+m.arc.coverageDegrees;
   if(!types.has(key))types.set(key,{id:id+'|'+m.id,hullId:id,mountId:m.id,weaponId:m.weaponId,name:WEAPON_CATALOG[m.weaponId].name,armour:m.armour,boxes:m.damageBoxes,arc:m.arc.coverageDegrees});
  }
 }
 return [...types.values()].sort((a,b)=>a.name.localeCompare(b.name)||a.armour-b.armour||a.boxes-b.boxes||a.arc-b.arc);
}
export function systemTemplates(raceId=DEFAULT_DESIGNER_RACE){
 const profile=getRaceProfile(raceId),types=new Map();if(profile.capabilities.construction!=='available')return [];
 for(const {id} of designerBases(raceId)){
  const {hull}=verifiedBase(id,raceId);
  for(const s of hull.scs.systems){
   if(!profile.systemTemplateKinds.includes(s.kind)||s.verified!==true)continue;
   const key=[s.kind,s.armour,s.boxes,s.iconValue??'',s.kind==='jump-engine'?hull.jumpDelay:''].join(':');
   if(!types.has(key))types.set(key,{id:id+'|'+s.id,kind:s.kind,armour:s.armour,boxes:s.boxes,rating:s.iconValue,jumpDelay:s.kind==='jump-engine'?hull.jumpDelay:null});
  }
 }
 return [...types.values()].sort((a,b)=>a.kind.localeCompare(b.kind)||a.boxes-b.boxes);
}
export function newDraft(baseId,raceId){
 const {hull,profile}=resolveReference(baseId,raceId);requireRaceCapability(profile,'construction');
 return {schemaVersion:1,raceId:profile.id,baseId,name:hull.name+' Custom Design',mode:'refit',percentageBasis:'original',year:2260,operations:[],layout:[],combat:{arcs:[],charts:{}},enhancements:[],fighters:[],allowUnofficial:false};
}
const checkSection=s=>sections.includes(s)?s:fail('Unknown section');
const findSystem=(h,id)=>h.scs.systems.find(x=>x.id===id)||fail('Unknown system '+id);
function invalidate(s){s.verified=false;delete s.damageBoxes;delete s.rows;delete s.geometryBoxCount;}
function syncCards(h){
 const counts=new Map();
 for(const m of h.weaponMounts)counts.set(m.weaponId,(counts.get(m.weaponId)||0)+1);
 h.weapons=[...counts].map(([id,n])=>({...clone(h.weapons.find(w=>w.id===id)??shipWeapon(id,n)),mounts:n}));
}
function draftMount(h,op,index,replace){
 const [sourceId,mountId,...rest]=String(op.templateId).split('|');
 if(rest.length||!sourceId||!mountId)fail('Invalid weapon template');
 const profile=raceForHull(h),source=verifiedBase(sourceId,profile.id).hull,m=source.weaponMounts.find(x=>x.id===mountId);
 if(!m||!profile.weaponIds.includes(m.weaponId)||!WEAPON_CATALOG[m.weaponId])fail('Unsupported weapon template');
 const original=findSystem(source,mountId);
 if(original.verified!==true||m.arc?.verified!==true)fail('Unverified source template');
 const old=replace?h.weaponMounts.find(x=>x.id===op.id):null;
 if(replace&&!old)fail('Unknown replacement mount');
 const section=checkSection(op.section??old?.section??m.section);
 if(!h.scs.sections?.includes(section)&&!h.scs.systems.some(s=>s.section===section))fail('Section not on this design');
 const id=old?.id??'draft_mount_'+index;
 if(!old&&h.scs.systems.some(s=>s.id===id))fail('Duplicate draft mount');
 const mountNumber=old?.mountNumber??(Math.max(0,...h.weaponMounts.map(x=>x.mountNumber??0))+1);
 const arc={verified:false,coverageDegrees:m.arc.coverageDegrees,source:'Draft source-template width; position/orientation not validated'};
 const nm={id,weaponId:m.weaponId,mountNumber,section,armour:m.armour,damageBoxes:m.damageBoxes,arc};
 const donorCard=source.weapons.find(w=>w.id===m.weaponId);
 if(!h.weapons.some(w=>w.id===m.weaponId)&&donorCard)h.weapons.push(clone(donorCard));
 const ns={id,kind:'weapon',section,armour:m.armour,boxes:m.damageBoxes,verified:false,weaponCardId:m.weaponId,mountNumber,displayName:WEAPON_CATALOG[m.weaponId].name+' · Mount '+mountNumber,...(Number.isSafeInteger(original.powerRequired??donorCard?.powerRequired)?{powerRequired:original.powerRequired??donorCard.powerRequired}:{})};
 if(old&&h.dedicatedWeaponPowerByMount?.[id]){delete h.dedicatedWeaponPowerByMount[id];h.dedicatedWeaponPower=Object.values(h.dedicatedWeaponPowerByMount).reduce((a,b)=>a+b,0);}
 if(old){h.weaponMounts[h.weaponMounts.indexOf(old)]=nm;h.scs.systems[h.scs.systems.findIndex(x=>x.id===id)]=ns;}
 else{h.weaponMounts.push(nm);h.scs.systems.push(ns);}
 syncCards(h);
}
function addSystem(h,op,index){
 const [sourceId,systemId,...rest]=String(op.templateId).split('|');
 if(rest.length||!sourceId||!systemId)fail('Invalid system template');
 const profile=raceForHull(h),source=verifiedBase(sourceId,profile.id).hull,s=clone(findSystem(source,systemId));
 if(s.verified!==true||!profile.systemTemplateKinds.includes(s.kind))fail('Unsupported system template');
 if(profile.id==='minbari'&&['jammer','tractor'].includes(s.kind)&&(!Number.isFinite(s.powerRequired)||s.powerRequired<0))fail('Specialist template requires recorded nominal power');
 if(profile.id==='minbari'&&s.kind==='jammer'&&h.scs.systems.some(x=>x.kind==='jammer'))fail('Multiple jammers require specialist review');
 const section=checkSection(op.section??s.section);
 if(!h.scs.sections?.includes(section)&&!h.scs.systems.some(x=>x.section===section))fail('Section not on this design');
 if(s.kind==='jump-engine'){
  if(h.scs.systems.some(x=>x.kind==='jump-engine'))fail('Second jump engine requires specialist review');
  h.jumpDelay=integer(op.jumpDelay??source.jumpDelay,'jump delay',1,100);
 }
 s.id=s.kind==='jump-engine'&&section==='aft'&&s.id==='jump_aft_centre'?'jump_aft_centre':'draft_system_'+index;s.section=section;invalidate(s);h.scs.systems.push(s);
}
function editSystem(h,op){
 const s=findSystem(h,op.id),v=op.value;
 if(op.field==='dedicatedPower'){
  if(s.kind!=='weapon')fail('Dedicated supply applies only to weapon mounts');
  const n=integer(v,'dedicated weapon supply',0,100),map={...(h.dedicatedWeaponPowerByMount??{})};
  if(n)map[s.id]=n;else delete map[s.id];
  h.dedicatedWeaponPowerByMount=map;h.dedicatedWeaponPower=Object.values(map).reduce((a,b)=>a+b,0);dedicatedWeaponSupply(h);return;
 }
 if(op.field==='boxes'){s.boxes=integer(v,'damage boxes',1,400);const m=h.weaponMounts.find(x=>x.id===s.id);if(m)m.damageBoxes=s.boxes;}
 else if(op.field==='armour'){s.armour=integer(v,'armour',0,20);const m=h.weaponMounts.find(x=>x.id===s.id);if(m)m.armour=s.armour;}
 else if(op.field==='iconValue'){
  if(!['sensor','engine','thruster'].includes(s.kind))fail('Rating not editable for this system');
  s.iconValue=integer(v,'system rating',1,40);
  if(s.kind==='sensor'){if(h.scs.systems.filter(x=>x.kind==='sensor').length!==1)fail('Multiple sensor arrays require separate review');h.sensorStrength=v;s.sensorStrength=v;}
 }else fail('Unknown system field');
 invalidate(s);
}
function editHull(h,op){
 const v=op.value,k=op.field;
 if(k==='extraPower')h.extraPower=integer(v,'surplus power',-40,100);
 else if(k==='initiativeBonus')h.initiativeBonus=integer(v,'initiative',-20,40);
 else if(k==='fighters'){
  if(h.hangar?.bays?.length)fail('Independent bay capacities require individual allocation; edit not supported');
  h.hangar.fighters=integer(v,'fighter capacity',0,120);
 }else if(k==='shuttles'){
  if(h.hangar?.bays?.length)fail('Independent bay capacities require individual allocation; edit not supported');
  h.hangar.shuttles=integer(v,'shuttle capacity',0,120);h.shuttles=h.hangar.shuttles;
 }else if(k==='turnDelayDivisor'){
  h.turnDelayDivisor=integer(v,'turn delay divisor',1,12);h.turnDelay=Array.from({length:12},(_,i)=>Math.ceil((i+1)/h.turnDelayDivisor));delete h.turnDelayRatio;
 }else if(k==='jumpDelay'){
  if(!h.scs.systems.some(s=>s.kind==='jump-engine'))fail('No jump engine');
  h.jumpDelay=integer(v,'jump delay',1,100);
 }else if(k==='enginePower'||k==='engineThrust'){
  h.engineEfficiency={...h.engineEfficiency,[k==='enginePower'?'power':'thrust']:integer(v,'engine ratio',1,20)};
 }else if(k.startsWith('defence:')){
  const side=k.slice(8);if(!['forward','aft','port','starboard'].includes(side))fail('Unknown defence side');h.defence={...h.defence,[side]:integer(v,'defence',1,30)};
 }else if(k==='elint'||k==='agile'){if(typeof v!=='boolean')fail('Invalid capability');h[k]=v;}
 else fail('Unknown hull field');
}
export function materialiseDraft(d){
 if(!d||d.schemaVersion!==1||!['refit','new-hull'].includes(d.mode)||!['original','rebuilt'].includes(d.percentageBasis)||typeof d.name!=='string'||!d.name.trim()||d.name.length>100||!Array.isArray(d.operations)||d.operations.length>500||!Array.isArray(d.enhancements)||d.enhancements.length>100||!Array.isArray(d.fighters)||d.fighters.length>20||typeof d.allowUnofficial!=='boolean')fail('Invalid design document');
 if(d.year!==null)integer(d.year,'scenario year',1,9999);
 const {hull:base,profile}=resolveReference(d.baseId,d.raceId),h=clone(base);requireRaceCapability(profile,'construction');
 h.id='valuation-draft-'+base.id;h.name=d.name;h.selectable=false;h.automaticCombatReady=false;h.completeForAutomaticCombat=false;h.verification={sourceReviewed:false,readyForCombat:false,valuationDraft:true};delete h.combatPoints;delete h.hitCharts;delete h.damageDiagram;delete h.scsImage;delete h.source;delete h.scs.source;
 const unresolved=new Set();
 if(profile.id!=='centauri'&&(d.enhancements.length||d.allowUnofficial))fail(profile.name+' optional enhancement eligibility requires source review');
 for(const [i,op] of d.operations.entries()){
  if(!op||typeof op!=='object')fail('Invalid design operation');
  if(profile.id!=='centauri'&&(op.field==='dedicatedPower'||op.type==='edit-hull'&&['elint','agile'].includes(op.field)))fail(profile.name+' specialist capability or dedicated supply requires separate source review');
  if(op.type==='edit-system'){editSystem(h,op);unresolved.add('Changed system geometry, armour and power budget require SCS design review');}
  else if(op.type==='edit-hull'){editHull(h,op);unresolved.add('Changed hull characteristics require engineering and rules review');}
  else if(op.type==='add-mount'||op.type==='replace-mount'){draftMount(h,op,i,op.type==='replace-mount');unresolved.add('New weapon placement, firing arcs, power budget and hit charts require review');}
  else if(op.type==='add-system'){addSystem(h,op,i);unresolved.add('New system placement, power budget and hit charts require review');}
  else if(op.type==='remove-system'){
   const s=findSystem(h,op.id);
   if(core.has(s.kind)||s.kind==='structure')fail('Core systems and structure cannot be removed in this prototype');
   h.scs.systems=h.scs.systems.filter(x=>x.id!==s.id);
   if(s.kind==='weapon'){h.weaponMounts=h.weaponMounts.filter(x=>x.id!==s.id);syncCards(h);if(h.dedicatedWeaponPowerByMount?.[s.id]){delete h.dedicatedWeaponPowerByMount[s.id];h.dedicatedWeaponPower=Object.values(h.dedicatedWeaponPowerByMount).reduce((a,b)=>a+b,0);}}
   if(s.kind==='jump-engine'&&!h.scs.systems.some(x=>x.kind==='jump-engine')){h.jumpDelay=null;unresolved.add('Loss of jump capability requires specialist review');}
   unresolved.add('Removed system changes layout, power budget and hit charts');
  }else fail('Unknown design operation');
 }
 dedicatedWeaponSupply(h);
 if(h.dedicatedWeaponPower)unresolved.add('Dedicated weapon-only normal supply is a house rule; no calibrated CP price');
 validateLayoutOverrides(h.scs.systems,d.layout??[]);
 validateCombatOverrides(h,base,d.combat??{});
 if(d.combat?.arcs?.length)unresolved.add('Changed firing arcs have no calibrated price; combat review required');
 if(Object.values(d.combat?.charts??{}).some(rows=>rows.some(r=>r!==null)))unresolved.add('Changed hit-location charts require rules and balance review');
 if(d.mode==='new-hull')unresolved.add('Original design based on reference geometry; complete new SCS and balance approval required');
 if(h.fixedFighterComplement)delete h.fixedFighterComplement;
 return {design:h,base,unresolved:[...unresolved]};
}
// Removing/undoing hardware must also remove overrides for vanished tracks.
export function reconcileDraftLayout(d){
 const {design,base}=materialiseDraft({...d,layout:[],combat:{}});
 const ids=new Set(design.scs.systems.map(s=>s.id));
 const layout=(d.layout??[]).filter(p=>ids.has(p.id));
 validateLayoutOverrides(design.scs.systems,layout);
 return {...d,layout,combat:reconcileCombatOverrides(design,base,d.combat??{})};
}
export function quoteDraft(d){
 const {design,base,unresolved}=materialiseDraft(d);
 // For unchanged hardware use the published price, including optional enhancement pricing.
 const unchanged=d.mode==='refit'&&d.operations.length===0;
 return quoteShip({mode:unchanged?'official':d.mode,hullId:base.id,raceId:raceForHull(base).id,design,percentageBasis:d.percentageBasis,year:d.year,allowUnofficial:d.allowUnofficial,enhancements:d.enhancements,fighters:d.fighters,unpriced:unresolved});
}
export function parseDraft(text){
 if(typeof text!=='string'||text.length>200000)fail('Design file too large');
 const d=JSON.parse(text);materialiseDraft(d);quoteDraft(d);return d;
}

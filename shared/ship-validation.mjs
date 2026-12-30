import {isReleasedCustomConversion} from './reviewed-custom-conversions.mjs';
import {customGeometryDraftIssues,isCustomGeometryDraftSystem} from './custom-geometry-review.mjs';
import {reviewedShadowOutpostProfile} from './shadow-outpost-source.mjs';
import {validCompositeArc} from './hex-lane-arcs.mjs';
import {isShadowCapitalSource,shadowCapitalProfileIssues,reviewedShadowCapitalProfile} from './shadow-capital-profile.mjs';
import {isShadowDestroyerSource,shadowDestroyerProfileIssues} from './shadow-destroyer-profile.mjs';
import {isShadowPatrolSource,shadowPatrolProfileIssues} from './shadow-patrol-profile.mjs';
import {outpostIssues,isShadowOutpost} from './shadow-outpost.mjs';
import {primordialProfileIssues,shadowEnhancementIssues} from './shadow-primordial.mjs';
import {fighterBombCarrierIssues} from './shadow-fighter-bomb-carrier.mjs';
import {phasingIssues} from './shadow-phasing.mjs';
import {diffuserIssues} from './shadow-diffusers.mjs';
import {hasShadowLayout,shadowStage1Issues} from './shadow-stage1.mjs';
import {planetKillerScenarioValuation,planetKillerWeightedLayout,reviewedPlanetKillerProfile,planetKillerSpecialMount} from './planet-killer-source-layout.mjs';
import {chameleonEquipmentIssues} from './chameleon-sensors.mjs';
import {isStarbase,validateStarbaseLayout,baseHasUnallocatedPrintedShortage} from './starbase-rules.mjs';
import {isOrbitalSatellite} from './orbital-satellite.mjs';
import {validateMissileMagazineTracks} from './missile-magazine-tracks.mjs';
import {isLightCombatVessel} from './reactor-survival.mjs';
import {assaultShuttleProfileForHull,LAKRIT,lakritCapacityForHull,ASSAULT_FLYER,TKHAR} from './combat-flyers.mjs';
import {cargoCraftProfile} from './cargo-rules.mjs';
import {shipTraitIssues} from './ship-traits.mjs';
import {validateHangarBays} from './hangar-bays.mjs';
import {verifiedClaw} from './grappling-claw-rules.mjs';
// Common structural validation; source-specific audits remain authoritative.
import {activationEvidenceProblems} from './ship-activation.mjs';
import {capacitorHullIssues,isCapacitorHull,reviewedVorlonCapacitorProfile} from './vorlon-power.mjs';
export function validateShipRecord(ship){
 const issues=[],warnings=[],bad=(path,message)=>issues.push({path,message}),warn=(path,message)=>warnings.push({path,message});
 const integer=(v,min=0)=>Number.isInteger(v)&&v>=min;
 const array=(v)=>Array.isArray(v)?v:[];
 const unique=(items,path)=>{const seen=new Set();for(const item of items){if(typeof item?.id!=='string'||!item.id||seen.has(item.id))bad(path,'Missing or duplicate ID: '+item?.id);seen.add(item?.id);}return seen;};
 if(!ship||typeof ship!=='object')return {valid:false,issues:[{path:'ship',message:'Missing ship record'}],warnings};
 for(const issue of customGeometryDraftIssues(ship))bad(issue.path,issue.message);
 for(const issue of capacitorHullIssues(ship,{allowActive:reviewedVorlonCapacitorProfile(ship)&&ship.importContractVersion===2&&ship.activationEvidence?.approvalMode==='source-reviewed'&&!activationEvidenceProblems(ship).length}))bad(issue.path,issue.message);
 const fixedGate=ship.id==='civilian-fixed-jump-gate'&&ship.source?.sha256==='a760fcbab79b81af97600001057c029b1c27edb86549e2f030b4bdd2280813cb'&&String(ship.source.page)==='118'&&ship.class==='enormous'&&ship.combatPoints===null&&ship.selectable===false&&ship.automaticCombatReady===false;
 if(!fixedGate&&ship.serviceYear===null&&!isCapacitorHull(ship)&&!isShadowPatrolSource(ship)&&!isShadowDestroyerSource(ship)&&!isShadowCapitalSource(ship)&&!reviewedShadowOutpostProfile(ship))bad('serviceYear','Null service year requires an explicitly reviewed Ancient or Primordial source');
 if(isShadowCapitalSource(ship))for(const message of shadowCapitalProfileIssues(ship))bad('shadowCapitalProfile',message);
 if(isShadowDestroyerSource(ship))for(const message of shadowDestroyerProfileIssues(ship))bad('shadowDestroyerProfile',message);
 if(isShadowPatrolSource(ship))for(const message of shadowPatrolProfileIssues(ship))bad('shadowPatrolProfile',message);
 for(const issue of phasingIssues(ship))bad(issue.path,issue.message);
 for(const issue of diffuserIssues(ship))bad(issue.path,issue.message);
 for(const issue of shadowStage1Issues(ship))bad(issue.path,issue.message);
 for(const issue of outpostIssues(ship))bad(issue.path,issue.message);
 for(const issue of primordialProfileIssues(ship))bad(issue.path,issue.message);
 for(const issue of shadowEnhancementIssues(ship))bad(issue.path,issue.message);
 for(const issue of fighterBombCarrierIssues(ship))bad(issue.path,issue.message);
 for(const issue of shipTraitIssues(ship))bad(issue.path,issue.message);
 for(const message of chameleonEquipmentIssues(ship))bad('chameleonSensors',message);
 if(ship.servicePeriod!==undefined){const p=ship.servicePeriod;if(!p||!integer(p.start,1)||!integer(ship.serviceYear,1)||p.start<ship.serviceYear||p.end!==null&&(!integer(p.end,1)||p.end<p.start))bad('servicePeriod','Invalid inclusive service period');}
 for(const k of ['id','name','faction','class'])if(typeof ship[k]!=='string'||!ship[k].trim())bad(k,'Required text');
 const unpricedDraft=ship.combatPoints===null&&ship.valuationStatus==='unpriced'&&ship.selectable===false&&ship.automaticCombatReady===false;
 if(ship.valuationStatus==='unpriced'&&!unpricedDraft)bad('valuationStatus','Unpriced records must remain disabled with null combat points');
 if(!fixedGate&&!unpricedDraft&&!isReleasedCustomConversion(ship)&&!reviewedShadowOutpostProfile(ship)&&!planetKillerScenarioValuation(ship)&&(ship.combatPoints===0?ship.provisionalCombatPoints!==true||ship.source?.printedPointValue!=='?':!integer(ship.combatPoints,1)||ship.provisionalCombatPoints===true))bad('combatPoints','Zero requires a provisional unknown printed valuation or the exact user-authorised Planet-Killer N/A source with zero game points');
 for(const k of ['sensorStrength','dataRevision'])if(!integer(ship[k],1))bad(k,'Expected positive integer');
 if(!ship.source?.publication||!ship.source?.revision)bad('source','Publication and revision required');
 for(const k of ['forward','aft','port','starboard'])if(!integer(ship.defence?.[k],1))bad('defence.'+k,'Missing defence value');
 for(const k of ['turnCost','turnDelay'])if(!Array.isArray(ship[k])||ship[k].length!==12||ship[k].some(v=>!integer(v)&&!(fixedGate&&v===null)))bad(k,'Expected twelve nonnegative speed entries');
 const systems=array(ship.scs?.systems),weapons=array(ship.weapons),mounts=array(ship.weaponMounts);
 if(!systems.length)bad('scs.systems','Missing systems');
 unique(systems,'scs.systems');const weaponIds=unique(weapons,'weapons');unique(mounts,'weaponMounts');
 const boxes=new Set(),numbers=new Set();let total=0;
 if(systems.some(s=>array(s.damageBoxes).some(b=>b.value!==undefined&&(!Number.isSafeInteger(b.value)||b.value<1||b.value!==1&&s.kind!=='structure'))))bad('scs.systems','Invalid weighted damage cells');
 for(const s of systems){
  const p='scs.systems.'+s.id;
  if(!integer(s.armour))bad(p+'.armour','Expected nonnegative integer');
  if(!integer(s.boxes,1)||array(s.damageBoxes).length!==s.boxes||array(s.rows).some(v=>!integer(v,1))||array(s.rows).reduce((a,b)=>a+b,0)!==s.boxes)bad(p,'Damage track count mismatch');
  if(s.verified!==true&&!isCustomGeometryDraftSystem(ship,s))bad(p,'System not verified');
  if(s.kind==='grappling-claw'&&!verifiedClaw(s))bad(p,'Claw requires verified arc and zero power');
  for(const b of array(s.damageBoxes)){const r=b.rect;if(!Array.isArray(r)||r.length!==4||!r.every(Number.isFinite)||r[2]<=r[0]||r[3]<=r[1])bad(p,'Invalid damage rectangle');else{const key=r.join(',');if(boxes.has(key))bad(p,'Duplicate damage rectangle');boxes.add(key);}total++;}
 }
 if(ship.damageDiagram?.totalBoxes!==total)bad('damageDiagram.totalBoxes','Whole-sheet count mismatch');
 for(const w of weapons){const p='weapons.'+w.id;if(!integer(w.powerRequired))bad(p,'Invalid power requirement');if(!Array.isArray(w.fireControl)||w.fireControl.length!==3||w.fireControl.some(v=>v!==null&&!Number.isFinite(v)))bad(p,'Invalid fire control');if(!array(w.firingOptions).length&&!(w.id==='planet-cracker-beam'&&reviewedPlanetKillerProfile(ship)))bad(p,'Missing firing options');const count=mounts.filter(m=>m.weaponId===w.id).length;if(w.mounts!==undefined&&w.mounts!==count)warn(p,'Declared mount count differs from mount records');}
 for(const m of mounts){const p='weaponMounts.'+m.id,s=systems.find(x=>x.id===m.id);if(!weaponIds.has(m.weaponId))bad(p,'Unknown weapon');if(!s||s.kind!=='weapon'||s.armour!==m.armour||s.boxes!==m.damageBoxes||s.weaponCardId!==m.weaponId)bad(p,'System/mount mismatch');if(!integer(m.mountNumber,1)||numbers.has(m.mountNumber))bad(p,'Invalid or duplicate mount number');numbers.add(m.mountNumber);if(!planetKillerSpecialMount(ship,m)&&(!(m.arc?.verified===true||m.arc?.verified===false&&isCustomGeometryDraftSystem(ship,s)&&/^[a-f0-9]{64}$/.test(ship.geometryProvenance?.mountDigest??'')&&typeof m.arc.source==='string'&&m.arc.source.length>0)||![m.arc.start,m.arc.end,m.arc.coverageDegrees].every(Number.isFinite)||m.arc.coverageDegrees<=0||m.arc.coverageDegrees>360||!validCompositeArc(m.arc)))bad(p,'Invalid or unverified arc');}
 for(const s of systems.filter(x=>x.kind==='weapon'))if(!mounts.some(m=>m.id===s.id))bad('scs.systems.'+s.id,'Missing weapon mount');
 const lcv=isLightCombatVessel(ship),osat=isOrbitalSatellite(ship),base=isStarbase(ship);
 if(ship.decelerationCost!==undefined&&(!integer(ship.decelerationCost,1)||base||osat))bad('decelerationCost','Separate positive printed deceleration cost requires a mobile hull');
 if(base){try{validateStarbaseLayout(ship);}catch(e){bad('baseLayout',e.message);}
  if(ship.accelerationCost!==0||ship.initiativeBonus!==0||ship.pivotCost!==null||ship.rollCost!==null||ship.jumpDelay!==null||ship.turnCost?.some(Boolean)||ship.turnDelay?.some(Boolean)||(ship.extraPower!==0&&!baseHasUnallocatedPrintedShortage(ship)))bad('movement','Stationary base requires reviewed power notation and no conventional manoeuvring or initiative');
  if(!systems.some(s=>s.kind==='command'&&s.section==='primary')||!systems.some(s=>s.kind==='sensor'&&s.section==='primary')||systems.some(s=>s.kind==='jump-engine'))bad('scs.systems','Base requires primary command and sensors and no jump engine');
 }
 if(osat){
  if(ship.unmanned!==true)bad('unmanned','Reviewed unmanned satellite required');
  if(ship.accelerationCost!==0||ship.pivotCost!==null||ship.rollCost!==null||ship.jumpDelay!==null||ship.turnCost?.some(Boolean)||ship.turnDelay?.some(Boolean))bad('movement','Orbital satellite has no conventional manoeuvring');
  if(systems.some(s=>s.section!=='primary'||['engine','command','drive','control','hangar','jump-engine'].includes(s.kind))||['thruster','sensor','reactor','structure'].some(k=>systems.filter(s=>s.kind===k).length!==1)||systems.find(s=>s.kind==='thruster')?.iconValue!==undefined)bad('scs.systems','Satellite requires primary-only physical systems and one unrated pivot suite');
  if(Object.keys(ship.hitCharts??{}).length!==1||ship.hitCharts?.primary?.some(row=>row[2]==='primary'))bad('hitCharts','Satellite requires one primary chart');
  for(const row of ship.hitCharts?.primary??[]){const ids=ship.hitLocationOverrides?.primary?.[row[2]];if(!Array.isArray(ids)||!ids.length||ids.some(id=>!systems.some(s=>s.id===id)))bad('hitLocationOverrides.primary.'+row[2],'Satellite requires real physical systems');}
 }
 for(const section of lcv||osat||hasShadowLayout(ship)?['primary']:ship.hitRouting==='side-only'?['port','starboard','primary']:['forward','aft','primary'])if(!Array.isArray(ship.hitCharts?.[section]))bad('hitCharts.'+section,'Missing hit chart');
 if(lcv){
  if(Object.keys(ship.hitCharts??{}).length!==1||ship.hitCharts?.primary?.some(row=>row[2]==='primary'))bad('hitCharts','LCV requires one chart without primary rerolls');
  for(const k of ['control','drive','reactor','structure'])if(systems.filter(s=>s.kind===k).length!==1)bad('scs.systems.'+k,'LCV requires exactly one physical '+k);
  if(systems.some(s=>['sensor','command','engine','thruster','hangar'].includes(s.kind))||systems.some(s=>s.section!=='primary'))bad('scs.systems','LCV uses combined systems and one section; no hangar or separate thrusters');
  if(ship.hangar?.fighters||ship.hangar?.shuttles||ship.hangar?.flyers||ship.hangar?.assaultShuttles)bad('hangar','LCV cannot carry small craft');
  if(systems.find(s=>s.kind==='structure')?.id!=='primary_structure')bad('scs.systems.structure','LCV requires primary_structure track');
  for(const row of ship.hitCharts?.primary??[]){const ids=ship.hitLocationOverrides?.primary?.[row[2]];if(!Array.isArray(ids)||!ids.length||ids.some(id=>!systems.some(s=>s.id===id)))bad('hitLocationOverrides.primary.'+row[2],'LCV chart requires real physical systems');}
 }
 for(const [section,chart] of Object.entries(ship.hitCharts||{})){let next=1;for(const row of array(chart)){if(!Array.isArray(row)||row[0]!==next||!integer(row[1],next)||typeof row[2]!=='string'){bad('hitCharts.'+section,'Invalid or discontinuous hit range');break;}next=row[1]+1;}if(next!==21)bad('hitCharts.'+section,'Expected complete d20 coverage');}
 if(ship.scs?.combatFlyerTracks!==undefined){const tracks=array(ship.scs.combatFlyerTracks);if(tracks.length!==ship.combatFlyers?.capacity)bad('scs.combatFlyerTracks','Flyer track count mismatch');unique(tracks,'scs.combatFlyerTracks');let n=0;for(const t of tracks){if(t.boxes!==ship.combatFlyers?.damageBoxesEach||array(t.damageBoxes).length!==t.boxes)bad('scs.combatFlyerTracks.'+t.id,'Damage count mismatch');for(const b of array(t.damageBoxes)){const r=b.rect;if(!Array.isArray(r)||r.length!==4||!r.every(Number.isFinite)||r[0]<0||r[1]<0||r[2]>612||r[3]>792||r[2]<=r[0]||r[3]<=r[1]||boxes.has(r.join(',')))bad('scs.combatFlyerTracks.'+t.id,'Invalid or duplicate rectangle');else boxes.add(r.join(','));n++;}}if(n!==ship.damageDiagram?.combatFlyerBoxes)bad('damageDiagram.combatFlyerBoxes','Flyer box count mismatch');}
 if(ship.hangar?.lifeboats!==undefined){const h=ship.hangar;if(!integer(h.lifeboats)||h.lifeboats>0&&(!integer(h.lifeboatThrust,1)||!integer(h.lifeboatDamageBoxes,1)||!integer(h.lifeboatArmour)||!Array.isArray(h.lifeboatDefence)||h.lifeboatDefence.length!==2||h.lifeboatDefence.some(v=>!integer(v,1))))bad('hangar.lifeboats','Invalid lifeboat complement');}
 if(ship.hangar?.lifeboats){const tracks=array(ship.scs?.lifeboatTracks);if(tracks.length!==ship.hangar.lifeboats)bad('scs.lifeboatTracks','Lifeboat track count mismatch');unique(tracks,'scs.lifeboatTracks');let n=0;for(const t of tracks){if(t.boxes!==ship.hangar.lifeboatDamageBoxes||array(t.damageBoxes).length!==t.boxes)bad('scs.lifeboatTracks.'+t.id,'Damage count mismatch');for(const b of array(t.damageBoxes)){const r=b.rect;if(!Array.isArray(r)||r.length!==4||!r.every(Number.isFinite)||r[0]<0||r[1]<0||r[2]>612||r[3]>792||r[2]<=r[0]||r[3]<=r[1]||boxes.has(r.join(',')))bad('scs.lifeboatTracks.'+t.id,'Invalid or duplicate rectangle');else boxes.add(r.join(','));n++;}}if(n!==ship.damageDiagram?.lifeboatBoxes)bad('damageDiagram.lifeboatBoxes','Lifeboat box count mismatch');}
 if(ship.hangar?.cargoFlyers!==undefined||ship.scs?.cargoFlyerTracks!==undefined){
  const h=ship.hangar??{},tracks=array(ship.scs?.cargoFlyerTracks),count=h.cargoFlyers,profile=cargoCraftProfile(h.cargoFlyerProfile);
  if(!integer(count)||count!==tracks.length||count>0&&(!profile||h.cargoFlyerDamageBoxes!==profile.boxes||(h.bays?.length?h.bays.reduce((n,b)=>n+(b.cargoFlyers??0),0)!==count:systems.filter(s=>s.kind==='hangar').length!==1||systems.find(s=>s.kind==='hangar')?.boxes!==count||h.fighters!==0||h.shuttles!==0||h.flyers||h.assaultShuttles||h.breachingPods||h.lifeboats||h.yachts)))bad('hangar.cargoFlyers','Fixed dedicated cargo complement must match source hangar and reviewed profile');
  unique(tracks,'scs.cargoFlyerTracks');let n=0;for(const t of tracks){if(t.boxes!==profile?.boxes||array(t.damageBoxes).length!==t.boxes)bad('scs.cargoFlyerTracks.'+t.id,'Cargo Flyer box count mismatch');for(const b of array(t.damageBoxes)){const r=b.rect;if(!Array.isArray(r)||r.length!==4||!r.every(Number.isFinite)||r[0]<0||r[1]<0||r[2]>612||r[3]>792||r[2]<=r[0]||r[3]<=r[1]||boxes.has(r.join(',')))bad('scs.cargoFlyerTracks.'+t.id,'Invalid or duplicate rectangle');else boxes.add(r.join(','));n++;}}
  if(n!==ship.damageDiagram?.cargoFlyerBoxes)bad('damageDiagram.cargoFlyerBoxes','Cargo Flyer box count mismatch');
 }
 for(const s of systems.filter(s=>s.kind==='cargo'))if(!integer(s.transferRate,1))bad('scs.systems.'+s.id,'Missing printed cargo transfer rating');
 for(const s of systems.filter(s=>s.kind==='passengers'))if(!integer(s.transferRate,1))bad('scs.systems.'+s.id,'Missing passenger transfer rating');
 if(ship.assaultShuttleComplement){
  const a=ship.assaultShuttleComplement,h=ship.hangar;
  const profile=assaultShuttleProfileForHull(ship);
  if(!profile||!integer(a.capacity,1)||a.capacity!==h?.assaultShuttles||a.combatPointsEach!==profile.cost||a.damageBoxesEach!==profile.boxes||profile===ASSAULT_FLYER&&(ship.faction!=='Minbari'||a.capacity>2)||profile===TKHAR&&(ship.faction!=='Narn Regime'||a.capacity>12)||profile===LAKRIT&&a.capacity!==lakritCapacityForHull(ship))bad('assaultShuttleComplement','Invalid reviewed assault shuttle complement');
  const group=ship.smallCraftDamageTracks??{},ordinary=array(group.ordinaryShuttles),armed=array(group.assaultShuttles);
  if(ordinary.length!==h?.shuttles||armed.length!==a.capacity)bad('smallCraftDamageTracks','Shuttle slot count mismatch');
  let n=0;
  for(const [tracks,size] of [[ordinary,h?.shuttleDamageBoxes],[armed,a.damageBoxesEach]])for(const t of tracks){
   if(!Array.isArray(t)||t.length!==size){bad('smallCraftDamageTracks','Damage count mismatch');continue;}
   for(const b of t){const r=b.rect;if(!Array.isArray(r)||r.length!==4||!r.every(Number.isFinite)||r[0]<0||r[1]<0||r[2]>612||r[3]>792||r[2]<=r[0]||r[3]<=r[1]||boxes.has(r.join(',')))bad('smallCraftDamageTracks','Invalid or duplicate rectangle');else boxes.add(r.join(','));n++;}
  }
  if(n!==ship.damageDiagram?.smallCraftBoxes)bad('damageDiagram.smallCraftBoxes','Shuttle box count mismatch');
 }
 for(const k of ['fighters','shuttles'])if(!integer(ship.hangar?.[k]))bad('hangar.'+k,'Invalid capacity');
 issues.push(...validateHangarBays(ship),...validateMissileMagazineTracks(ship));
 return {valid:issues.length===0,issues,warnings,systemCount:systems.length,damageBoxCount:total,mountCount:mounts.length};
}

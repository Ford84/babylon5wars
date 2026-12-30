import {reviewedDraziOsatSource} from '../shared/drazi-osat-profile.mjs';
import {isDeepStrictEqual} from 'node:util';
import {constellationTestHull} from '../shared/confederation-constellation-test.mjs';
// Limit the new import capabilities to the reviewed layout and its exact drive,
// shield and weapon installations. An unrelated hull cannot opt in by name.
function reviewedConstellation(h){
 if(h?.id!=='confederation-constellation-v1-2e-st'||h.faction!=='Confederation'||h.source?.sha256!=='b9958f0776d7d14538b4cc243fee7d5a0f0008a7bae47b1925e4e3195c5818be')return false;
 const source=constellationTestHull();
 const mounts=source.weaponMounts.map(({firingArcVerified,individualGuns,...m})=>m);
 return h.hangar?.shuttles===0&&h.hangar?.fighters===0&&h.hangarRate===6&&
  isDeepStrictEqual(h.weaponMounts,mounts)&&['scs','hitCharts','hitLocationOverrides','impulseDrive','warpDrive','graviticDrive','regenerativeShields','confederationRules'].every(k=>isDeepStrictEqual(h[k],source[k]));
}
import {unresolvedVariantDeployment} from '../shared/variant-deployment.mjs';
import {reviewedShadowOutpostProfile} from '../shared/shadow-outpost-source.mjs';
import {validCompositeArc} from '../shared/hex-lane-arcs.mjs';
import {isCustomGeometryDraftSystem} from '../shared/custom-geometry-review.mjs';
import {isShadowCapitalSource,shadowCapitalProfileIssues,reviewedShadowCapitalProfile} from '../shared/shadow-capital-profile.mjs';
import {isShadowDestroyerSource,reviewedShadowDestroyerProfile} from '../shared/shadow-destroyer-profile.mjs';
import {isShadowPatrolSource,reviewedShadowPatrolProfile} from '../shared/shadow-patrol-profile.mjs';
import {newSpecialistDamage} from '../shared/specialist-combat-state.mjs';
import {reviewedPlanetKillerProfile,planetKillerSpecialMount} from '../shared/planet-killer-source-layout.mjs';
import {isWorthusSource,WORTHUS_POWER_POLICY} from '../shared/worthus-layout.mjs';
import {isStarbase,validateStarbaseLayout,baseHasUnallocatedPrintedShortage} from '../shared/starbase-rules.mjs';
import {isOrbitalSatellite} from '../shared/orbital-satellite.mjs';
import {compatibleInterceptorGeneration} from '../shared/interceptor-rules.mjs';
import {hasMultipleSensors} from '../shared/sensor-arrays.mjs';
import {validMagazineTracks} from '../shared/missile-magazine-tracks.mjs';
import {isLightCombatVessel} from '../shared/reactor-survival.mjs';
import {reviewedVariantFamily} from '../shared/deployment-families.mjs';
import {yachtCapacity} from '../shared/armed-yacht.mjs';
import {SHIP_TRAITS,shipTraitIssues} from '../shared/ship-traits.mjs';
import {canReuseShipModel} from '../shared/ship-assets.mjs';
import {SHIP_SCHEMA,validateImportVersion} from './ship-import-schema.mjs';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {reviewedBattleDestroyerProfile,reviewedLightCruiserProfile,reviewedModernVorlonProfile,reviewedHeavyDestroyerProfile,reviewedVorlonCapacitorProfile} from '../shared/vorlon-power.mjs';
import {modernProfiles,lightningWeaponId,dischargeWeaponId} from '../shared/vorlon-modern-weapons.mjs';
import {reviewedShipMechanic} from '../shared/ship-mechanic-registry.mjs';
import {WEAPON_CATALOG,shipWeapon} from '../shared/weapon-catalog.mjs';
import {crewQuality} from '../shared/crew-rules.mjs';
import {officerRoster} from '../shared/officer-rules.mjs';
import {validateHangarBays} from '../shared/hangar-bays.mjs';
import {initialiseAdvancedState,fixedSystemPower} from '../shared/advanced-ship-state.mjs';
import {combatFlyerCapacity,carrierArmedShuttleProfile} from '../shared/flyer-shuttle.mjs';
import {podProfile,boardingPurchase} from '../shared/breaching-pod-rules.mjs';
import {fighterAllowedInHangar,FIGHTER_CATALOG} from '../shared/fighter-catalog.mjs';
import {weaponTypeForRecord} from '../shared/weapon-types.mjs';
import {hasFirstOneCapability,isFirstOneTechnology,weaponTechnologyOrigin} from '../shared/first-one-technology.mjs';
import {verifiedClaw} from '../shared/grappling-claw-rules.mjs';
import {activationEvidenceProblems} from '../shared/ship-activation.mjs';
import {reviewedMobileEnormousHull} from '../shared/mobile-enormous-hull.mjs';
const freedomStation=h=>h.id==='civilian-freedom-station'&&h.faction==='Civilian'&&h.source?.sha256==='dd96a42ffd8fb8c3567f8c3be7586a6e808e4d1bdfa29c7696ecc766d2150474'&&isStarbase(h);
const integer=(v,min=0)=>Number.isSafeInteger(v)&&v>=min;
const finite=(v,min=0)=>Number.isFinite(v)&&v>=min;
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
export const IMPORT_SYSTEM_KINDS=new Set(['weapon','thruster','structure','command','sensor','engine','reactor','hangar','jump-engine','shield','jammer','tractor','self-repair','passengers','quarters','cargo','grappling-claw','control','drive','reload-rack','capacitor','aegis-sensor-pod']);
export const importSystemSupported=(h,kind)=>IMPORT_SYSTEM_KINDS.has(kind)||(['warp-engine','regenerative-generator','regenerative-projector'].includes(kind)&&reviewedConstellation(h))||(['pilot','energy-diffuser','phasing-drive'].includes(kind)&&(reviewedShadowPatrolProfile(h)||reviewedShadowDestroyerProfile(h)||reviewedShadowCapitalProfile(h)||reviewedShadowOutpostProfile(h)));
const classes=new Set(['capital','heavy_combat','hcv','medium','light_combat','lcv','light-combat-vessel','light_combat_vessel','osat','orbital_satellite']);
const verifiedArc=a=>a?.verified===true&&[a.start,a.end].every(x=>finite(x)&&x<=360)&&finite(a.coverageDegrees)&&a.coverageDegrees>0&&a.coverageDegrees<=360&&validCompositeArc(a);
const list=v=>Array.isArray(v)?v:[];
// Schema metadata may contain source notes, but unrecognised mechanical fields
// cannot pass the activation review. Dictionary keys are validated separately.
export function unknownCapabilityFields(value,schema=SHIP_SCHEMA,path='ship'){
 if(!schema||value==null)return [];
 if(schema.$ref)schema=SHIP_SCHEMA.$defs[schema.$ref.split('/').at(-1)];
 if(Array.isArray(value))return value.flatMap((x,i)=>unknownCapabilityFields(x,schema.items,path+'.'+i));
 if(!object(value)||!schema.properties)return [];
 const findings=[];
 for(const [k,v] of Object.entries(value)){
  if(Object.hasOwn(schema.properties,k))findings.push(...unknownCapabilityFields(v,schema.properties[k],path+'.'+k));
  else if(object(schema.additionalProperties))findings.push(...unknownCapabilityFields(v,schema.additionalProperties,path+'.'+k));
  else if(!['ship.verification','ship.source','ship.scs.source'].includes(path))findings.push(path+'.'+k);
 }
 return findings;
}
export function shipCapabilityReport(raw,{existing=[]}={}){
 const findings=[],add=(capability,status,path,message)=>findings.push({capability,status,path,message});
 const check=(cap,path,ok,message)=>add(cap,ok?'supported':'missing-or-invalid',path,ok?'Structural capability check passed':message);
 const review=(cap,path,message)=>add(cap,'unverified',path,message);
 const unsupported=(cap,path,message)=>add(cap,'unsupported',path,message);
 const safe=(cap,path,fn)=>{try{fn();add(cap,'supported',path,'Existing rules helper accepted configuration');}catch(e){add(cap,'missing-or-invalid',path,e.message);}};
 const h={...raw,weapons:list(raw?.weapons).map(w=>(Object.hasOwn(WEAPON_CATALOG,w?.id??'')||w?.id==='planet-cracker-beam'&&reviewedPlanetKillerProfile(raw))?shipWeapon(w.id,w.mounts,w.technologyOrigin?{technologyOrigin:w.technologyOrigin}:{}):w)};
 const schema=validateImportVersion(raw);
 if(!schema.valid)for(const i of schema.issues)add('schema','missing-or-invalid',i.path,i.message);
 if(schema.version==='legacy-unversioned')review('schema','schemaVersion','Unversioned source requires v2 migration before activation');
 for(const issue of shipTraitIssues(raw))unsupported('traits',issue.path,issue.message);
 for(const trait of SHIP_TRAITS.filter(t=>Array.isArray(raw.traits)&&raw.traits.includes(t)))check('traits','traits.'+trait,true,'');
 for(const p of unknownCapabilityFields(raw))unsupported('schema',p,'Unrecognised field; register its semantics or document it as source-only metadata');
 if(list(raw.sourceMechanics).some(r=>['class-s-missile-magazine','ship-missile-magazines'].includes(r.id))||h.scs?.systems?.some(s=>s.kind==='reload-rack'))check('weapons','sourceMechanics.magazines',validMagazineTracks(h),'Source magazine tracks must identify each rack and its unique ammunition boxes');
 for(const rule of list(raw.sourceMechanics)){
  const known=rule.kind==='weapon'?!!WEAPON_CATALOG[rule.id]?.firingOptions:rule.kind==='system'?IMPORT_SYSTEM_KINDS.has(rule.id):reviewedShipMechanic(rule.id);
  if(known)check('mechanics','sourceMechanics.'+rule.id,true,'');else unsupported('mechanics','sourceMechanics.'+rule.id,rule.description+' — '+rule.sourceReference);
 }
 if(h.valuationStatus==='unpriced')unsupported('valuation','combatPoints','Unpriced draft requires a reviewed combat valuation before fleet activation');
 try{const result=validateShipRecord(h);for(const i of [...result.issues,...result.warnings])add('structural','missing-or-invalid',i.path,i.message);}catch(e){add('structural','missing-or-invalid','ship',e.message);}
 const systems=list(h.scs?.systems),byId=new Map(systems.map(s=>[s.id,s])),sections=new Set(list(h.scs?.sections));
 const ofKind=k=>systems.filter(s=>s.kind===k);
 check('source','source.sha256',typeof h.source?.sha256==='string'&&/^[0-9a-f]{64}$/i.test(h.source.sha256),'Original PDF fingerprint required');
 if(h.scs?.source?.sha256)check('source','scs.source.sha256',h.scs.source.sha256===h.source?.sha256,'SCS source hash differs from hull source');
 review('source','source','Original sheet transcription and rule references require human/source review');
 if((h.confederationRules||h.warpDrive||h.impulseDrive||h.regenerativeShields||h.scs?.projectionTracks||h.scs?.systems?.some(s=>s.shieldType==='confederation-em-gravitic'))&&!reviewedConstellation(h))unsupported('equipment','confederationRules','A matching reviewed Confederation installation is required');
 if(!(h.id==='civilian-freedom-station-2258'&&h.faction==='Civilian'&&isStarbase(h)&&h.source?.sha256==='dd96a42ffd8fb8c3567f8c3be7586a6e808e4d1bdfa29c7696ecc766d2150474')&&!freedomStation(h)&&!reviewedConstellation(h)&&!(h.id==='tfs-blockade-runner-v1-2e-rpp'&&h.faction==='Tirrith Free State'&&h.source?.sha256==='5f03cc4e848d25d5b46acb89ebcf3c79194ec930315857b50b402e6536e44635'&&h.hitRouting==='side-only'&&h.compulsoryDefensiveEW?.minimum===4&&h.compulsoryDefensiveEW?.criticalLossPerReduction===2)&&!(h.id==='tfs-system-monitor-v2-2e-sf2'&&h.faction==='Tirrith Free State'&&h.source?.sha256==='bbcca36064783b0207adb8a6790b6b03eb9a1c205c6c5568d01d1c830816e14b'&&h.extraPower===-4&&h.limitedDeploymentPercent===33)&&!reviewedDraziOsatSource(h)&&!['Centauri Republic','Minbari','Narn Regime','Earth Alliance','Vorlon Empire','Raiders','Belt Alliance'].includes(h.faction)&&!reviewedShadowPatrolProfile(h)&&!reviewedShadowDestroyerProfile(h)&&!reviewedShadowCapitalProfile(h)&&!reviewedShadowOutpostProfile(h))unsupported('faction','faction','New faction needs explicit fleet/race support and its actual racial mechanics; no full battle acceptance required');
 const patrol=reviewedShadowPatrolProfile(h),destroyer=reviewedShadowDestroyerProfile(h),capital=reviewedShadowCapitalProfile(h),outpost=reviewedShadowOutpostProfile(h),shadow=patrol||destroyer||capital||outpost;
 if(outpost)safe('equipment','shadowEquipment',()=>newSpecialistDamage(h));
 if(isShadowCapitalSource(h)){check('equipment','shadowCapitalProfile',capital,'Exact printed capital configuration required');if(capital)safe('equipment','shadowEquipment',()=>newSpecialistDamage(h));}
 if(isShadowDestroyerSource(h)){
  check('equipment','shadowDestroyerProfile',destroyer,'Exact printed Destroyer-family configuration required');
  if(destroyer)safe('equipment','shadowEquipment',()=>newSpecialistDamage(h));
  // Exact source-family battle and typography acceptance passed on 3510843f, workflow 48905582309.
  // Normal original-PDF review and immutable asset evidence remain required.
 }
 if(isShadowPatrolSource(h)){
  check('equipment','shadowPatrolProfile',patrol,'Exact physical source configuration required');
  if(patrol)safe('equipment','shadowEquipment',()=>newSpecialistDamage(h));
  // Exact-source Patrol acceptance passed on 3832e812 (workflow 48820347552).
  // Ordinary importer still requires source.pdf, actual review and both SVGs.
 }
 const base=isStarbase(h);
 const capacitor=h.powerModel==='capacitor';
 const reviewedVorlon=reviewedBattleDestroyerProfile(h)&&['vorlon-capacitor-power','vorlon-lightning-attachment','vorlon-limited-autonomy','first-one-advanced-armour'].every(id=>list(raw.sourceMechanics).some(r=>r.id===id)&&reviewedShipMechanic(id));
 const reviewedLightCruiser=reviewedLightCruiserProfile(h)&&['vorlon-capacitor-power','vorlon-light-cruiser-lightning-profile'].every(id=>list(raw.sourceMechanics).some(r=>r.id===id)&&reviewedShipMechanic(id));
 if(capacitor){if(reviewedVorlon||reviewedLightCruiser||reviewedModernVorlonProfile(h)||reviewedHeavyDestroyerProfile(h)||reviewedVorlonCapacitorProfile(h))check('power','powerModel',true,'');else unsupported('power','powerModel','Capacitor hull needs an explicitly reviewed supported runtime profile');}
 if(hasFirstOneCapability(h,'advancedArmour'))check('defence','firstOne.capabilities.advancedArmour',true,'Shared advanced armour resolution is available; source review remains required');
 if(hasFirstOneCapability(h,'advancedSensors'))check('ew','firstOne.capabilities.advancedSensors',true,'Shared advanced sensor targeting and EW resolution is available; source review remains required');
 if(hasFirstOneCapability(h,'selfRepair'))check('repair','firstOne.capabilities.selfRepair',ofKind('self-repair').length>0,'Self-repair capability requires at least one printed self-repair system');
 if(base)safe('hull','baseLayout',()=>validateStarbaseLayout(h));
 if(isWorthusSource(h)&&h.sourceMechanics?.find(m=>m.id==='worthus-shared-sections')?.printedData?.implementationPowerPolicy!==WORTHUS_POWER_POLICY)unsupported('power','baseNetwork','Worthus needs explicit documented symmetric shared-reactor implementation policy');
 if(baseHasUnallocatedPrintedShortage(h))unsupported('power','baseNetwork','Printed global power shortage needs source-backed section supply or adjudicated isolation rules');
 if(!classes.has(h.class)&&!(base&&h.class==='enormous')&&!(h.class==='enormous'&&(reviewedMobileEnormousHull(h)||outpost)))unsupported('hull','class','Hull class does not have an explicitly reviewed ship import path');
 check('movement','engineEfficiency',shadow?h.engineEfficiency===null:integer(h.engineEfficiency?.power,1)&&integer(h.engineEfficiency?.thrust,1),'Positive printed power/thrust ratio required');
 check('movement','accelerationCost',(isOrbitalSatellite(h)||base||outpost)?h.accelerationCost===0:integer(h.accelerationCost,1),'Positive printed acceleration cost required');
 if(h.decelerationCost!==undefined)check('movement','decelerationCost',!base&&!isOrbitalSatellite(h)&&integer(h.decelerationCost,1),'Separate positive printed deceleration cost required');
 for(const k of ['turnCost','turnDelay']){
  const r=h[k+'Ratio'],div=h[k+'Divisor'],values=h[k];
  check('movement',k,Array.isArray(values)&&values.length===12&&values.every(n=>integer(n)),'Twelve printed speed values required');
  if(r!=null)check('movement',k+'Ratio',integer(r.numerator)&&integer(r.denominator,1),'Invalid printed turn ratio');
  if(div!=null)check('movement',k+'Divisor',finite(div)&&div>0,'Invalid printed turn divisor');
  if(!base&&r==null&&div==null)review('movement',k,'Confirm high-speed extrapolation rule against printed table');
 }
 for(const k of ['pivotCost','rollCost'])check('movement',k,outpost&&k==='pivotCost'&&h[k]===5||h[k]===null||Array.isArray(h[k])&&h[k].length===2&&h[k].every(n=>integer(n)),'Printed costs or explicit null required');
 check('power','extraPower',Number.isSafeInteger(h.extraPower),'Printed signed extra power required');
 check('hull','initiativeBonus',Number.isSafeInteger(h.initiativeBonus),'Printed initiative modifier required');
 for(const k of shadow?['thruster','reactor','pilot','sensor','structure','self-repair','energy-diffuser',...(outpost?[]:['phasing-drive'])]:base?['reactor','command','sensor','structure']:isOrbitalSatellite(h)?['thruster','reactor','sensor','structure']:isLightCombatVessel(h)?['drive','control','reactor','structure']:['engine',capacitor?'capacitor':'reactor','command','sensor'])check('hull','scs.systems.'+k,ofKind(k).length>0,'Required physical system missing');
 for(const s of systems){
  const p='scs.systems.'+s.id;
  if(s.kind==='capacitor'&&capacitor)check('power',p+'.rechargeRate',integer(s.rechargeRate,1),'Printed recharge rate required');
  else if(s.kind==='capacitor'&&!capacitor)unsupported('equipment',p+'.kind','Capacitor requires an explicit capacitor power model');
  else if(!importSystemSupported(h,s.kind)||(['control','drive'].includes(s.kind)&&!isLightCombatVessel(h)))unsupported('equipment',p+'.kind','System kind not mapped to reviewed importer capabilities: '+s.kind);
  check('geometry',p+'.section',sections.has(s.section),'System section missing from SCS');
  if(['engine','thruster','drive'].includes(s.kind)&&!(isOrbitalSatellite(h)&&s.kind==='thruster'))check('movement',p+'.iconValue',integer(s.iconValue),'Printed thrust rating required');
  if(['sensor','control'].includes(s.kind))check('ew',p+'.sensorStrength',integer(s.sensorStrength??s.iconValue,1),'Printed sensor rating required');
  if(s.powerRequired!=null)check('power',p+'.powerRequired',integer(s.powerRequired),'Invalid printed power');
  if(s.kind==='shield'){check('defence',p+'.shieldFactor',integer(s.shieldFactor,1),'Positive shield strength required');check('defence',p+'.arc',verifiedArc(s.arc),'Verified shield arc required');}
  if(s.kind==='self-repair'){check('repair',p+'.repairRate',integer(s.repairRate??s.iconValue,1),'Printed repair rating required');check('repair',p+'.scenarioRepairLimitPerIntactBox',integer(s.scenarioRepairLimitPerIntactBox,1),'Verified lifetime budget required');}
  if(s.kind==='aegis-sensor-pod')check('ew',p,integer(s.iconValue,1)&&s.armour===0&&integer(s.powerRequired,1)&&['port','starboard','forward','aft'].includes(s.section),'Printed exposed pod rating, power and armour required');
  if(s.kind==='grappling-claw')check('boarding',p,verifiedClaw(s),'Verified claw arc and zero power required');
  if(s.kind==='cargo')check('cargo',p+'.transferRate',integer(s.transferRate,1),'Printed cargo transfer rate required');
  if(s.kind==='passengers')check('passengers',p+'.transferRate',integer(s.transferRate,1),'Printed passenger transfer rate required');
  if(s.kind==='tractor'||s.kind==='jammer')review('equipment',p,'Confirm source power notation and specialist behaviour against rules');
 }
 check('jump','jumpDelay',outpost?h.jumpDelay===null&&!ofKind('phasing-drive').length&&!ofKind('jump-engine').length:shadow?integer(h.jumpDelay,1)&&ofKind('phasing-drive').length===1&&!ofKind('jump-engine').length:h.jumpDelay===null?!ofKind('jump-engine').length:integer(h.jumpDelay,1)&&ofKind('jump-engine').length>0,'Jump delay and physical jump system disagree');
 if(hasMultipleSensors(h))check('ew','sensorStrength',h.scs.systems.filter(s=>s.kind==='sensor').reduce((n,s)=>n+(s.sensorStrength??s.iconValue),0)===h.sensorStrength&&list(raw.sourceMechanics).some(r=>r.id==='multiple-sensor-arrays'),'Combined printed sensor strength must match separate arrays and declare the supported multiple-sensor mechanic');
 if(h.elint!==undefined)check('ew','elint',typeof h.elint==='boolean','ELINT flag must be explicit boolean');
 for(const w of list(h.weapons)){
  if(w?.id==='planet-cracker-beam'&&reviewedPlanetKillerProfile(h)){check('weapons','weapons.'+w.id,true,'');continue;}
  if(!Object.hasOwn(WEAPON_CATALOG,w?.id??'')||!WEAPON_CATALOG[w.id].firingOptions)unsupported('weapons','weapons.'+w?.id,'Weapon absent from executable shared catalogue');
  else {
   safe('weapons','weapons.'+w.id,()=>weaponTypeForRecord(w));
   try{weaponTechnologyOrigin(w,h);if((isFirstOneTechnology(h)||h.hybridTechnology===true)&&!w.technologyOrigin&&!reviewedVorlonCapacitorProfile(h))unsupported('weapons','weapons.'+w.id+'.technologyOrigin','First One and hybrid imports must explicitly classify each installed weapon as first-one, younger-race or hybrid');}
   catch(e){unsupported('weapons','weapons.'+w.id+'.technologyOrigin',e.message);}
   if(w.vorlonDynamicOnly){const p=modernProfiles(h);check('weapons','weapons.'+w.id+'.vorlonProfile',reviewedVorlonCapacitorProfile(h)&&!!(w.id===lightningWeaponId(p)?p?.lightning?.length:w.id===dischargeWeaponId(p)?p?.discharge:false),'Vorlon dynamic weapon requires a supported, source-reviewed capacitor configuration and matching card family');}
  }
 }
 for(const m of list(h.weaponMounts)){
  const system=byId.get(m.id),a=m.arc;
  const customArc=isCustomGeometryDraftSystem(h,system)&&h.geometryProvenance?.reviewStatus==='reviewed'&&
   a?.verified===false&&typeof a.source==='string'&&a.source.length>0&&
   [a.start,a.end,a.coverageDegrees].every(Number.isFinite)&&a.coverageDegrees>0&&a.coverageDegrees<=360&&validCompositeArc(a);
  check('weapons','weaponMounts.'+m.id+'.arc',planetKillerSpecialMount(h,m)||verifiedArc(a)||customArc,'Invalid numeric mount arc');
 }
 for(const [section,chart] of Object.entries(h.hitLocationOverrides??{}))for(const [token,ids] of Object.entries(chart))check('damage','hitLocationOverrides.'+section+'.'+token,Array.isArray(ids)&&ids.length>0&&ids.every(id=>byId.has(id)),'Override must resolve to existing physical systems');
 if(h.selfRepair){const s=byId.get(h.selfRepair.systemId);check('repair','selfRepair',s?.kind==='self-repair'&&h.selfRepair.repairRate===(s.repairRate??s.iconValue)&&h.selfRepair.scenarioRepairLimitPerIntactBox===s.scenarioRepairLimitPerIntactBox,'Repair profile differs from physical repair system');}
 if(h.adaptiveArmour){const a=h.adaptiveArmour;check('defence','adaptiveArmour',integer(a.pool,1)&&integer(a.maximumPerWeaponType,1)&&a.maximumPerWeaponType<=a.pool&&Object.values(a.initiallyAllocated??{}).every(n=>n===0),'Adaptive pool/limit or starting allocation invalid');}
 safe('power','advancedSystemConfig',()=>{fixedSystemPower(h);initialiseAdvancedState(h);});
 for(const i of validateHangarBays(h))add('hangar','missing-or-invalid',i.path,i.message);
 // A source-only mixed-bay description is not an executable upgrade or external track UI.
 if(list(h.hangar?.bays).some(b=>b.shuttleOnly===true))unsupported('hangar','hangar.bays.shuttleOnly','Standard armed-shuttle purchase/profile, hidden identification, and recovery lifecycle require integration before activation');
 if(list(h.hangar?.bays).some(b=>(b.externalShuttleTracks??0)>0))unsupported('hangar','hangar.bays.externalShuttleTracks','Separate craft damage records and UI required; do not invent SCS rectangles');
 if(list(h.specialNotes).length)review('source','ship.specialNotes','Review printed special rules for any unimplemented mechanics');
 if(h.faction==='Earth Alliance'){const interceptors=list(h.weapons).filter(w=>['interceptor-prototype','interceptor-mk-i','interceptor-mk-ii','heavy-interceptor-battery'].includes(w.id));if(interceptors.length)check('defence','ship.defence',compatibleInterceptorGeneration(interceptors)&&Object.values(h.defence??{}).every(x=>Number.isInteger(x)&&x>Math.abs(interceptors[0].intercept??0)),'Use one interceptor generation (Mk-II and heavy battery may coexist) and valid unprotected base defence ratings. Source review must compare the printed unprotected ratings.');}
 if(h.historicalReliability!=null)unsupported('reliability','ship.historicalReliability','Choose separately derived unconditional historical service records; no runtime scenario-year rule');
 if(ofKind('command').length>1)check('command','scs.systems.command',ofKind('command').every(s=>integer(s.boxes,1))&&new Set(ofKind('command').map(s=>s.id)).size===ofKind('command').length,'Each independent C&C requires its own valid system and damage track');
 if(h.fleetInitiativeBonus!=null)check('initiative','fleetInitiativeBonus',Number.isSafeInteger(h.fleetInitiativeBonus)&&h.fleetInitiativeBonus>0&&ofKind('command').length>0,'Fleet command bonus requires a positive integer and physical C&C');
 if(h.fleetInitiativeScope!=null)check('initiative','fleetInitiativeScope',['scenario-faction-units','scenario-faction-ships'].includes(h.fleetInitiativeScope)&&Number.isSafeInteger(h.fleetInitiativeBonus)&&h.fleetInitiativeBonus>0,'Scenario faction initiative scope requires a positive fleet command bonus');
 if(h.initialSustainedMountIds!=null)check('power','initialSustainedMountIds',Array.isArray(h.initialSustainedMountIds)&&h.initialSustainedMountIds.length>0&&new Set(h.initialSustainedMountIds).size===h.initialSustainedMountIds.length&&h.initialSustainedMountIds.every(id=>h.weaponMounts?.some(m=>m.id===id&&h.weapons?.some(w=>w.id===m.weaponId&&w.modes?.includes('Sustained')))),'Initial sustained charge must identify unique installed sustained weapons');
 const variantBlocker=unresolvedVariantDeployment(h);if(variantBlocker)unsupported('deployment','deployment',variantBlocker);
 if(h.deployment==='Specialty'){
  if(h.id==='centauri-emperors-transport-v2-2e-sf'&&h.uniqueVessel===true&&h.variantOf==='centauri-primus-v3-2e-sf')check('deployment','deployment',true,'');
  else unsupported('deployment','deployment','Specialty ships require individual special availability review in addition to rare limits');
 }
 const hangar=h.hangar??{};
 if(h.yachtComplement||hangar.yachts){
  const y=h.yachtComplement,tracks=h.smallCraftDamageTracks?.yachts;
  check('yacht','yachtComplement',!!y&&integer(y.capacity,1)&&y.capacity===hangar.yachts&&Array.isArray(tracks)&&tracks.length===y.capacity&&tracks.every(t=>Array.isArray(t)&&t.length===y.damageBoxesEach),'Yacht complement must match printed tracks and hangar');
  safe('yacht','yachtComplement',()=>yachtCapacity(h));
 }
 check('hangar','shuttles',integer(h.shuttles)&&h.shuttles===hangar.shuttles,'Aggregate and physical shuttle complement disagree');
 if(ofKind('hangar').length>1&&!hangar.bays?.length)review('hangar','hangar.bays','Multiple hangars need independent source-backed bay descriptors');
 if(hangar.shuttles>0){for(const k of ['shuttleThrust','shuttleDamageBoxes'])check('shuttle','hangar.'+k,integer(hangar[k],1),'Printed craft rating required');check('shuttle','hangar.shuttleArmour',integer(hangar.shuttleArmour),'Printed armour required');check('shuttle','hangar.shuttleDefence',Array.isArray(hangar.shuttleDefence)&&hangar.shuttleDefence.length===2&&hangar.shuttleDefence.every(n=>integer(n,1)),'Printed craft defence required');}
 if(hangar.fighters>0&&!freedomStation(h)&&!capital&&!outpost&&!FIGHTER_CATALOG.some(f=>f.selectable!==false&&fighterAllowedInHangar(h,f)))unsupported('fighters','hangar.fighters','No currently selectable compatible fighter type');
 if(h.fixedFighterComplement){const f=h.fixedFighterComplement;check('fighters','fixedFighterComplement',integer(f.count,1)&&f.count<=hangar.fighters&&FIGHTER_CATALOG.some(x=>x.id===f.id&&x.selectable!==false&&fighterAllowedInHangar(h,x)),'Invalid fixed fighter complement');}
 if(h.combatFlyers||h.assaultShuttleComplement)safe('small-craft','combatFlyers',()=>{const n=combatFlyerCapacity(h),profile=carrierArmedShuttleProfile(h),c=h.assaultShuttleComplement??h.combatFlyers;if(n!==c.capacity||c.damageBoxesEach!==profile.boxes)throw Error('Craft capacity or boxes differ from reviewed profile');});
 if(hangar.breachingPods>0&&!podProfile(h))unsupported('boarding','hangar.breachingPods','Faction has no reviewed pod profile');
 if(h.marineComplement!=null)check('boarding','marineComplement',integer(h.marineComplement),'Marine complement must be a nonnegative integer');
 safe('boarding','boardingPurchase',()=>boardingPurchase(h,{}));
 safe('crew','crewQuality',()=>crewQuality(h));safe('officers','officers',()=>officerRoster(h));
 for(const k of ['variantOf','historicalRefitOf','limitedDeploymentFamily'])if(h[k]&&h[k]!==h.id)check('deployment',k,existing.some(x=>x.id===h[k])||(k==='variantOf'&&!!reviewedVariantFamily(h)),'Referenced hull/family not registered');
 if(h.variantOf)check('deployment','variantOf',h.variantOf!==h.id,'Variant cannot reference itself');
 if(h.limitedDeploymentPercent!=null)check('deployment','limitedDeploymentPercent',integer(h.limitedDeploymentPercent,1)&&h.limitedDeploymentPercent<=100,'Deployment percentage must be 1–100');
 if(h.limitedDeploymentException!=null&&h.limitedDeploymentException!=='Interstellar Alliance service')unsupported('deployment','limitedDeploymentException','Exception has no reviewed rule mapping');
 if(h.reuseModel===true)check('assets','reuseModel',canReuseShipModel(h,existing.filter(x=>x.id!==h.id)),'Model reuse requires matching faction, versioned hull family or declared registered parent/refit, path and format');
 if(h.modelUrl)check('assets','modelConfig',finite(h.modelConfig?.mapSize)&&h.modelConfig.mapSize>0&&finite(h.modelConfig?.previewSize)&&h.modelConfig.previewSize>0&&['mapRotation','previewRotation'].every(k=>Array.isArray(h.modelConfig[k])&&h.modelConfig[k].length===3&&h.modelConfig[k].every(Number.isFinite)),'Reviewed map and preview scale/rotation required');
 // Generic tactical counters are supported; a model is never required.
 if(!h.modelUrl)check('assets','modelUrl',true,'');
 else review('assets','modelUrl','Optional model: check technical asset and placement separately');
 // Only newly implemented mechanics require their own targeted tests.
 return {id:h.id??null,schemaVersion:schema.version,findings,counts:Object.fromEntries(['supported','missing-or-invalid','unsupported','unverified','asset-pending'].map(k=>[k,findings.filter(x=>x.status===k).length])),activation:{status:'disabled',blockers:findings.filter(x=>['missing-or-invalid','unsupported'].includes(x.status))}};
}

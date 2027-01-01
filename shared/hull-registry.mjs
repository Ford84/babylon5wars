import {withPreservedSheet} from './scs-sheet-presentations.mjs';
import {expandCompactHull} from './compact-scs.mjs';
import {resolveChurioConfiguredHull,parseChurioConfiguredId} from './churio-bonuses.mjs';
import {fixedInstallationProfile} from './fixed-installation-registry.mjs';
import {federationConstellationPhaserCards,federationConstellationPhotonCard} from './federation-constellation-weapon-profiles.mjs';
import {federationSourceCells} from './federation-constellation-source-cells.mjs';
import {federationConstellationPropulsionHull} from './federation-constellation-propulsion.mjs';
import {OUTPOST_ID,outpostScenarioValuation} from './shadow-outpost.mjs';
import {reviewedShadowOutpostProfile} from './shadow-outpost-source.mjs';
import {isShadowEnhancementId,resolveShadowEnhancement} from './shadow-enhancement-runtime.mjs';
import {gateImportedActivation} from './ship-activation.mjs';
import {CHURIO_SHIPS} from './churio-ships.mjs';
import {crewFor} from './crew-rules.mjs';
import {DEMOS} from './demos.mjs';
import {SECUNDUS} from './secundus.mjs';
import {CIVILIAN_LINER} from './civilian-liner.mjs';
import {WHITE_STAR} from './white-star.mjs';
import {WHITE_STAR_VARIANTS} from './white-star-variants.mjs';
import {IMPORTED_SHIPS} from './imported-ships.mjs';
import {applyHistoricalReactorRefits} from './historical-reactor-refits.mjs';
import {PRIMUS} from './primus.mjs';
import {MOGRATTI} from './mogratti.mjs';
import {MOGRATH} from './mograth.mjs';
import {VORCHAR} from './vorchar-data.mjs';
import {VORCHAN_LIBRARY_RECORD as base} from './vorchan-trial-library.mjs';
import {VORCHAN_SCS_IDENTIFICATION} from './vorchan-scs-identification.mjs';
const vorchan={...base,scs:VORCHAN_SCS_IDENTIFICATION};
// Presentation associations are separate from the source-reviewed SCS and activation records.
const omegaModelIds=new Set(['earth-omega-v3-2e-sf','earth-omega-pulse-v2-2e-sf','earth-omega-command-destroyer-v2-2e-sf']);
// Presentation-only links to the textured models supplied for these exact hulls.
const TFS_TEXTURED_HULLS=Object.freeze({
 'tfs-blockade-runner-v1-2e-rpp':'/models/ships/tfs-blockade-runner-textured.glb.gz',
 'tfs-system-monitor-v2-2e-sf2':'/models/ships/tfs-system-monitor-textured.glb.gz'
});
function attachReviewedModel(h){
 if(h.id==='raider-strike-carrier-v3-2e-sf')return {...h,modelUrl:'/models/ships/raider-strike-carrier.glb.gz',modelFormat:'glb-gzip',modelDeferred:false,
  modelConfig:{...h.modelConfig,mapRotation:[-Math.PI/2,0,Math.PI],previewRotation:[-Math.PI/2,0,Math.PI]}};
 const tfsUrl=TFS_TEXTURED_HULLS[h.id];
 if(tfsUrl)return {...h,modelUrl:tfsUrl,modelFormat:'glb-gzip',modelDeferred:false,
  modelConfig:{...h.modelConfig,mapRotation:[-Math.PI/2,0,Math.PI],previewRotation:[-Math.PI/2,0,Math.PI]}};

 if(['civilian-freedom-station','civilian-freedom-station-2258'].includes(h.id))return {...h,faction:'Tirrith Free State',modelUrl:'/models/freedom-station.glb',modelFormat:'glb',modelDeferred:false,modelConfig:{mapSize:42,previewSize:84,mapRotation:[0,0,0],previewRotation:[0,0,0]}};
 if(['federation-constellation-v4-2e-st','confederation-constellation-v1-2e-st'].includes(h.id))return {...h,modelUrl:'/models/ships/federation-constellation.glb.gz',modelFormat:'glb-gzip',modelDeferred:false,modelConfig:{...h.modelConfig,mapRotation:[0,0,0],previewRotation:[0,0,0]}};
 // Station dimensions are provisional presentation only, never inferred from ramming.
 if(h.id===OUTPOST_ID)return {...h,modelUrl:'/models/ships/shadow-regeneration-outpost.glb.gz',modelFormat:'glb-gzip',modelDeferred:false,modelConfig:{mapSize:42,previewSize:84,mapRotation:[0,0,0],previewRotation:[0,0,0]}};
 return omegaModelIds.has(h.id)?{...h,modelUrl:'/models/ships/earth-omega.glb.gz',modelFormat:'glb-gzip',modelDeferred:false,modelConfig:{mapRotation:[0,0,0],previewRotation:[0,0,0],...h.modelConfig}}:h;
}
// Permanent catalogue identity; combat activation remains gated until weapon review.
const federationArc=(start,end)=>({verified:true,start,end,coverageDegrees:(end-start+360)%360,orientation:'ship-relative'});
const federationWeaponArcs=[[210,0],[210,0],[0,150],[0,150],[270,90],[270,90],[90,270],[90,270],[90,270],[90,270]];
const federationEmShieldArcs=[[210,30],[330,150],[150,330],[30,210]].map(([start,end],i)=>({mountNumber:i+11,arc:federationArc(start,end)}));
const federationBase=federationConstellationPropulsionHull();
const federationSystems=federationBase.scs.systems.map(s=>({...s,damageBoxes:federationSourceCells[s.id],rows:[s.boxes],...(s.kind==='weapon'?{weaponCardId:s.id.startsWith('photon')?'federation-photon-torpedo':s.mountNumber<=4?'federation-medium-phaser-bank':'federation-light-phaser-bank'}:{})}));
const federationConstellation=attachReviewedModel({...federationBase,scs:{...federationBase.scs,systems:federationSystems},damageDiagram:{totalBoxes:federationSystems.reduce((n,s)=>n+s.damageBoxes.length,0)},hangar:{fighters:0,shuttles:6},id:'federation-constellation-v4-2e-st',scsImage:'/images/federation-constellation-v4-schematic.svg',dataRevision:1,source:{title:'Federation Constellation Patrol Cruiser Version 4: 2E/ST',publication:'Star Trek conversion',revision:'4: 2E/ST',page:1,author:'Tyrel Lohr'},servicePeriod:{start:2285,end:null},shuttles:6,fighterComplement:0,weapons:[...federationConstellationPhaserCards(),federationConstellationPhotonCard()],weaponMounts:Array.from({length:10},(_,i)=>{const n=i+1,photon=n>=5&&n<=8;return {id:(photon?'photon_':'phaser_')+n,weaponId:photon?'federation-photon-torpedo':n<=4?'federation-medium-phaser-bank':'federation-light-phaser-bank',mountNumber:n,section:n<=6?'forward':'aft',armour:photon?2:3,damageBoxes:photon?8:n<=4?6:4,individualGuns:1,firingArcVerified:true,arc:federationArc(...federationWeaponArcs[i])};}),emShieldArcs:federationEmShieldArcs,selectable:true,automaticCombatReady:true,completeForAutomaticCombat:true,verification:{readyForCombat:true,activationBlocked:[]}});
// R1 authority review 37b1282804dfa308499fd7744e7cedd3c7e15301.
// Only the named configurations were checked. Preserve import evidence and activation decisions.
const reviewedSources=new Map();
function recordSources(ids,classification,authority){
 for(const id of ids)reviewedSources.set(id,{classification,authority});
}
recordSources([
 'centauri-astur-v2-2e-wcr-1985',
 'centauri-astur-v2-2e-wcr-2005',
 'centauri-balciron-v3-2e-wcr-1985',
 'centauri-balciron-v3-2e-wcr-2005',
 'centauri-falenna-v2-2e-wcr-1975',
 'centauri-kendari-v3-2e-wcr-1966',
 'centauri-navask-v2-2e-wcr-2002',
 'centauri-strela-v3-2e-wcr-2003',
 'centauri-strela-v3-2e-wcr-2008',
],'official-aog','Agents of Gaming BW-172, Wars of the Centauri Republic');
recordSources([
 'centauri-capit-v2-2e-s8',
 'centauri-garut-v3-2e-s8-2006',
],'official-aog','Agents of Gaming BW-117, Showdowns-8');
recordSources([
 'centauri-asturias-v1-2e-v6-2005',
 'centauri-asturias-v1-2e-v6-2012',
 'centauri-equata-v1-2e-v6-2008',
 'centauri-ventrus-v1-2e-v6-2007',
],'community-supplement','Historical Repair Team, 2005. AoG publication unconfirmed.');
recordSources([
 'narn-privateer-lkarus-early-v1-2e-rp2',
 'narn-privateer-tlaca-early-v1-2e-rp2',
 'narn-tlacran-early-v1-2e-rp2',
 'narn-tlos-early-v1-2e-rp2',
],'expanded-candidate-unverified','Early configuration on the RP2 sheet. AoG release unconfirmed.');
recordSources(['civilian-freedom-station-2258'],'fan-made',
 '2258 campaign refit of the 2243 sheet. Revised layout from PR #442. No published refit price.');
recordSources(['confederation-constellation-v1-2e-st'],'custom',
 'Confederation design table 19 governs the statistics. The Federation sheet is the parent only.');
function attachReviewedSource(h){
 const review=reviewedSources.get(h.id);
 if(!review)return h;
 return {...h,source:{...h.source,...review}};
}
export const HULL_PROFILES=Object.freeze([vorchan,VORCHAR,MOGRATH,MOGRATTI,PRIMUS,SECUNDUS,...applyHistoricalReactorRefits(IMPORTED_SHIPS.map(gateImportedActivation)).map(attachReviewedSource).map(attachReviewedModel),federationConstellation,CIVILIAN_LINER,DEMOS,WHITE_STAR,...WHITE_STAR_VARIANTS,...CHURIO_SHIPS].map(expandCompactHull).map(withPreservedSheet));
export function createHullRegistry(records,{fallbackId}={}){
 const byId=new Map();
 for(const record of records){
  if(typeof record?.id!=='string'||!record.id||byId.has(record.id))throw new Error('Invalid or duplicate hull ID: '+record?.id);
  byId.set(record.id,expandCompactHull(record));
 }
 if(fallbackId!==undefined&&!byId.has(fallbackId))throw new Error('Unknown fallback hull');
 const profile=id=>byId.get(id)||null;
 const resolved=id=>profile(id)||byId.get(fallbackId);
 const systems=id=>resolved(id)?.scs?.systems||[];
 return Object.freeze({profile,systems,thrusters:id=>Object.fromEntries(systems(id).filter(s=>s.kind==='thruster'&&Number.isFinite(s.iconValue)).map(s=>[s.id,s.iconValue+crewFor(resolved(id)).thrusterRating])),weapon:(id,mountId)=>{const h=resolved(id),m=h?.weaponMounts.find(x=>x.id===mountId);return h?.weapons.find(w=>w.id===m?.weaponId);}});
}
const registry=createHullRegistry(HULL_PROFILES,{fallbackId:vorchan.id});
// Worker supplies an async request-local resolver; browser supplies only the current authorised battle.
let scoped=()=>null,client=new Map();
export function setHullScopeResolver(resolve){scoped=resolve;}
export function setClientBattleHulls(records=[]){client=new Map(records.map(h=>[h.id,h]));}
export function experimentalHull(id){return typeof id==='string'&&id.startsWith('custom-test:')?(scoped()?.get(id)??client.get(id)??null):null;}
// Bounded cache: deterministic configurations can be reconstructed after a
// Worker restart or browser reload from their validated purchase identity.
const enhanced=new Map();
export function enhancedShadowHull(id){
 if(!isShadowEnhancementId(id))return null;
 if(enhanced.has(id))return enhanced.get(id);
 const h=resolveShadowEnhancement(id,registry.profile);if(!h)return null;
 if(enhanced.size>=128)enhanced.delete(enhanced.keys().next().value);
 enhanced.set(id,h);return h;
}
// Scenario values are chosen by the host, never taken from a client hull
// payload. The registered source stays unpriced; the valued identity survives
// reloads and resolves only against the exact accepted parent.
const outpostScenarios=new Map();
export function scenarioOutpostHull(id){
 const points=outpostScenarioValuation(id);if(points===null)return null;
 if(outpostScenarios.has(id))return outpostScenarios.get(id);
 const base=registry.profile(OUTPOST_ID);
 if(!base?.selectable||!base.automaticCombatReady||!reviewedShadowOutpostProfile(base)||base.activationEvidence?.approvalMode!=='source-reviewed')return null;
 const h=Object.freeze({...base,id,combatPoints:points});
 if(outpostScenarios.size>=128)outpostScenarios.delete(outpostScenarios.keys().next().value);
 outpostScenarios.set(id,h);return h;
}
export const hullProfile=id=>registry.profile(id)??resolveChurioConfiguredHull(id,registry.profile)??fixedInstallationProfile(id)??scenarioOutpostHull(id)??enhancedShadowHull(id)??experimentalHull(id);
const customId=id=>typeof id==='string'&&(id.startsWith('custom-test:')||!!parseChurioConfiguredId(id)||isShadowEnhancementId(id)||outpostScenarioValuation(id)!==null);
export const hullSystems=id=>fixedInstallationProfile(id)?.scs.systems??(customId(id)?hullProfile(id)?.scs.systems??[]:registry.systems(id));
export const hullThrusters=id=>customId(id)?Object.fromEntries(hullSystems(id).filter(s=>s.kind==='thruster'&&Number.isFinite(s.iconValue)).map(s=>[s.id,s.iconValue+crewFor(hullProfile(id)).thrusterRating])):registry.thrusters(id);
export const hullWeapon=(id,mountId)=>customId(id)?hullProfile(id)?.weapons.find(w=>w.id===hullProfile(id)?.weaponMounts.find(m=>m.id===mountId)?.weaponId):registry.weapon(id,mountId);

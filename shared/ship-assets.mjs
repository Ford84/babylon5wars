import {PESTILENCE_PREVIEW} from './pestilence-preview.mjs';
import modelImports from './model-imports.json' with {type:'json'};
import {petalsOpen} from './vorlon-ship-petals.mjs';
import {TEST_POD} from './breaching-pod-rules.mjs';
import {WHITE_STAR_SCS} from './white-star-scs-view.mjs';
import {hullProfile,HULL_PROFILES} from './hull-registry.mjs';
import {VORCHAN_MODELS} from './vorchan-models.mjs';
import {facingYawRadians} from './ship-facing.mjs';
import {shipDisplayName} from './ship-races.mjs';
import {isLightCombatVessel} from './reactor-survival.mjs';
import {visualSizeDecision,STANDARD_VISUAL_SIZES} from './visual-size-catalogue.mjs';
import {FIGHTER_CATALOG} from './fighter-catalog.mjs';
export function withVisualSize(model,record=model,kind){
 const {size,source,needsReview}=visualSizeDecision(record,{lookup:hullProfile,kind});
 const named=model.label?{...model,label:shipDisplayName(model.label)}:model;
 return size&&!size.provisional?{...named,mapSize:size.mapSize,previewSize:size.previewSize,visualSizeCategory:size.id,visualSizePercent:size.percent,visualSizeSource:source,visualSizeNeedsReview:needsReview}:{...named,visualSizeSource:source,visualSizeNeedsReview:needsReview};
}
export const FIGHTER_VISUAL_SIZE=STANDARD_VISUAL_SIZES.fighter;
export const SHUTTLE_VISUAL_SIZE=STANDARD_VISUAL_SIZES.shuttle;
// Asset-local yaw corrections for the actual supplied model axes.
export const WHITE_STAR_MODEL_URL='/models/ships/minbari-white-star-textured.glb.gz';
// Asset-local correction; never alter a unit's stored facing or rules geometry.
const REVERSED_HULL_ASSETS=new Set([
 '/models/vorchan/centauri-vorchan-textured.glb.gz',
 '/models/ships/centauri-primus-painted.glb.gz',
 '/models/ships/centauri-covran-painted.glb.gz',
 '/models/ships/centauri-orto-painted.glb.gz'
]);
const REVERSED_POD_ASSETS=new Set([
 '/models/shuttle/centauri-scion-breaching-pod.glb.gz',
 '/models/ships/earth-alliance-breaching-pod.glb.gz',
 '/models/ships/narn-breaching-pod.glb.gz'
]);
// Apply the extra half-turn after the existing asset-local pitch/yaw alignment.
// Match asset URLs so shared hulls, armed pod aliases and open-petal poses agree.
export function modelYawCorrection(model){const url=model?.url;if(url===WHITE_STAR_MODEL_URL)return -Math.PI/2;return REVERSED_HULL_ASSETS.has(url)||REVERSED_POD_ASSETS.has(url)||url==='/models/ships/shadow-scout-destroyer.glb.gz'||typeof url==='string'&&/^\/models\/ships\/vorlon-[^/]+\.glb\.gz$/.test(url)?Math.PI:0;}
export function tacticalModelYaw(facing,loadedModel){return facingYawRadians(facing)+modelYawCorrection(loadedModel);}
export const SMALL_CRAFT_ASSETS=Object.freeze(Object.fromEntries(Object.entries({
 scion:Object.freeze({id:'scion',label:'Scion Breaching Pod',url:'/models/shuttle/centauri-scion-breaching-pod.glb.gz',format:'glb-gzip',mapSize:6,previewSize:20,mapRotation:[0,Math.PI,0],previewRotation:[0,Math.PI,0]}),
 larisi:Object.freeze({id:'larisi',label:'Larisi Shuttle',url:'/models/shuttle/centauri-larisi-rc1.glb.gz',format:'glb-gzip'}),
 // Preserve the supplied pod pitch; the additional yaw correction above sets the final facing.
 earthPod:Object.freeze({id:'earth-breaching-pod',label:'Earth Lamprey Breaching Pod',faction:'Earth Alliance',url:'/models/ships/earth-alliance-breaching-pod.glb.gz',format:'glb-gzip',mapSize:6,previewSize:20,mapRotation:[Math.PI/2,0,0],previewRotation:[Math.PI/2,0,0]}),
 narnPod:Object.freeze({id:'narn-breaching-pod',label:"Narn T'Rakh Breaching Pod",faction:'Narn Regime',url:'/models/ships/narn-breaching-pod.glb.gz',format:'glb-gzip',mapSize:6,previewSize:20,mapRotation:[Math.PI/2,0,0],previewRotation:[Math.PI/2,0,0]}),
 minbariPod:Object.freeze({id:'minbari-breaching-pod',label:'Minbari Ronati Breaching Pod',faction:'Minbari',url:'/models/shuttle/minbari-breaching-pod.glb.gz',format:'glb-gzip',mapSize:6,previewSize:20,mapRotation:[0,0,0],previewRotation:[0,0,0]}),
 minbariFlyer:Object.freeze({id:'minbari-flyer',label:'Minbari Flyer',faction:'Minbari',url:'/models/shuttle/minbari-flyer-textured.glb.gz',format:'glb-gzip',previewSize:28,mapSize:8}),
 sentri:Object.freeze({id:'sentri',label:'Sentri Medium Fighter',url:'/models/fighters/centauri-sentri-smooth.glb.gz',format:'glb-gzip'}),
 sitara:Object.freeze({id:'sitara',label:'Sitara Strike Fighter',url:'/models/fighters/centauri-sentri-painted.glb.gz',format:'glb-gzip'}),
 razik:Object.freeze({id:'razik',label:'Razik Light Fighter',url:'/models/fighters/centauri-razik-painted.glb.gz',format:'glb-gzip'}),
 rutarian:Object.freeze({id:'rutarian',label:'Rutarian Strike Fighter',url:'/models/fighters/centauri-rutarian-painted.glb.gz',format:'glb-gzip'})
}).map(([id,model])=>[id,Object.freeze(withVisualSize(model,model,['scion','larisi','earthPod','narnPod','minbariPod','minbariFlyer'].includes(id)?'shuttle':'fighter'))])));
// Both ordinary Centauri shuttles and Larisi assault shuttles reuse the existing painted asset.
// Preserve token fallbacks for other shuttle types until their tactical models are connected.
export function tacticalShuttleModel(craft){const type=craft?.craftType??craft?.stats?.id??craft?.public_state?.libraryId;
 if(['raider-mako-breaching-pod','drazi-shallana-armed-breaching-pod','drazi-troshanthi-assault-shuttle'].includes(type))return null;
 if(type==='centauri-breaching-pod'||type===TEST_POD.id)return SMALL_CRAFT_ASSETS.scion;if(type===SMALL_CRAFT_ASSETS.earthPod.id)return SMALL_CRAFT_ASSETS.earthPod;if(type===SMALL_CRAFT_ASSETS.narnPod.id||type==='narn-armed-breaching-pod')return SMALL_CRAFT_ASSETS.narnPod;if(type===SMALL_CRAFT_ASSETS.minbariPod.id)return SMALL_CRAFT_ASSETS.minbariPod;if(type==='minbari-combat-flyer'||type==='minbari-cargo-flyer'||type==='minbari-assault-flyer')return SMALL_CRAFT_ASSETS.minbariFlyer;return ['lifeboat','centauri-armed-yacht','centauri-lakrit-assault-shuttle','narn-tkhar-assault-shuttle','narn-cargo-shuttle','centauri-cargo-shuttle','centauri-cargo-shuttle-11-thrust3','centauri-cargo-shuttle-11-thrust4'].includes(type)?null:SMALL_CRAFT_ASSETS.larisi;}
// User-confirmed model association; preserve the original source records and receipts.
const dreadnoughtModels=new Set(['shadow-dreadnought-v2-2e-sf','shadow-dreadnought-v2-2e-sf-primordial']);
const NARN_HULL_MODELS=Object.freeze({
 'narn-dsharda-v1-2e-rp2':'/models/ships/narn-dsharda.glb.gz',
 'narn-dsharda-pulse-v1-2e-rp2':'/models/ships/narn-dsharda.glb.gz',
 'narn-tlos-v1-2e-rp2':'/models/ships/narn-tlos.glb.gz',
 'narn-tlos-early-v1-2e-rp2':'/models/ships/narn-tlos.glb.gz',
 'narn-tloth-v3-2e-sf':'/models/ships/narn-tloth.glb.gz'
});
// Presentation links preserve the reviewed hull record and its source fingerprint.
const RAIDER_HULL_MODELS=Object.freeze({
 'raider-battlewagon-v3-2e-sf':'/models/ships/raider-battlewagon.glb.gz'
});
// The archive retains its historical model URL; only presentation resolves the shared asset.
const originalPresentationUrl=h=>NARN_HULL_MODELS[h?.id]??RAIDER_HULL_MODELS[h?.id]??(dreadnoughtModels.has(h?.id)?'/models/ships/shadow-double-cruiser.glb.gz':h?.modelUrl);
const consolidatedModel=h=>modelImports.consolidations?.find(m=>m.fromUrl===originalPresentationUrl(h));
const presentationModelUrl=h=>consolidatedModel(h)?.toUrl??originalPresentationUrl(h);
export function hullAssets(id){
 const hull=hullProfile(id);
 if(!hull)return id===WHITE_STAR_SCS.id?{scsImage:WHITE_STAR_SCS.scsImage,modelUrl:null,mapToken:null}:null;
 return {scsImage:hull.scsImage||(hull.name==='Vorchar Warscout'?'/images/vorchar-v2-schematic.svg':'/images/vorchan-v3-schematic.svg'),modelUrl:presentationModelUrl(hull)||null,mapToken:hull.mapToken||null};
}
export const SCS_FONT_ROLES=Object.freeze({title:'Badloc ICG',armour:'Engravers Gothic BT',component:'Engravers Gothic BT',section:'Omni Black',weaponNumber:'Omni Black',body:'City',italic:'City Medium Italic',movement:'OCR-A BT'});
export const DEFAULT_HULL_MODEL=VORCHAN_MODELS[0];
export const TEXTURED_VORCHAN=Object.freeze({url:"/models/vorchan/centauri-vorchan-textured.glb.gz",format:"glb-gzip",mapSize:14,previewSize:28,mapRotation:[0,0,0],previewRotation:[0,0,0]});

export const MODEL_DEFAULTS=Object.freeze({previewSize:28,previewRotation:[-Math.PI/2,0,0],mapSize:14,mapRotation:[-Math.PI/2,0,Math.PI],palette:'vorchan'});
// Compatibility export: the same catalogue now owns every recognised asset size.
export function withShadowCruiserSize(model){return withVisualSize(model);}
export function glbPreviewExtent(model,size){
 const extent=Math.max(size.x,size.y,size.z);
 if(model?.visualSizeCategory||withVisualSize(model)?.visualSizeCategory){
  if(!Number.isFinite(extent)||extent<=0)throw Error('Invalid standardised model bounds');
  return extent;
 }
 return Math.max(extent,1);
}
export const FIGHTER_FORMATION=Object.freeze([[-3,-5],[3,-5],[-5,0],[5,0],[-3,5],[3,5]]);
export const INDIVIDUAL_FIGHTER_FORMATION=Object.freeze([Object.freeze([0,0])]);
const fighterRecord=id=>FIGHTER_CATALOG.find(f=>f.id===id);
const formationFor=f=>f?.fighterCount===1?INDIVIDUAL_FIGHTER_FORMATION:FIGHTER_FORMATION;
export function fighterDisplayPosition(model,slot){return model.formation?.length===1?(slot===1?[0,0,0,0,0]:null):FIGHTER_DISPLAY_POSITIONS[slot-1];}
// Explicit 3D display offsets [x, height, z, pitch, bank]. These slots occupy
// a broad volume and are shared by every fighter model and race.
export const FIGHTER_DISPLAY_POSITIONS=Object.freeze([
 Object.freeze([-7,3,-6,-.12,-.14]),Object.freeze([0,13,-8,.08,.08]),Object.freeze([7,7,-3,.16,.16]),
 Object.freeze([-8,16,4,.12,.12]),Object.freeze([1,2,8,-.06,-.06]),Object.freeze([8,11,6,-.16,-.16])
]);
// Preview formations are display-only; the tactical formation and unit counts are unchanged.
// Fighter previews spread the six craft through visible 3D space without a shared pedestal.
export const FIGHTER_SHOWCASE_OFFSETS=Object.freeze([
 Object.freeze([-1.4,1.0,-1.2,-.10,-.12]),Object.freeze([0,2.8,-1.8,.08,.08]),
 Object.freeze([1.5,1.8,-.5,.14,.14]),Object.freeze([-1.5,3.2,.8,.12,.12]),
 Object.freeze([.1,.4,1.6,-.08,-.08]),Object.freeze([1.5,2.4,1.2,-.14,-.14])
]);
export function showcaseFormation(model){
 const size=model.previewSize||MODEL_DEFAULTS.previewSize;
 const category=model.visualSizeCategory;
 const isFighter=['fighter','superheavyFighter'].includes(category);
 const positions=isLightCombatVessel(hullProfile(model.id)??model)?[[-.9,0,-.9,0,0],[.9,.35,-.9,0,0],[-.9,.35,.9,0,0],[.9,0,.9,0,0]]
  :isFighter?(model.formation?.length===1?[[0,0,0,0,0]]:FIGHTER_SHOWCASE_OFFSETS)
  :category==='shuttle'&&/breaching-pod|^scion$/.test(model.id)?FIGHTER_FORMATION.map(([x,z])=>[x/3,0,z/3,0,0])
  :category==='shuttle'?[[0,0,-1.2,0,0],[-.9,0,.6,0,0],[.9,0,.6,0,0]]:[[0,0,0,0,0]];
 return positions.map(([x,y,z,pitch,bank])=>[x*size,y*size,z*size,pitch,bank]);
}
export const FIGHTER_MODELS=Object.freeze(Object.fromEntries(Object.entries({
 'centauri-sentri-v3-2e-sf':{...SMALL_CRAFT_ASSETS.sentri,mapSize:FIGHTER_VISUAL_SIZE.mapSize,mapRotation:[0,0,0],formation:FIGHTER_FORMATION},
 'centauri-razik-v2-2e-sf':{...SMALL_CRAFT_ASSETS.razik,mapSize:FIGHTER_VISUAL_SIZE.mapSize,mapRotation:[0,0,0],formation:FIGHTER_FORMATION},
 'centauri-razarik-v2-2e-sf':{...SMALL_CRAFT_ASSETS.razik,id:'razarik',label:'Razarik Torpedo Fighter',mapSize:FIGHTER_VISUAL_SIZE.mapSize,mapRotation:[0,0,0],formation:FIGHTER_FORMATION},
 'centauri-sitara-v2-2e-sf':{...SMALL_CRAFT_ASSETS.sitara,mapSize:FIGHTER_VISUAL_SIZE.mapSize,mapRotation:[0,0,0],formation:FIGHTER_FORMATION},
 'centauri-rutarian-v2-2e-sf':{...SMALL_CRAFT_ASSETS.rutarian,mapSize:FIGHTER_VISUAL_SIZE.mapSize,mapRotation:[0,0,0],formation:FIGHTER_FORMATION},
 'minbari-tishat-v2-2e-sf':{id:'tishat',label:'Tishat Medium Fighter',url:'/models/fighters/minbari-tishat-textured.glb.gz',format:'glb-gzip',mapSize:FIGHTER_VISUAL_SIZE.mapSize,mapRotation:[0,0,0],formation:FIGHTER_FORMATION},
 'minbari-tishann-v1-r1':{id:'tishann',label:'Tishann Torpedo Fighter',url:'/models/fighters/minbari-tishat-textured.glb.gz',format:'glb-gzip',mapSize:FIGHTER_VISUAL_SIZE.mapSize,mapRotation:[0,0,0],formation:FIGHTER_FORMATION},
 'earth-starfury-v3-2e-sf':{id:'earth-starfury',label:'Starfury Heavy Fighter (Aurora)',faction:'Earth Alliance',url:'/models/fighters/earth-starfury.glb.gz',format:'glb-gzip',mapRotation:[0,0,0],formation:FIGHTER_FORMATION},
 'earth-starfury-gamma-v1-2e-sf2':{id:'earth-starfury-gamma',label:'Anti-Raider Starfury (Aurora Gamma Model)',faction:'Earth Alliance',url:'/models/fighters/earth-starfury.glb.gz',format:'glb-gzip',mapRotation:[0,0,0],formation:FIGHTER_FORMATION},
 'earth-badger-v2-2e-sf':{id:'earth-badger',label:'Badger Long-Range Fighter',faction:'Earth Alliance',url:'/models/fighters/earth-badger.glb.gz',format:'glb-gzip',mapRotation:[0,0,0],formation:FIGHTER_FORMATION},
 'vorlon-heavy-fighter-v2-2e-sf':{id:'vorlon-heavy-fighter',label:'Vorlon Heavy Fighter',faction:'Vorlon Empire',url:'/models/ships/vorlon-heavy-fighter.glb.gz',format:'glb-gzip',mapRotation:[0,0,0],previewRotation:[0,0,0],formation:FIGHTER_FORMATION},
 // Retain the original local alignment; modelYawCorrection supplies the requested additional half-turn.
 'vorlon-assault-fighter-v2-2e-sf2':{id:'vorlon-assault-fighter',label:'Vorlon Assault Fighter',faction:'Vorlon Empire',url:'/models/ships/vorlon-assault-fighter.glb.gz',format:'glb-gzip',mapRotation:[0,Math.PI,0],previewRotation:[0,Math.PI,0],formation:INDIVIDUAL_FIGHTER_FORMATION},
 'shadow-medium-fighter-v2-2e-sf':{id:'shadow-fighter',label:'Shadow Medium Fighter',faction:'Shadows',url:'/models/fighters/shadow-fighter.glb.gz',format:'glb-gzip',mapRotation:[0,0,0],formation:FIGHTER_FORMATION},
 'narn-gorith-v2-2e-sf':{id:'narn-gorith',label:'Gorith Medium Fighter',faction:'Narn Regime',url:'/models/fighters/narn-gorith-textured.glb.gz',format:'glb-gzip',mapRotation:[-Math.PI/2,0,0],previewRotation:[-Math.PI/2,0,0],formation:FIGHTER_FORMATION},
 'raider-delta-v-v2-2e-rpp':{id:'raider-delta-v',label:'Delta-V Light Fighter',faction:'Raiders',url:'/models/fighters/raider-delta-v-textured.glb.gz',format:'glb-gzip',mapRotation:[-Math.PI/2,0,0],previewRotation:[-Math.PI/2,0,0],formation:FIGHTER_FORMATION},
 'raider-double-v-v1-2e-rpp':{id:'raider-double-v',label:'Double-V Medium Fighter',faction:'Raiders',url:'/models/fighters/raider-double-v-textured.glb.gz',format:'glb-gzip',mapRotation:[-Math.PI/2,0,0],previewRotation:[-Math.PI/2,0,0],formation:FIGHTER_FORMATION},
 'drazi-star-snake-v2-2e-sf':{id:'drazi-star-snake',label:'Star Snake Light Fighter',faction:'Drazi Freehold',url:'/models/fighters/drazi-star-snake-textured.glb.gz',format:'glb-gzip',mapRotation:[-Math.PI/2,0,0],previewRotation:[-Math.PI/2,0,0],formation:FIGHTER_FORMATION},
 'gaim-koist-v2-2e-sf':{id:'gaim-koist',label:'Koist Medium Fighter',faction:'Gaim Intelligence',url:'/models/fighters/gaim-koist-textured.glb.gz',format:'glb-gzip',mapRotation:[-Math.PI/2,0,0],previewRotation:[-Math.PI/2,0,0],formation:FIGHTER_FORMATION},
 'minbari-nial-v3-2e-sf':{id:'nial',label:'Nial Heavy Fighter',url:'/models/fighters/minbari-nial-textured.glb.gz',format:'glb-gzip',mapSize:FIGHTER_VISUAL_SIZE.mapSize,mapRotation:[0,0,0],formation:FIGHTER_FORMATION}
}).map(([id,model])=>{const f=fighterRecord(id);return [id,Object.freeze(withVisualSize({...model,formation:formationFor(f)},{...model,...f},'fighter'))];})));
export function activeFighterSlots(flight){return (flight.fighters||[]).filter(f=>!f.destroyed&&!f.droppedOut&&Number.isInteger(f.slot)&&f.slot>=1&&f.slot<=6).map(f=>f.slot);}
export function fighterModel(id){const f=fighterRecord(id);return FIGHTER_MODELS[id]||withVisualSize({format:'token',formation:formationFor(f)},f??{id},'fighter');}
// Public committed petal state chooses the appropriate dedicated model pair.
export function tacticalFighterModel(flight){
 const model=fighterModel(flight?.flightType);
 return flight?.vorlonPetalsOpen===true?(showcaseOpenPetalModel(model)??model):model;
}
export function tacticalFighterModelKey(flight,model=tacticalFighterModel(flight)){
 return model.petalPose==='open'?flight.flightType+':petals-open':flight?.flightType;
}
export function hullModel(id){
 const h=hullProfile(id);if(!h)return null;
 // The Battlewagon's authored GLB uses +Y up and -Z forward in glTF space.
 if(RAIDER_HULL_MODELS[id])return withVisualSize({id:h.id,label:shipDisplayName(h.name),faction:h.faction,url:presentationModelUrl(h),format:'glb-gzip',mapRotation:[0,0,0],previewRotation:[0,0,0]},h);
 // These authored GLBs have a +Z bow; both views use the canonical -Z nose.
 if(NARN_HULL_MODELS[id])return withVisualSize({id:h.id,label:shipDisplayName(h.name),faction:h.faction,url:presentationModelUrl(h),format:'glb-gzip',...h.modelConfig,mapRotation:[0,Math.PI,0],previewRotation:[0,Math.PI,0]},h);
 if(h.modelUrl)return withVisualSize({id:h.id,label:shipDisplayName(h.name),faction:h.faction,url:presentationModelUrl(h),format:h.modelFormat||'glb-gzip',...h.modelConfig,...(id==='raider-strike-carrier-v3-2e-sf'?{deckFighter:FIGHTER_MODELS['raider-delta-v-v2-2e-rpp']}:{}),...(consolidatedModel(h)?.assembly?{assembly:consolidatedModel(h).assembly}:{})},h);
 // Model-less imported hulls use a genuine generic tactical token, even when playable.
 if(h.modelDeferred===true||h.importContractVersion===2&&!h.mapToken)return withVisualSize({id:h.id,label:shipDisplayName(h.name)+' (Tactical Token)',faction:h.faction,format:'token',token:h.mapToken||h.id,...h.modelConfig},h);
 if(h.mapToken)return withVisualSize({id:h.id,label:shipDisplayName(h.name)+' (Tactical Token)',faction:h.faction,format:'token',token:h.mapToken,...h.modelConfig},h);
 return withVisualSize({...DEFAULT_HULL_MODEL,...MODEL_DEFAULTS,...h.modelConfig,...TEXTURED_VORCHAN,id:h.id,label:shipDisplayName(h.name),faction:h.faction},h);
}
// Visible committed pose is not a new hull or SCS.
const OPEN_PETAL_HULL_ASSETS=Object.freeze({
 '/models/ships/vorlon-transport.glb.gz':'/models/ships/vorlon-transport-open.glb.gz',
 '/models/ships/vorlon-battle-destroyer.glb.gz':'/models/ships/vorlon-battle-destroyer-open.glb.gz',
 '/models/ships/vorlon-heavy-fighter.glb.gz':'/models/ships/vorlon-heavy-fighter-open.glb.gz',
 '/models/ships/vorlon-assault-fighter.glb.gz':'/models/ships/vorlon-assault-fighter-open.glb.gz'
});
// Viewer-only pose selection: keep SCS identity, formation, and approved size.
export function showcaseOpenPetalModel(model){
 const url=OPEN_PETAL_HULL_ASSETS[model?.url];
 return model?.faction==='Vorlon Empire'&&url&&Object.hasOwn(modelImports.imports,url)?{...model,url,petalPose:'open'}:null;
}
export function tacticalHullModel(unit){
 const id=unit?.public_state?.libraryId;
 if(!id)return null;
 const h=hullProfile(id),model=hullModel(id),openUrl=OPEN_PETAL_HULL_ASSETS[model?.url];
 // Tactical diameter 60 world units after 2x display magnification: centre plus six neighbours.
 if(model&&['civilian-freedom-station','civilian-freedom-station-2243','civilian-freedom-station-2258'].includes(id))return {...model,mapSize:30};
 if(openUrl&&petalsOpen(h,unit.public_state.damage)&&Object.hasOwn(modelImports.imports,openUrl))return {...model,url:openUrl,petalPose:'open'};
 return model;
}
export function tacticalHullModelKey(unit,model=tacticalHullModel(unit)){
 const id=unit?.public_state?.libraryId;
 return model?.petalPose==='open'?id+':petals-open':id;
}
// Explicit identity links for the prepared Vorlon hull assets (not shared-mesh
// inference). A pose uses the same original factor as its closed hull.
const VORLON_PREPARED_SIZE_HULLS=Object.freeze({
 'vorlon-battle-destroyer':'vorlon-battle-destroyer-v2-2e-sf',
 'vorlon-battle-destroyer-open':'vorlon-battle-destroyer-v2-2e-sf',
 'vorlon-light-cruiser':'vorlon-light-cruiser-v2-2e-sf',
 'vorlon-heavy-cruiser':'vorlon-heavy-cruiser-v2-2e-sf',
 'vorlon-transport':'vorlon-transport-v2-2e-sf',
 'vorlon-transport-open':'vorlon-transport-v2-2e-sf',
 'vorlon-dreadnought':'vorlon-dreadnought-v2-2e-sf',
 'vorlon-planet-killer':'vorlon-planet-killer-v2-2e-sf'
});
export function preparedVisualSizeRecord(model){
 return hullProfile(model.id)??(model.faction==='Vorlon Empire'?hullProfile(VORLON_PREPARED_SIZE_HULLS[model.id]):null)??model;
}
// Keep the original live vector in the asset audit. Avoid a duplicate showcase entry once registered.
export const PREPARED_SHIP_MODELS=Object.freeze([
 ...modelImports.models.map(m=>Object.freeze({...m,format:'glb-gzip',sheetPending:true})),
 Object.freeze({id:'centauri-lias',label:'Lias Supply Ship',faction:'Centauri Republic',url:'/models/ships/centauri-lias.glb.gz',format:'glb-gzip',previewSize:28,previewRotation:[0,0,0],sheetPending:true}),
 ...[
  {slug:'sharlin',label:'Sharlin'}, {slug:'tinashi',label:'Tinashi'},
  {slug:'letann',label:'Letann'}, {slug:'shantavi',label:'Shantavi'},
  {slug:'neshatan',label:'Neshatan Gunship'}, {slug:'tradana',label:'Tradana Combat Frigate'},
  {slug:'rolatha',label:'Rolatha Freighter'},
  {slug:'tigara',label:'Tigara Attack Cruiser'},
  {slug:'leshath',label:'Leshath Heavy Scout'},
  {slug:'morshin',label:'Morshin Carrier (AoG Hull)'},
  {slug:'morshin-side-fins',label:'Morshin Carrier (Side Fins)'},
  {slug:'morshin-tall-fins',label:'Morshin Carrier (Tall Fins)'},
  {slug:'nial',label:'Nial Heavy Fighter',folder:'fighters'}
 ].map(({slug,label,sheetPending=false,folder='ships'})=>Object.freeze({
  id:'minbari-'+slug, label, faction:'Minbari', sheetPending,
  url:'/models/'+folder+'/minbari-'+slug+'-textured.glb.gz',
  format:'glb-gzip', previewSize:28, previewRotation:[0,0,0]
 })),
 Object.freeze({id:'minbari-white-star-v3-2e-sf',label:'White Star (Standard Model)',faction:'Minbari',url:'/models/ships/minbari-white-star-textured.glb.gz',format:'glb-gzip',previewSize:28,previewRotation:[0,0,0],scsImage:'/images/white-star-v3-schematic.svg'})
].map(m=>Object.freeze(withVisualSize(m,preparedVisualSizeRecord(m)))));
// A model is reusable only for a matching versioned hull or a declared
// registered parent/refit with the same faction, URL and format. Source
// review still has to establish that the declared relationship is accurate.
export function versionedHullFamily(id){
 return typeof id==='string'?id.match(/^(.+?)-v[1-9]\d*(?:-[a-z0-9]+)*$/)?.[1]??null:null;
}
// Explicit visual substitutes requested for the currently integrated Vorlon hulls.
// They do not establish a historical refit relationship or change combat data.
export const REVIEWED_PREPARED_HULL_MODELS=Object.freeze({
 'narn-dsharda-pulse-v1-2e-rp2':'narn-dsharda',
 'narn-tlos-early-v1-2e-rp2':'narn-tlos',
 'shadow-destroyer-v2-2e-sf':'shadow-scout-destroyer',
 'shadow-scout-v2-2e-sf':'shadow-scout-destroyer',
 'shadow-strike-destroyer-v4-2e-v4':'shadow-scout-destroyer',
 // All three original Ships of the Fleet capital sheets use the same ship illustration.
 // These are visual-only proxies, never refit or size inheritance declarations.
 'shadow-carrier-v2-2e-sf':'shadow-cruiser',
 'shadow-dreadnought-v2-2e-sf':'shadow-double-cruiser',
 'shadow-dreadnought-v2-2e-sf-primordial':'shadow-double-cruiser',

 'vorlon-battle-destroyer-v2-2e-sf':'vorlon-battle-destroyer',
 'vorlon-destroyer-escort-v2-2e-sf':'vorlon-battle-destroyer',
 'vorlon-scout-v2-2e-sf':'vorlon-battle-destroyer',
 'vorlon-light-carrier-v2-2e-sf':'vorlon-battle-destroyer',
 'vorlon-heavy-destroyer-v1-2e-wa':'vorlon-battle-destroyer',
 'vorlon-light-cruiser-v2-2e-sf':'vorlon-light-cruiser',
 'vorlon-heavy-carrier-v2-2e-sf':'vorlon-heavy-cruiser',
 'vorlon-heavy-cruiser-v2-2e-sf':'vorlon-heavy-cruiser',
 'vorlon-strike-cruiser-v1-2e-wa':'vorlon-heavy-fighter'
});
export function matchesPreparedHullModel(ship,model){
 return typeof model?.url==='string'&&model.url.startsWith('/models/ships/')&&
  ship.faction===model.faction&&presentationModelUrl(ship)===model.url&&
  ship.modelFormat===model.format&&(versionedHullFamily(ship.id)===model.id||REVIEWED_PREPARED_HULL_MODELS[ship.id]===model.id);
}
// Explicit owner-approved visual substitutes; not historical variant declarations.
export const REVIEWED_SHARED_HULL_MODELS=Object.freeze({
 "centauri-privateer-alzara-v1-2e-rp2": "centauri-altarian-v2-2e-sf",
 "minbari-black-star-ii-v1-2e-g": "minbari-white-star-v3-2e-sf",
 "minbari-retlata-v2-2e-sf2": "minbari-rolentha-v2-2e-sf2",
 "minbari-rogata-v2-2e-sf": "minbari-rolentha-v2-2e-sf2",
 "minbari-shargoti-v2-2e-sf": "minbari-sharlin-v3-2e-sf",
 "minbari-torotha-v2-2e-sf": "minbari-tradana-v1-2e-s3",
 "minbari-troligan-v2-2e-sf": "minbari-trolata-v4-2e-v4"
});
export function canReuseShipModel(ship,existing=HULL_PROFILES){
 if(!ship?.modelUrl||!ship.faction||ship.modelFormat!=='glb-gzip')return false;
 const family=versionedHullFamily(ship.id);
 if(!family)return false;
 return PREPARED_SHIP_MODELS.some(m=>matchesPreparedHullModel(ship,m))||
  existing.some(h=>h.id!==ship.id&&h.faction===ship.faction&&h.modelUrl===ship.modelUrl&&
   (h.modelFormat??'glb-gzip')===ship.modelFormat&&
   (versionedHullFamily(h.id)===family||h.id===ship.variantOf||h.id===ship.historicalRefitOf||REVIEWED_SHARED_HULL_MODELS[ship.id]===h.id));
}
export function preparedModelSuperseded(model,hulls=HULL_PROFILES){
 return hulls.some(h=>h.verification?.liveScsPending!==true&&matchesPreparedHullModel(
  {...h,modelFormat:h.modelFormat??'glb-gzip'},model));
}
export const SHOWCASE_MODELS=Object.freeze([
 PESTILENCE_PREVIEW,
 ...VORCHAN_MODELS.map(m=>withVisualSize({...MODEL_DEFAULTS,...m,...TEXTURED_VORCHAN,faction:'Centauri Republic',label:'Vorchan Attack Cruiser'},hullProfile('centauri-vorchan-v3-2e-sf'))),
 withVisualSize({...MODEL_DEFAULTS,...TEXTURED_VORCHAN,id:'vorchar',label:'Vorchar Warscout',faction:'Centauri Republic'},hullProfile('centauri-vorchar-v2-2e-sf')),
 ...HULL_PROFILES.filter(h=>(NARN_HULL_MODELS[h.id]||RAIDER_HULL_MODELS[h.id]||h.modelUrl||h.mapToken||h.importContractVersion===2&&h.selectable)&&h.verification?.liveScsPending!==true).map(h=>hullModel(h.id)),
 ...[SMALL_CRAFT_ASSETS.larisi,SMALL_CRAFT_ASSETS.scion,FIGHTER_MODELS['centauri-sentri-v3-2e-sf'],FIGHTER_MODELS['centauri-razik-v2-2e-sf'],FIGHTER_MODELS['centauri-rutarian-v2-2e-sf'],FIGHTER_MODELS['centauri-razarik-v2-2e-sf'],FIGHTER_MODELS['centauri-sitara-v2-2e-sf']].map(m=>({...m,faction:'Centauri Republic'})),
 SMALL_CRAFT_ASSETS.minbariFlyer, SMALL_CRAFT_ASSETS.minbariPod, SMALL_CRAFT_ASSETS.earthPod, SMALL_CRAFT_ASSETS.narnPod,
 {...SMALL_CRAFT_ASSETS.narnPod,id:'narn-armed-breaching-pod',label:"Armed T'Rakh Breaching Pod"},
 {...FIGHTER_MODELS['minbari-tishat-v2-2e-sf'],faction:'Minbari'},
 {...FIGHTER_MODELS['minbari-tishann-v1-r1'],faction:'Minbari'},
 {...FIGHTER_MODELS['minbari-nial-v3-2e-sf'],faction:'Minbari'},
 ...["narn-gorith-v2-2e-sf","raider-delta-v-v2-2e-rpp","raider-double-v-v1-2e-rpp","drazi-star-snake-v2-2e-sf","gaim-koist-v2-2e-sf"].filter(id=>id!=='narn-gorith-v2-2e-sf').map(id=>FIGHTER_MODELS[id]),
 ...Object.values(FIGHTER_MODELS).filter(m=>m.faction==='Earth Alliance'||m.faction==='Vorlon Empire'||m.faction==='Shadows'||m.faction==='Narn Regime'),
 // Retain all registered asset records for future imports, but only Shadows
 // may currently appear in the public viewer without an associated sheet.
 ...PREPARED_SHIP_MODELS.filter(m=>m.faction==='Shadows'&&!hullProfile(m.id)&&!preparedModelSuperseded(m)&&!Object.values(FIGHTER_MODELS).some(f=>f.id===m.id&&f.url===m.url))
]);

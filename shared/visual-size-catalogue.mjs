// Visual only. Sharlin / heavy cruiser = 100%, 17.5 map units and 35 viewer units.
// Preserve the existing Sharlin extent; installations retain their former absolute sizes.
// Shadow and Vorlon mobile craft except fighters use 1.25 times the younger-race category.
export const STANDARD_VISUAL_SIZES=Object.freeze(Object.fromEntries(Object.entries({
  "fighter": {
    "label": "Fighter",
    "percent": 10
  },
  "superheavyFighter": {
    "label": "Super-Heavy Fighter",
    "percent": 13
  },
  "shuttle": {
    "label": "Shuttle / breaching pod",
    "percent": 15
  },
  "patrol": {
    "label": "Patrol boat / light combat vessel",
    "percent": 20
  },
  "destroyer": {
    "label": "Scout / destroyer",
    "percent": 30
  },
  "frigate": {
    "label": "Frigate / gunship",
    "percent": 40
  },
  "lightCruiser": {
    "label": "Light / patrol cruiser",
    "percent": 60
  },
  "cruiser": {
    "label": "Standard cruiser / carrier",
    "percent": 80
  },
  "heavyCruiser": {
    "label": "Heavy cruiser / heavy carrier",
    "percent": 100
  },
  "battlecruiser": {
    "label": "Battlecruiser",
    "percent": 125
  },
  "battleship": {
    "label": "Battleship / dreadnought",
    "percent": 150
  },
  "superheavy": {
    "label": "Superheavy vessel",
    "percent": 175
  },
  "planetKiller": {
    "label": "Planet-killer",
    "percent": 250
  },
  "satellite": {
    "label": "Orbital satellite (provisional)",
    "percent": 20,
    "provisional": true
  },
  "civilianStation": {
    "label": "Civilian station (provisional)",
    "percent": 200,
    "provisional": true
  },
  "starbase": {
    "label": "Military starbase (provisional)",
    "percent": 240,
    "provisional": true
  }
}).map(([id,row])=>[id,Object.freeze({...row,id,mapSize:Number((17.5*row.percent/100).toFixed(4)),previewSize:Number((35*row.percent/100).toFixed(4))})])));
export const FIRST_ONE_VISUAL_MULTIPLIER=1.25;
export const FIRST_ONE_VISUAL_SIZES=Object.freeze(Object.fromEntries(Object.entries(STANDARD_VISUAL_SIZES).map(([id,row])=>{
 if(row.provisional||['fighter','superheavyFighter'].includes(id))return [id,row];
 const multiplier=FIRST_ONE_VISUAL_MULTIPLIER;
 return [id,Object.freeze({...row,percent:row.percent*multiplier,mapSize:Number((row.mapSize*multiplier).toFixed(6)),previewSize:Number((row.previewSize*multiplier).toFixed(6))})];
})));
export function shadowVisualRace(record){
 // Explicit faction takes precedence over a borrowed ID or mesh.
 if(record?.faction)return /^Shadows?$/i.test(record.faction);
 return /^shadow-/i.test(record?.id??'');
}
export function firstOneVisualRace(record){
 // Explicit faction takes precedence; technology and borrowed meshes do not confer scale.
 if(record?.faction)return /^(?:Shadows?|Vorlon(?: Empire)?)$/i.test(record.faction);
 return /^(?:shadow|vorlon)-/i.test(record?.id??'');
}
// Historical manual assignments retained for approved First One sizes, installations,
// unlinked assets and before/after audit comparisons. Conventional SCS-backed hulls
// no longer use these categories as their primary sizing source.
const familyGroups={
  "patrol": [
    "minbari-rolatha",
    "minbari-torotha",
    "minbari-torotha-upgraded",
    "minbari-tradana",
    "minbari-white-star",
    "minbari-white-star-command",
    "minbari-white-star-scout",
    "minbari-black-star-ii",
    "vorlon-transport",
    "earth-tethys-plasma-boat",
    "earth-tethys-missile-boat",
    "earth-laertes-police-corvette",
    "earth-tethys",
    "earth-tethys-laser-boat",
    "earth-tethys-police-leader",
    "centauri-haven",
    "centauri-lupa-escort",
    "centauri-lupa-matter",
    "centauri-lupa-particle",
    "centauri-lupa-plasma",
    "centauri-javelin",
    "minbari-blue-dwarf",
    "minbari-shaveen",
    "minbari-shaveen-police-leader",
    "narn-dtarn-attack",
    "narn-dtarn-escort",
    "narn-dtarn-plasma",
    "narn-dtarn-pulse",
    "narn-privateer-lshon",
    "narn-privateer-lshon-pulse",
    "narn-shokos",
    "narn-shokov"
  ],
  "destroyer": [
    "minbari-morshin",
    "centauri-tacit",
    "earth-delphi",
    "earth-warlock",
    "centauri-altarian",
    "centauri-altarian-magnus",
    "centauri-altaron",
    "centauri-elutarian",
    "centauri-privateer-alzara",
    "centauri-balciron",
    "centauri-balcirax",
    "centauri-balsavor",
    "centauri-varilon",
    "centauri-navask",
    "centauri-sulust",
    "centauri-vasachi",
    "centauri-covran",
    "minbari-rolentha",
    "minbari-retlata",
    "minbari-rogata",
    "narn-rongoth",
    "narn-rothan",
    "narn-katoc",
    "narn-katan",
    "narn-varnic",
    "narn-varloth",
    "narn-vakar"
  ],
  "frigate": [
    "vorlon-battle-destroyer",
    "earth-olympus-gunship",
    "earth-artemis-gunship",
    "earth-artemis-alpha",
    "earth-olympus-alpha",
    "earth-artemis",
    "earth-artemis-escort-frigate",
    "earth-cronos-attack-frigate",
    "earth-olympus",
    "earth-hermes",
    "centauri-falenna",
    "centauri-darkner",
    "centauri-amar",
    "centauri-jenas",
    "centauri-tatros",
    "centauri-maximus",
    "centauri-mograth",
    "centauri-mogratti",
    "centauri-privateer-mogortha",
    "centauri-kutai",
    "centauri-plasma-kutai",
    "minbari-ashinar",
    "minbari-esharan",
    "minbari-tinashi",
    "minbari-ashinta",
    "minbari-letann",
    "minbari-shantavi",
    "minbari-tinshara",
    "narn-dagkar",
    "narn-dagkur",
    "narn-thentus",
    "narn-heavy-thentus",
    "narn-tnorr",
    "narn-trakk"
  ],
  "lightCruiser": [
    "minbari-troligan",
    "minbari-trolata",
    "vorlon-light-cruiser",
    "earth-apollo",
    "earth-sagittarius",
    "earth-oracle-light-cruiser",
    "earth-hyperion-patrol-cruiser",
    "earth-oracle",
    "centauri-vorchan",
    "centauri-vorchar",
    "centauri-demos",
    "centauri-darmoti",
    "centauri-kendari",
    "centauri-kendari-upgraded",
    "centauri-ventrus",
    "minbari-tigarin",
    "narn-gkarith",
    "narn-shokar",
    "narn-tnarr"
  ],
  "cruiser": [
    "minbari-neshatan",
    "minbari-neshati",
    "centauri-celerian",
    "centauri-sakar",
    "centauri-talvan",
    "earth-hecate-alpha",
    "earth-hecate-beta",
    "earth-hyperion-pulse-cruiser",
    "earth-hyperion-alpha",
    "earth-hyperion-missile-cruiser",
    "earth-hyperion-command-cruiser",
    "earth-hyperion",
    "earth-hyperion-rail-cruiser",
    "centauri-astur",
    "centauri-centurion",
    // Owner-approved single fighter mesh substitute; retain cruiser sizing, not fighter sizing.
    "vorlon-strike-cruiser",
    "centauri-dargan",
    "centauri-decurion",
    "centauri-balvarin",
    "centauri-balvarix",
    "centauri-lias",
    "centauri-privateer-lessara",
    "centauri-privateer-pillum",
    "minbari-tigara",
    "minbari-leshath",
    "narn-gsten",
    "narn-tloth",
    "narn-lkarus",
    "narn-privateer-lkarus",
    "narn-privateer-lkarus-early",
    "narn-privateer-tlaca",
    "narn-privateer-tlaca-early",
    "narn-tlacran",
    "narn-tlacran-early",
    "narn-tlos",
    "narn-tlos-early",
    "narn-arcismus",
    "narn-dsharda",
    "narn-dsharda-pulse",
    "civilian-passenger-liner"
  ],
  "heavyCruiser": [
    "vorlon-heavy-cruiser",
    "vorlon-heavy-carrier",
    "earth-avenger-beta",
    "earth-avenger",
    "minbari-sharlin",
    "minbari-grey-sharlin",
    "minbari-sharaal",
    "minbari-sharzha",
    "narn-gquan",
    "narn-glan",
    "narn-gquonth",
    "narn-gstor",
    "narn-gtal",
    "narn-trann"
  ],
  "battlecruiser": [
    "centauri-optine",
    "earth-omega",
    "centauri-primus",
    "centauri-secundus",
    "centauri-primus-maximus",
    "centauri-accelerator-primus",
    "centauri-emperors-transport",
    "minbari-shargoti",
    "minbari-drala-fi"
  ],
  "battleship": [
    "centauri-centaurum",
    "vorlon-dreadnought",
    "earth-nova",
    "earth-nova-alpha",
    "earth-orestes",
    "centauri-octurion",
    "narn-bintak"
  ],
  "superheavy": [
    "earth-poseidon",
    "centauri-garut"
  ],
  "planetKiller": [
    // Owner-approved dedicated linear display size; not a physical canon measurement.
    "vorlon-planet-killer"
  ],
  "satellite": [
    "earth-osat-standard",
    "earth-osat-heavy-alpha",
    "earth-osat-heavy-beta",
    "centauri-phalanx",
    "minbari-sheganna",
    "narn-tgan"
  ],
  "civilianStation": [
    "centauri-marcanos",
    "narn-jadul"
  ],
  "starbase": [
    // Stationary scenario installation, not a mobile Shadow sizing assignment.
    "shadow-regeneration-outpost",
    "centauri-kraken",
    "earth-orion",
    "narn-jastat"
  ]
};
export const VISUAL_HULL_FAMILIES=Object.freeze(Object.fromEntries(Object.entries(familyGroups).flatMap(([category,families])=>families.map(id=>[id,category]))));
const assetGroups={
  "fighter": [
    "shadow-fighter",
    "vorlon-heavy-fighter",
    "vorlon-heavy-fighter-open"
  ],
  "superheavyFighter": [
    "vorlon-assault-fighter",
    "vorlon-assault-fighter-open"
  ],
  "shuttle": [
    "centauri-larisi-rc1",
    "centauri-scion-breaching-pod",
    "minbari-breaching-pod",
    "minbari-flyer-textured",
    "earth-alliance-breaching-pod",
    "narn-breaching-pod"
  ],
  "destroyer": [
    "shadow-scout-destroyer"
  ],
  "frigate": [
    "vorlon-battle-destroyer-open",
    "vorlon-destroyer",
    "vorlon-destroyer-open"
  ],
  "patrol": [
    "vorlon-transport-open"
  ],
  "lightCruiser": [
    "shadow-patrol-cruiser"
  ],
  "cruiser": [
    "shadow-cruiser",
    "shadow-double-cruiser"
  ],
  "battlecruiser": [
    "shadow-battle-cruiser"
  ]
};
export const VISUAL_ASSET_FAMILIES=Object.freeze(Object.fromEntries(Object.entries(assetGroups).flatMap(([category,ids])=>ids.map(id=>[id,category]))));
const familyId=id=>typeof id==='string'?id.replace(/-v[1-9]\d*(?:-[a-z0-9]+)*$/,''):null;
const assetId=url=>typeof url==='string'?url.split('/').at(-1)?.replace(/\.glb(?:\.gz)?$|\.stl$/i,''):null;
// Only registered parent/refit relationships imply inheritance, not shared mesh URLs.
// A substitute mesh can be used by ships of different physical sizes.
function legacyVisualSizeCategory(record,{lookup=()=>null,kind}={},seen=new Set()){
 const fighterKind=kind==='fighter'||kind==='fighter-flight'||record?.kind==='fighter-flight'||/\/models\/fighters\//.test(record?.url??record?.modelUrl??'');
 const superheavy=typeof record?.class==='string'&&/^super[- ]?heavy fighter$/i.test(record.class);
 const assaultFamily=familyId(record?.id)==='vorlon-assault-fighter';
 if(fighterKind||superheavy||assaultFamily)return superheavy||assaultFamily||VISUAL_ASSET_FAMILIES[assetId(record?.url??record?.modelUrl)]==='superheavyFighter'?'superheavyFighter':'fighter';
 if(kind==='shuttle'||record?.kind==='shuttle')return 'shuttle';
 if(!record)return null;
 const id=record.id;
 if(seen.has(id))return null;
 const next=new Set(seen).add(id);
 for(const parentId of [record.customRefit?.baseId,record.historicalRefitOf,record.variantOf]){
  if(!parentId||parentId===id)continue;
  const parent=lookup(parentId);
  if(parent){const inherited=legacyVisualSizeCategory(parent,{lookup},next);if(inherited)return inherited;}
  else if(VISUAL_HULL_FAMILIES[familyId(parentId)])return VISUAL_HULL_FAMILIES[familyId(parentId)];
 }
 const family=VISUAL_HULL_FAMILIES[familyId(id)];
 if(family)return family;
 const asset=assetId(record.url??record.modelUrl);
 if(asset&&VISUAL_ASSET_FAMILIES[asset])return VISUAL_ASSET_FAMILIES[asset];
 // Imported preview models can have the unversioned family ID as their asset ID.
 if(record.sheetPending&&VISUAL_HULL_FAMILIES[familyId(asset)])return VISUAL_HULL_FAMILIES[familyId(asset)];
 // Unknown assets deliberately require review; never guess a class from a name.
 return null;
}
// Upper inclusive limits: the owner-approved graduated visual conversion.
// No physical dimension or game-rule meaning is implied by these display bands.
export const RAMMING_VISUAL_BANDS=Object.freeze([
 [100,20],[115,25],[140,30],[165,35],[190,40],[215,45],[235,50],[245,55],
 [270,60],[285,65],[310,70],[335,75],[355,80],[375,85],[395,90],[420,95],
 [449,100],[459,105],[469,110],[479,115],[489,120],[509,125],[529,130],[549,135],
 [569,140],[589,145],[609,150],[629,155],[649,160],[669,165],[689,170],[709,175]
].map(pair=>Object.freeze(pair)));
export function rammingVisualPercent(rammingFactor){
 if(!Number.isSafeInteger(rammingFactor)||rammingFactor<=0)return null;
 return RAMMING_VISUAL_BANDS.find(([upper])=>rammingFactor<=upper)?.[1]??(175+Math.ceil((rammingFactor-709)/20)*5);
}
const mobileIds=['patrol','destroyer','frigate','lightCruiser','cruiser','heavyCruiser','battlecruiser','battleship','superheavy'];
const standardMobileByPercent=new Map(mobileIds.map(id=>[STANDARD_VISUAL_SIZES[id].percent,STANDARD_VISUAL_SIZES[id]]));
const bandSizeCache=new Map();
function mobileVisualSize(percent,firstOne=false){
 const standard=standardMobileByPercent.get(percent);
 if(standard)return firstOne?FIRST_ONE_VISUAL_SIZES[standard.id]:standard;
 const key=percent+':'+firstOne;
 if(!bandSizeCache.has(key)){
  const scaled=percent*(firstOne?FIRST_ONE_VISUAL_MULTIPLIER:1);
  bandSizeCache.set(key,Object.freeze({id:'size-'+percent,label:'Visual size '+percent+'%',percent:scaled,mapSize:Number((17.5*scaled/100).toFixed(6)),previewSize:Number((35*scaled/100).toFixed(6))}));
 }
 return bandSizeCache.get(key);
}
// Explicit, base-percentage overrides (racial scaling is applied exactly once).
// Existing approved Shadow sizes are preserved separately below.
// Entries have the shape {percent: 85, reason: 'Owner-approved reference ...'}.
export const VISUAL_SIZE_OVERRIDES=Object.freeze({});
// Shadow ramming factors are not a comparable measure of hull extent.
// Explicit approved identities only: a borrowed model never assigns a size.
export const SHADOW_VISUAL_FAMILIES=Object.freeze({
 'shadow-fighter':'fighter',
 'shadow-scout-destroyer':'destroyer',
 'shadow-destroyer':'destroyer',
 'shadow-patrol-cruiser':'lightCruiser',
 'shadow-cruiser':'cruiser',
 'shadow-carrier':'cruiser', // Stage 5: standard carrier category, same silhouette as Cruiser.
 'shadow-dreadnought':'cruiser', // Fused double Cruiser: same horizontal extent.
 'shadow-double-cruiser':'cruiser',
 'shadow-battle-cruiser':'battlecruiser'
});
// Effective percentages already include the racial modifier.
const shadowSize=(category,percent)=>Object.freeze({...FIRST_ONE_VISUAL_SIZES[category],percent,mapSize:17.5*percent/100,previewSize:35*percent/100});
const SHADOW_VISUAL_SIZES=Object.freeze({...FIRST_ONE_VISUAL_SIZES,
 lightCruiser:shadowSize('lightCruiser',80),
 battlecruiser:shadowSize('battlecruiser',200)
});
function shadowManualCategory(record,lookup=()=>null,seen=new Set()){
 if(!record||!shadowVisualRace(record)||seen.has(record.id))return null;
 const family=familyId(record.id);
 if(Object.hasOwn(SHADOW_VISUAL_FAMILIES,family))return SHADOW_VISUAL_FAMILIES[family];
 const next=new Set(seen).add(record.id);
 for(const id of [record.customRefit?.baseId,record.historicalRefitOf,record.variantOf]){
  if(!id||id===record.id)continue;
  const parent=lookup(id);
  if(parent){const category=shadowManualCategory(parent,lookup,next);if(category)return category;}
  else if(Object.hasOwn(SHADOW_VISUAL_FAMILIES,familyId(id)))return SHADOW_VISUAL_FAMILIES[familyId(id)];
 }
 return null;
}
export function legacyVisualSizeFor(record,options){
 const category=legacyVisualSizeCategory(record,options);
 return category?(firstOneVisualRace(record)?FIRST_ONE_VISUAL_SIZES:STANDARD_VISUAL_SIZES)[category]:null;
}
function installationCategory(record,legacy){
 if(legacy&&STANDARD_VISUAL_SIZES[legacy]?.provisional)return legacy;
 if(record?.class==='osat')return 'satellite';
 if(record?.sourceMechanics?.some(m=>m.id==='stationary-platform'))return 'starbase';
 return null;
}
// Resolve from the original registry/SCS record only, never a damaged battle unit.
// A variant with its own valid factor is sized independently; shared meshes do
// not confer the donor's size. Legacy categories remain a flagged fallback.
export function visualSizeDecision(record,options={}){
 const legacy=legacyVisualSizeCategory(record,options);
 // Source-backed hulls must not inherit a category merely from their borrowed
 // geometry. Asset-only records keep their existing model category.
 const stripMesh=r=>r?{...r,url:undefined,modelUrl:undefined}:r;
 const sourceHull=record?.scs?.systems!=null||rammingVisualPercent(record?.rammingFactor)!==null;
 const registered=sourceHull?legacyVisualSizeCategory(stripMesh(record),{...options,lookup:id=>stripMesh(options.lookup?.(id))}):legacy;
 const firstOne=firstOneVisualRace(record);
 const sizes=firstOne?FIRST_ONE_VISUAL_SIZES:STANDARD_VISUAL_SIZES;
 const result=(size,source,needsReview=false)=>({size,source,needsReview});
 const override=[record?.id,familyId(record?.id)].find(id=>Object.hasOwn(VISUAL_SIZE_OVERRIDES,id));
 if(override!==undefined){
  const {percent,reason}=VISUAL_SIZE_OVERRIDES[override];
  if(!Number.isFinite(percent)||percent<=0||!reason)throw Error('Invalid visual size override: '+override);
  return {...result(mobileVisualSize(percent,firstOne),'approved-override'),reason};
 }
 if(registered==='planetKiller')return result(sizes.planetKiller,'approved-planet-killer');
 const installation=installationCategory(record,registered);
 if(installation)return result(sizes[installation],'installation',true);
 if(['fighter','superheavyFighter','shuttle'].includes(registered))return result(sizes[registered],'small-craft');
 // Permanently exclude Shadows, even when a new SCS has a valid ramming factor.
 // A new family must receive an explicit assignment or reviewed parent link.
 if(shadowVisualRace(record)){
  const category=shadowManualCategory(record,options.lookup);
  return category?result(SHADOW_VISUAL_SIZES[category],'approved-shadow'):result(null,'shadow-manual-review',true);
 }
 // Vorlon source hulls now use the same ramming bands as younger races,
 // with the existing First One multiplier applied exactly once.
 const percent=rammingVisualPercent(record?.rammingFactor);
 if(percent!==null)return result(mobileVisualSize(percent,firstOne),'ramming-factor');
 return result(legacy?sizes[legacy]:null,legacy?'legacy-fallback':'missing-data',true);
}
export function visualSizeCategory(record,options){return visualSizeDecision(record,options).size?.id??null;}
export function visualSizeFor(record,options){return visualSizeDecision(record,options).size;}
export function visualSizeCatalogue(records,options={}){
 const byId=new Map(records.map(r=>[r.id,r]));const lookup=options.lookup??(id=>byId.get(id));
 return records.map(record=>{const decision=visualSizeDecision(record,{...options,lookup});return {id:record.id,name:record.name??record.label??record.id,faction:record.faction,category:decision.size?.id??null,...decision};});
}

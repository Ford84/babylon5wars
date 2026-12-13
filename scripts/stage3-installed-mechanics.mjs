// Read-only Stage 3B installed-mechanics inventory. No activation or rule changes.
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {BUILTIN_SHIP_CATALOG} from '../shared/ship-catalog.mjs';
import {EXPECTED_PLAYABLE_IDS,activationManifest} from '../shared/ship-activation-registry.mjs';
import {FIGHTER_CATALOG,fighterOptionsForCarrier} from '../shared/fighter-catalog.mjs';
import {CENTAURI_HISTORICAL_CONFIGURATIONS} from '../shared/centauri-historical-fighter-source.mjs';
import {EARTH_FIGHTER_SOURCES} from '../shared/earth-fighter-source.mjs';
import {WEAPON_CATALOG} from '../shared/weapon-catalog.mjs';
import {WEAPON_BEHAVIOURS,delegatedWeaponBehaviours} from '../shared/weapon-behaviours.mjs';
import {weaponMode} from '../shared/weapon-modes.mjs';
import {weaponTypeForRecord} from '../shared/weapon-types.mjs';
import {SHIP_MECHANIC_REGISTRY} from '../shared/ship-mechanic-registry.mjs';
import {firstOneTechnologyProfile,weaponTechnologyOrigin} from '../shared/first-one-technology.mjs';
import {isShadowFighter} from '../shared/shadow-fighter-bombs.mjs';
import {isVorlonAssaultFighter} from '../shared/vorlon-assault-fighter.mjs';
import {fighterWeaponOptions} from '../shared/fighter-weapons.mjs';
import {combatFlyerCapacity,carrierArmedShuttleProfile} from '../shared/flyer-shuttle.mjs';
import {shadowEnhancementPairs} from '../shared/shadow-enhancement-runtime.mjs';
export const SOURCE_INDEX=JSON.parse(readFileSync(new URL('../docs/stage3-source-index.json',import.meta.url),'utf8'));
const list=x=>Array.isArray(x)?x:[];
const uniq=x=>[...new Set(x)].sort();
const group=x=>x==='Centauri'?'Centauri Republic':x??'Unclassified';
const capture=fn=>{try{return fn()}catch(e){return {error:e.message}}};
const fields=(o,keys)=>Object.fromEntries(keys.filter(k=>o?.[k]!==undefined).map(k=>[k,o[k]]));
const byName=new Map();
for(const w of Object.values(WEAPON_CATALOG)){const k=w.name;byName.set(k,[...(byName.get(k)??[]),w.id]);}
const weaponIds=w=>w?.id?[w.id]:byName.get(w?.name)??[];
function weaponRow(w,domain,platform){
 const ids=weaponIds(w),id=ids.length===1?ids[0]:null;
 return {id,candidateIds:ids,name:w?.name??null,type:capture(()=>{const t=weaponTypeForRecord(w);return {id:t.id,status:t.status}}),origin:capture(()=>weaponTechnologyOrigin(w,platform)),modes:list(w?.modes).map(m=>({name:m,rule:capture(()=>{const r=weaponMode(m);return {id:r.id,status:r.status}})})),flags:w?.behaviour??{},routes:id?delegatedWeaponBehaviours(id,domain):[],...fields(w,['guns','linked','gunIds','shotSlots','fighterShotBudget','combinedShot','alternateFire','modeProfiles','firingOptions','intercept','interceptRating','rechargeTurns','armingTurns','snapFire','scenarioOnly'])};
}
function sourceRef(profile,archives){
 const source=profile.source??null,hash=source?.sha256;
 const matches=hash&&archives?archives.flatMap(a=>list(a.pdfs).filter(p=>p.sha256===hash).map(p=>({file:p.file,pages:p.pages}))):[];
 return {source,match:!hash?'no-fingerprint':!archives?'index-not-supplied':!matches.length?'not-in-supplied-index':matches.some(p=>Number.isInteger(source.page)&&source.page>=1&&source.page<=p.pages)?'hash-and-page-match':'hash-match-page-unverified',matches};
}
function hullRow(h,archives,expected,manifest){
 const active=h.selectable===true&&h.automaticCombatReady===true;
 const raw=HULL_PROFILES.find(x=>x.id===h.id);
 const weapons=list(h.weapons).map(w=>({...weaponRow(w,'ship',h),mounts:list(h.weaponMounts).filter(m=>m.weaponId===w.id).map(m=>fields(m,['id','mountNumber','section','arc','attachedSections','damageBoxes','armour']))}));
 const systems=list(h.scs?.systems).map(s=>fields(s,['id','kind','section','boxes','armour','arc','powerRequired','iconValue','sensorStrength','shieldFactor','rechargeRate','repairRate','transferRate','mountNumber']));
 const specialist=list(h.sourceMechanics).map(m=>({id:m.id,kind:m.kind,description:m.description,sourceReference:m.sourceReference,route:m.kind==='weapon'?WEAPON_CATALOG[m.id]?'catalogue':'review':m.kind==='system'?'equipment-review':SHIP_MECHANIC_REGISTRY[m.id]??null}));
 const flyerCapacity=capture(()=>combatFlyerCapacity(h));
 const options=capture(()=>fighterOptionsForCarrier(h).map(f=>f.id).sort());
 return {id:h.id,name:h.name,faction:group(h.faction),class:h.class,active,selectable:h.selectable===true,automaticCombatReady:h.automaticCombatReady===true,registryAvailability:raw?{selectable:raw.selectable===true,automaticCombatReady:raw.automaticCombatReady===true}:null,expected:expected.has(h.id),manifest:manifest.has(h.id),scenarioOnly:h.scenarioOnly??false,source:sourceRef(h,archives),activationEvidence:fields(h.activationEvidence,['approvalMode','dataRevision','sourceSha256','sourceReview','recordSha256']),activationBlocked:list(h.verification?.activationBlocked),dataRevision:h.dataRevision??null,technology:firstOneTechnologyProfile(h),weapons,systems,specialist,carrierOptions:options,flyerCapacity,flyer:typeof flyerCapacity==='number'&&flyerCapacity>0?weaponRow(carrierArmedShuttleProfile(h).weapon,'shuttle',h):null,shadowEnhancementPairs:capture(()=>shadowEnhancementPairs(h)),...fields(h,['powerModel','elint','traits','specialNotes','specialRules','hangar','shuttles','fighterComplement','fixedFighterComplement','combatFlyers','assaultShuttleComplement','marineComplement','assaultShip','adaptiveArmour','chameleonSensors','shadow','shadowEquipment','historicalReactorRefit','serviceYear','servicePeriod','deployment','variantOf','supportedScenarios','uniqueVessel','limitedDeploymentPercent','limitedDeploymentException','customRefit'])};
}
function fighterRow(f,archives,carriers){
 const special=isShadowFighter(f)?'shadow-polarity':isVorlonAssaultFighter(f)?'vorlon-assault':f.weapon?.fighterShotBudget===2&&f.weapon?.combinedShot?'explicit-combined-slots':'ordinary';
 const groups=['weapon','alternateWeapon','tailWeapon','ammunitionWeapon'].filter(k=>f[k]).map(k=>({role:k,...weaponRow(f[k],'fighter',f)}));
 const unresolved=groups.filter(w=>w.role!=='ammunitionWeapon'&&w.guns>1&&w.linked!==true&&special==='ordinary').map(w=>w.role);
 return {id:f.id,name:f.name,faction:group(f.faction),active:f.selectable!==false,source:sourceRef(f,archives),technology:firstOneTechnologyProfile(f),groups,fireRoute:special,unlinkedReview:unresolved,options:capture(()=>fighterWeaponOptions(f).map(w=>{const {id:option,...card}=w;return {option,...weaponRow(card,'fighter',f)}})),eligibleCarriers:carriers.filter(h=>h.active&&Array.isArray(h.carrierOptions)&&h.carrierOptions.includes(f.id)).map(h=>h.id),...fields(f,['fighterCount','class','specialRules','navigatorOption','optionalNavigator','serviceYear','deployment','hotRefit','runtimeStatus'])};
}
export function installedInventory({hulls=BUILTIN_SHIP_CATALOG,fighters=[...CENTAURI_HISTORICAL_CONFIGURATIONS,...EARTH_FIGHTER_SOURCES,...FIGHTER_CATALOG],expectedIds=EXPECTED_PLAYABLE_IDS,manifestIds=activationManifest.enabled,archives=SOURCE_INDEX}={}){
 const expected=new Set(expectedIds),manifest=new Set(manifestIds);
 const ships=hulls.map(h=>hullRow(h,archives,expected,manifest)).sort((a,b)=>a.id.localeCompare(b.id));
 const aircraft=[...new Map(fighters.map(f=>[f.id,f])).values()].map(f=>fighterRow(f,archives,ships)).sort((a,b)=>a.id.localeCompare(b.id));
 const active=ships.filter(h=>h.active),activeFighters=aircraft.filter(f=>f.active);
 const factions=uniq([...ships,...aircraft].map(x=>x.faction)).map(faction=>{
  const h=ships.filter(x=>x.faction===faction),a=aircraft.filter(x=>x.faction===faction),live=h.filter(x=>x.active),fly=a.filter(x=>x.active);
  return {faction,hulls:h.length,activeHulls:live.length,disabledHulls:h.filter(x=>!x.active).map(x=>x.id),fighters:a.length,activeFighters:fly.length,disabledFighters:a.filter(x=>!x.active).map(x=>x.id),weaponIds:uniq(live.flatMap(x=>x.weapons.flatMap(w=>w.candidateIds))),systems:uniq(live.flatMap(x=>x.systems.map(s=>s.kind))),sourceMechanics:uniq(live.flatMap(x=>x.specialist.map(s=>s.id))),traits:uniq(live.flatMap(x=>list(x.traits))),fighterIds:fly.map(x=>x.id)};
 });
 const allRows=[...ships,...aircraft],known=new Set(allRows.map(x=>x.source.source?.sha256).filter(Boolean));
 const archiveCoverage=archives?.map(a=>({archive:a.archive,pdfs:list(a.pdfs).length,matched:list(a.pdfs).filter(p=>known.has(p.sha256)).length,unmatched:list(a.pdfs).filter(p=>!known.has(p.sha256)).map(p=>p.file)}))??null;
 const summary={hulls:ships.length,activeHulls:active.length,fighters:aircraft.length,activeFighters:activeFighters.length,manifest:manifest.size,expected:expected.size,expectedNotActive:[...expected].filter(id=>!active.some(h=>h.id===id)),activeOutsideExpected:active.filter(h=>!expected.has(h.id)).map(h=>h.id),genericUnlinkedFighters:activeFighters.filter(f=>f.unlinkedReview.length).map(f=>({id:f.id,groups:f.unlinkedReview})),specialFighterRoutes:activeFighters.filter(f=>f.fireRoute!=='ordinary').map(f=>({id:f.id,route:f.fireRoute})),activeUnregisteredMechanics:active.flatMap(h=>h.specialist.filter(m=>!m.route||m.route==='review').map(m=>({id:h.id,mechanic:m.id}))),partialWeaponTypes:uniq(active.flatMap(h=>h.weapons.filter(w=>w.type.status==='partial').flatMap(w=>w.candidateIds))),activeLightningCannonHulls:active.filter(h=>h.weapons.some(w=>w.id==='lightning-cannon')).map(h=>h.id),activeTractorHulls:active.filter(h=>h.systems.some(s=>s.kind==='tractor')).map(h=>h.id),activeFighterNoCarrier:activeFighters.filter(f=>!f.eligibleCarriers.length).map(f=>f.id),sourceStatus:Object.fromEntries(uniq(allRows.map(x=>x.source.match)).map(k=>[k,allRows.filter(x=>x.source.match===k).length])),archiveCoverage,factions};
 return {summary,ships,fighters:aircraft,unsupportedGenericBehaviours:Object.values(WEAPON_BEHAVIOURS).filter(b=>b.status==='unsupported').map(b=>b.id),derivedScenarioRoutes:['shadow enhancement pairs (listed per parent; dynamically priced/validated)','Shadow regeneration outpost scenario valuation','custom-test hulls (outside official catalogue)']};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const i=process.argv.indexOf('--source-index');
 if(i>=0&&!process.argv[i+1])throw new Error('--source-index requires a JSON file');
 const report=installedInventory({archives:i<0?SOURCE_INDEX:JSON.parse(readFileSync(process.argv[i+1],'utf8'))});
 console.log(JSON.stringify(process.argv.includes('--summary')?report.summary:report,null,2));
}

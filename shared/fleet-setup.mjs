import {tirrithStationHex} from './tirrith-layout.mjs';
import {churioBonuses,churioBonusPoints} from './churio-bonuses.mjs';
import {purchaseBlastAmmo} from './freedom-refit-weapon-rules.mjs';
import {purchaseFighterRocketSacrifice} from './fighter-prebattle-options.mjs';
import {validateChurioDamageSlots} from './churio-battle-damage.mjs';
import {validParticipantCount} from './opponent-behaviour.mjs';
import {dateFleetEntry,validateFleetBattleYear} from './battle-year.mjs';
import {isShadowOutpost,outpostScenarioValuation} from './shadow-outpost.mjs';
import {validateShadowEra,reviewedShadowDeploymentHull} from './shadow-primordial.mjs';
import {hasFighterBombCarrier,isShadowFighter} from './shadow-fighter-bombs.mjs';
import {fighterBombPurchaseCount,fighterBombFlightSizes,reviewedShadowFighterCarrier} from './shadow-fighter-bomb-carrier.mjs';
import {purchaseAssaultTelepaths} from './telepathic-attacks.mjs';
import {fleetFirstOneEra,reviewedVorlonDeploymentHull,validateVorlonFighterDeployment} from './vorlon-deployment.mjs';
import {validateBaseDeployment,defaultBaseRotation} from './starbase-rules.mjs';
import {validateSatelliteDeployment} from './orbital-satellite.mjs';
import {purchaseShipMissiles} from './ship-missile-technology.mjs';
import {validateBadgerDeployment} from './earth-fleet-restrictions.mjs';
import {deploymentFamily} from './deployment-families.mjs';
import {hasIndependentBays,hangarBayDefinitions,allocateHangarGroups,configureCarrierHangar} from './hangar-bays.mjs';
import {fighterFlightData,fighterHangarBoxCost,fighterComplementBoxes} from './fighter-catalog.mjs';
import {validateVariantCounts} from './variant-deployment.mjs';
import {CENTAURI_HISTORICAL_CONFIGURATIONS,historicalCentauriFighter,hasHistoricalCentauriFighters,validateHistoricalCentauriFighterYear,validateHistoricalCentauriFleetYear} from './centauri-historical-fighter-source.mjs';
import {isAsturiasId,asturiasDeploymentRecord,validateAsturiasDeployment} from './asturias-deployment.mjs';
import {purchaseFighterNavigators} from './fighter-navigators.mjs';
import {equipPurchasedFighterAmmunition,LIGHT_BALLISTIC_TORPEDO} from './fighter-ammunition.mjs';
import {boardingPurchase} from './breaching-pod-rules.mjs';
import {combatFlyerPurchase,combatFlyerCapacity} from './flyer-shuttle.mjs';
export {combatFlyerCapacity,combatFlyerPurchase};
import {getBuiltinShip} from './ship-catalog.mjs';
import {MAP_PRESETS,boardContains,boardHexAt,boardRowStart} from './battle-setup.mjs';
import {hexDistance} from './phases.mjs';
import {newFighterFlight} from './centauri-combat-data.mjs';
import {FIGHTER_CATALOG,fighterOptionsForCarrier,FREEDOM_DEFAULT_FIGHTERS,fighterAllowedInHangar,fighterPurchaseLimit} from './fighter-catalog.mjs';
export {fighterOptionsForCarrier};
export const FIGHTER_PURCHASE_OPTIONS=FIGHTER_CATALOG;
// Reserve purchases use the faction's reviewed reloadable weapon profiles, even
// on a supply ship without fighters. Keep the old Centauri scalar contract.
export function fighterReserveProfiles(ship,{stagedHistorical=false}={}){
 const faction=ship?.faction==='Centauri Republic'?'Centauri':ship?.faction;
 return [...new Map([...FIGHTER_CATALOG,...(stagedHistorical?CENTAURI_HISTORICAL_CONFIGURATIONS:[])].filter(f=>(f.selectable!==false||stagedHistorical&&historicalCentauriFighter(f.id))&&(f.faction===faction||fighterAllowedInHangar(ship,f))&&Number.isSafeInteger(f.ammunitionWeapon?.reloadRate)&&f.ammunitionWeapon.reloadRate>0).map(f=>[f.ammunitionWeapon.id,f.ammunitionWeapon])).values()];
}
export function fighterPurchase(ship,selection={},ammo={}, {preview=false,stagedAssault=false,stagedHistorical=false,historicalFighterYear,telepathSlots=[],firstOneEra='ancient',scenarioTelepaths=false}={}){
 if(hasFighterBombCarrier(ship)){
  // Shadow selection counts individual essence, never conventional flights.
  if(!selection||typeof selection!=='object'||Array.isArray(selection)||Object.entries(selection).some(([id,n])=>!isShadowFighter(id)||!Number.isSafeInteger(n)||n<0)||!ammo||Object.keys(ammo).length)throw new RangeError('Only purchased Shadow Medium Fighter essence is allowed');
  const count=Object.values(selection).reduce((n,x)=>n+x,0),p=fighterBombPurchaseCount(ship,count);
  if(count&&(!reviewedShadowFighterCarrier(ship)||fighterFlightData('shadow-medium-fighter-v2-2e-sf').selectable===false))throw new RangeError('Shadow fighter purchase requires an accepted carrier and fighter profile');
  return {...p,flights:fighterBombFlightSizes(count).map(n=>newFighterFlight('shadow-medium-fighter-v2-2e-sf',n))};
 }
 if(ship?.faction==='Earth Alliance'){
  if(!ammo||typeof ammo!=='object'||Array.isArray(ammo)||Object.keys(ammo).some(k=>!['loadedPerFighter','reserve','navigator','dummyPerFighter','yLoadedPerFighter','yReserve'].includes(k)))throw new RangeError('Invalid fighter ammunition selection');
 }
 const prepareMain=()=>{
 if(!ammo||typeof ammo!=='object'||Array.isArray(ammo)||Object.keys(ammo).some(k=>!['loadedPerFighter','reserve','reserves','navigatorFlights','rocketSacrificeFlights'].includes(k)))throw new RangeError('Invalid fighter ammunition selection');
 const loaded=ammo.loadedPerFighter,reserve=ammo.reserve??0,stocks=ammo.reserves??{},navs=ammo.navigatorFlights??{};
 const quantity=n=>Number.isSafeInteger(n)&&n>=0&&n<=10000;
 if((loaded!==undefined&&(!Number.isInteger(loaded)||loaded<0||loaded>4))||!quantity(reserve)||!stocks||typeof stocks!=='object'||Array.isArray(stocks)||!navs||typeof navs!=='object'||Array.isArray(navs))throw new RangeError('Invalid fighter ammunition quantity');
 const profiles=fighterReserveProfiles(ship,{stagedHistorical}),byId=new Map(profiles.map(p=>[p.id,p]));
 if(reserve&&!String(ship?.faction??'').includes('Centauri'))throw new RangeError('Legacy scalar reserve is Centauri only');
 if(reserve&&Object.hasOwn(stocks,LIGHT_BALLISTIC_TORPEDO.id))throw new RangeError('Duplicate ammunition reserve selection');
 let reservePoints=reserve*LIGHT_BALLISTIC_TORPEDO.points;
 for(const [id,n] of Object.entries(stocks)){const p=byId.get(id);if(!p||!quantity(n))throw new RangeError('Invalid ammunition reserve type or quantity');reservePoints+=n*p.points;}
 return (count,points,flights)=>{
  const counts={};let ammoPoints=reservePoints,navigatorPoints=0;
  for(const f of flights){
   const d=fighterFlightData(f.flightType),p=d.ammunitionWeapon,i=counts[d.id]??0;counts[d.id]=i+1;
   if(p){const load=loaded??Math.min(4,p.capacity);if(load>p.capacity)throw new RangeError('Fighter ammunition capacity exceeded');for(const x of f.fighters){x.ammunition={[p.id]:load};ammoPoints+=load*p.points;}}
   if(i<(navs[d.id]??0)){if(!d.optionalNavigator)throw new RangeError('No optional navigator for this fighter');for(const x of f.fighters){x.navigator=true;navigatorPoints+=d.optionalNavigator.combatPointsEach;}}
  }
  for(const [id,n] of Object.entries(navs)){if(!quantity(n)||![...FIGHTER_CATALOG,...(stagedHistorical?CENTAURI_HISTORICAL_CONFIGURATIONS:[])].some(d=>d.id===id&&d.optionalNavigator&&(d.selectable!==false||stagedHistorical&&historicalCentauriFighter(d.id)))||n>(counts[id]??0))throw new RangeError('Invalid navigator flight purchase');}
  return {count,points:points+ammoPoints+navigatorPoints,flights,...(reserve?{ammunitionReserve:reserve}:{}),...(Object.keys(stocks).length?{ammunitionReserves:{...stocks}}:{})};
 };
 };
 const finish=ship?.faction!=='Earth Alliance'?prepareMain():(count,points,flights)=>{
  if(!preview&&ship?.faction==='Earth Alliance')validateBadgerDeployment(flights.map(f=>({id:f.flightType,count:1})));
  const equipped=equipPurchasedFighterAmmunition({ship,flights,loadedPerFighter:ammo.loadedPerFighter,reserve:ammo.reserve??0,dummyPerFighter:ammo.dummyPerFighter??0,yLoadedPerFighter:ammo.yLoadedPerFighter,yReserve:ammo.yReserve??0,lookup:fighterFlightData});
  const navigatorPoints=purchaseFighterNavigators(equipped.flights,ammo.navigator,fighterFlightData);
  return {...equipped,count,points:points+equipped.points+navigatorPoints};
 };
 if(!selection||typeof selection!=='object'||Array.isArray(selection))throw new RangeError('Invalid fighter selection');
 if(stagedHistorical||!preview)validateHistoricalCentauriFighterYear(selection,historicalFighterYear);
 const capacity=ship?.hangar?.fighters||0;
 if(ship?.fixedFighterComplement){if(Object.keys(ammo.rocketSacrificeFlights??{}).length)throw new RangeError('Fixed complement cannot change rocket pods');const {id,count}=ship.fixedFighterComplement,data=fighterOptionsForCarrier(ship).find(x=>x.id===id);if(Object.values(selection).some(n=>n!==0)||!data||!Number.isInteger(count)||count<1||count>capacity)throw new RangeError('This vessel has a fixed fighter complement');const flights=Array.from({length:Math.ceil(count/6)},(_,i)=>newFighterFlight(id,Math.min(6,count-i*6)));return finish(count,count*data.combatPoints,flights);}
 let count=0,points=0,occupied=0;const flights=[];
 for(const [id,n] of Object.entries(selection)){
  const data=fighterOptionsForCarrier(ship,{stagedAssault,stagedHistorical}).find(x=>x.id===id);
  const boxes=data?data.fighterCount*fighterHangarBoxCost(data):0;
  if(!data||!Number.isSafeInteger(n)||n<0||n>Math.floor(capacity/boxes)||ship.hangar?.bays?.some(b=>b.fighterInstallation)&&n>fighterPurchaseLimit(ship,data,selection))throw new RangeError('Invalid fighter flight purchase');
  count+=n*data.fighterCount;occupied+=n*boxes;points+=n*(data.fighterCount===1?data.combatPoints:data.fullFlightCombatPoints);
  if(occupied>capacity)throw new RangeError('Fighter hangar capacity exceeded');
  for(let i=0;i<n;i++)flights.push(newFighterFlight(id,data.fighterCount));
 }
 if(!preview&&stagedHistorical)validateVariantCounts(Object.entries(selection).filter(([,n])=>n>0).map(([id,count])=>({record:fighterFlightData(id),count})));
 const result=finish(count,points,flights);
 result.flights=purchaseFighterRocketSacrifice(result.flights,ammo.rocketSacrificeFlights??{},fighterFlightData);
 if(!Array.isArray(telepathSlots)||telepathSlots.length&&!stagedAssault)throw new RangeError('Telepath purchases require a staged scenario');
 const bought=purchaseAssaultTelepaths(result.flights,telepathSlots,{era:firstOneEra,scenarioAuthorised:scenarioTelepaths,assaultId:'vorlon-assault-fighter-v2-2e-sf2'});
 const equipped=bought.points?{...result,flights:bought.flights,points:result.points+bought.points}:result;
 const resultWithBoxes=occupied===count?equipped:{...equipped,hangarBoxes:occupied};
 return assignRaiderRailFlights(ship,resultWithBoxes);
}
// A flight may occupy more than one physical Raider rail. Keep each resulting
// group attached to one rail so damage, escape and whole-rail loss stay local.
function assignRaiderRailFlights(ship,purchase){
 if(ship?.id!=='raider-strike-carrier-v3-2e-sf')return purchase;
 const rails=ship.hangar.bays.filter(b=>b.fighterInstallation?.startsWith('external-')).map(b=>({id:b.systemId,free:b.fighters}));
 const flights=[];
 for(const flight of purchase.flights){
  let offset=0;
  for(const rail of rails){
   if(offset===flight.fighters.length)break;
   const count=Math.min(rail.free,flight.fighters.length-offset);
   if(!count)continue;
   flights.push({...flight,hangarBayId:rail.id,fighters:flight.fighters.slice(offset,offset+count)});
   rail.free-=count;offset+=count;
  }
  if(offset!==flight.fighters.length)throw new RangeError('Raider external rails are full');
 }
 return {...purchase,flights};
}
export function validateFleetHangarAllocation(hull,fighters,flyers,boarding){
 if(!hasIndependentBays(hull))return null;
 const groups=fighters.flights.map((f,i)=>({id:'flight-'+i,...(f.hangarBayId?{bayId:f.hangarBayId}:{}),craft:f.fighters.map(x=>({id:'flight-'+i+':'+x.slot,kind:'fighter',flightType:f.flightType,fighterClass:fighterFlightData(f.flightType).class}))}));
 const add=(kind,count,podSlot)=>{for(let i=0;i<count;i++){const id=kind+'-'+(podSlot??'')+'-'+i;groups.push({id,craft:[{id,kind,podSlot}]});}};
 add('shuttle',(hull.hangar.shuttles??0)-boarding.shuttles);
 add('cargoFlyer',hull.hangar.cargoFlyers??0);
 add('assaultShuttle',flyers.count);
 for(const slot of ['shuttles','fighters','assault','dedicated'])add('pod',boarding[slot]??0,slot);
 return allocateHangarGroups(hull,hangarBayDefinitions(hull),groups);
}
export function fleetEntryPoints(entry){const {hull:ship,points:conversionPoints}=configureCarrierHangar(getBuiltinShip(entry.catalogId),entry.hangarConversions??{});if(!ship&&typeof entry.catalogId==='string'&&entry.catalogId.includes('-enh-r'))throw new RangeError('Invalid Shadow enhancement');if(isShadowOutpost(ship)&&ship.combatPoints===null)throw new RangeError('Choose a scenario combat-point value for the Outpost');const f=fighterPurchase(ship,entry.fighterFlights??{},entry.fighterAmmo??{},{preview:true,historicalFighterYear:entry.historicalFighterYear}),c=combatFlyerPurchase(ship,entry.combatFlyers??0),b=boardingPurchase(ship,entry.boarding??{},fighterComplementBoxes(f.flights),c.count);return (ship?churioBonusPoints(ship,churioBonuses(entry.catalogId,entry.churioBonuses)):0)+conversionPoints+f.points+c.points+b.points+purchaseShipMissiles(ship,entry.missileLoadout??{}).points+purchaseBlastAmmo(ship,entry.blastLoadout??{}).points;}
// Source SCS: Limited Deployment (33%), except in IA service.
// The SCS does not state a denominator. Use the Compendium's count-based
// one-in-three convention (round up, including the first limited vessel).
export const FLEET_SERVICES=['standard','interstellar-alliance'];
export function fleetDeploymentLimits(entries,members,lookup=getBuiltinShip,{autonomousOwners=[]}={}){
 validateAsturiasDeployment(entries,lookup);
 validateHistoricalCentauriFleetYear(entries);
 for(const m of members){
  const fleet=entries.filter(x=>x.ownerId===m.user_id),services=new Set(fleet.map(x=>x.fleetService??'standard'));
  if(!fleet.length&&autonomousOwners.includes(m.user_id))continue;
  if(services.size!==1||!FLEET_SERVICES.includes([...services][0]))throw new RangeError('Choose one valid service for the entire fleet');
  const service=[...services][0],hulls=fleet.map(x=>asturiasDeploymentRecord(reviewedShadowDeploymentHull(reviewedVorlonDeploymentHull(lookup(x.catalogId))),x.asturiasScenarioYear));
  const era=fleetFirstOneEra(fleet);validateVorlonFighterDeployment(fleet,era);for(const h of hulls)validateShadowEra(h,era);
  if(service==='interstellar-alliance'&&!hulls.some(h=>h?.limitedDeploymentException==='Interstellar Alliance service'))throw new RangeError('IA service requires a ship with the reviewed IA service exception');
  // Compendium Special Deployment: rare variants are one per nine of the
  // named parent hull family. Round up as for existing limited deployment,
  // so a single rare ship can be selected for a standalone test battle.
  validateVariantCounts(hulls.map(h=>({record:h,count:1})),parent=>lookup(parent)?.name??deploymentFamily(parent)?.name??parent);
  const group=h=>h.limitedDeploymentFamily??h.id;
  // Families may have nested limits: ordinary Kendari 33%, upgraded 10%.
  // Preserve the existing round-up convention, count stricter variants within
  // the broader family cap, and check the stricter subset independently.
  // Neither threshold may depend on purchase order.
  const restricted=hulls.filter(x=>x?.limitedDeploymentPercent!=null&&!(service==='interstellar-alliance'&&x.limitedDeploymentException==='Interstellar Alliance service'));
  const groups=new Map();
  for(const h of restricted){
   const limit=h.limitedDeploymentPercent;
   if(!Number.isInteger(limit)||limit<=0||limit>100)throw new RangeError('Invalid reviewed deployment percentage');
   if(!groups.has(group(h)))groups.set(group(h),[]);
   groups.get(group(h)).push(h);
  }
  for(const family of groups.values())for(const limit of [...new Set(family.map(h=>h.limitedDeploymentPercent))].sort((a,b)=>a-b)){
   const count=family.filter(h=>h.limitedDeploymentPercent<=limit).length;
   const monitor=family.some(h=>h.id==='tfs-system-monitor-v2-2e-sf2');
   // Approved TFS interpretation: one per three faction vessels, rounded up.
   // Preserve existing deployment conventions for other reviewed families.
   const maximum=monitor&&limit===33?Math.ceil(hulls.filter(h=>h?.faction==='Tirrith Free State'&&!['fighter','shuttle','satellite','base','starbase'].includes(h.class)).length/3):Math.ceil(fleet.length*limit/100);
   const h=family.find(x=>x.limitedDeploymentPercent===limit);
   if(count>maximum)throw new RangeError(h.name+' Limited Deployment ('+limit+'%): '+count+' selected, maximum '+maximum+' in this fleet');
  }
 }
 return true;
}
// Performance-tested maximum: 17 per side, circular presets use batches as needed.
export const MAX_FLEET_SHIPS=17,MAX_BATTLE_SHIPS=2*MAX_FLEET_SHIPS;
export const DEPLOYMENT_MODES=['free','meeting'];
// A Blue Dwarf purchase contains four independently operated LCVs.
// Keep the existing reviewed per-vessel CP and all individual combat state.
export const BLUE_DWARF_ID='minbari-blue-dwarf-v1-4-r1';
export function fleetPurchaseGroupSize(catalogId){return catalogId===BLUE_DWARF_ID?4:1;}
// Variable LCV purchases expand into independently deployed and damaged ships.
export function lcvPurchaseLimit(hull){
 return hull?.class==='light_combat'&&hull.id!==BLUE_DWARF_ID&&!hull.uniqueVessel?4:1;
}
export function addFleetSelection(entries,options,quantity=1){
 const hull=getBuiltinShip(options.catalogId),limit=lcvPurchaseLimit(hull);
 if(!Number.isSafeInteger(quantity)||quantity<1||quantity>limit)throw new RangeError('Invalid light combat vessel quantity');
 let result=entries;
 for(let i=0;i<quantity;i++)result=addFleetPurchase(result,options);
 return result;
}
// Adjacent identical LCVs are presented as one purchase slot, in groups of four.
// Each vessel retains its own deployment, systems and cost.
export function lcvSlot(entries,index){
 const entry=entries[index];
 if(!entry||lcvPurchaseLimit(getBuiltinShip(entry.catalogId))===1)return null;
 const same=i=>entries[i]?.ownerId===entry.ownerId&&entries[i]?.catalogId===entry.catalogId;
 let start=index;while(start>0&&same(start-1))start--;
 start+=Math.floor((index-start)/4)*4;
 let count=1;while(count<4&&same(start+count))count++;
 return {start,count};
}
export function resizeLcvSlot(entries,index,quantity,{side,mapPreset,mode}){
 const slot=lcvSlot(entries,index);
 if(!slot||!Number.isSafeInteger(quantity)||quantity<1||quantity>4)throw new RangeError('Invalid light combat vessel slot');
 const entry=entries[slot.start];
 if(entries.filter(x=>x.ownerId===entry.ownerId).length-slot.count+quantity>MAX_FLEET_SHIPS)throw new RangeError('Fleet ship limit exceeded');
 if(quantity<=slot.count)return entries.filter((_,i)=>i<slot.start+quantity||i>=slot.start+slot.count);
 const expanded=addFleetSelection(entries,{ownerId:entry.ownerId,catalogId:entry.catalogId,side,mapPreset,mode,fleetService:entry.fleetService,firstOneEra:entry.firstOneEra},quantity-slot.count);
 const added=expanded.slice(entries.length);
 return [...entries.slice(0,slot.start+slot.count),...added,...entries.slice(slot.start+slot.count)];
}
export function playerShipNumber(entries,index){
 if(!entries[index])throw new RangeError('Unknown fleet ship');
 return entries.slice(0,index+1).filter(x=>x.ownerId===entries[index].ownerId).length;
}

export function validateFleetPurchaseGroups(entries,members){
 for(const m of members){
  const count=entries.filter(x=>x.ownerId===m.user_id&&x.catalogId===BLUE_DWARF_ID).length;
  if(count%fleetPurchaseGroupSize(BLUE_DWARF_ID)!==0)throw new RangeError('Blue Dwarfs must be purchased in groups of four per fleet');
 }
 return true;
}
export function addFleetPurchase(entries,{ownerId,catalogId,side,mapPreset,mode,fleetService,firstOneEra,combatFlyers}){
 const count=fleetPurchaseGroupSize(catalogId),existing=entries.filter(x=>x.ownerId===ownerId).length;
 if(existing+count>MAX_FLEET_SHIPS)throw new RangeError('Fleet ship limit exceeded');
 return [...entries,...Array.from({length:count},(_,i)=>({ownerId,catalogId,fighterFlights:catalogId==='civilian-freedom-station-2258'&&Object.keys(FREEDOM_DEFAULT_FIGHTERS).every(id=>fighterFlightData(id).selectable!==false)?{...FREEDOM_DEFAULT_FIGHTERS}:{},...(catalogId==='civilian-freedom-station-2258'?{baseRotation:'clockwise'}:{}),...(fleetService?{fleetService}:{}),...(firstOneEra?{firstOneEra}:{}),...(isAsturiasId(catalogId)&&entries.find(e=>isAsturiasId(e.catalogId))?.asturiasScenarioYear!==undefined?{asturiasScenarioYear:entries.find(e=>isAsturiasId(e.catalogId)).asturiasScenarioYear}:{}),...(combatFlyers!==undefined?{combatFlyers}:{}),...defaultFleetPosition(side,existing+i,mapPreset,mode),...(mapPreset==='tirrith_system'&&catalogId==='civilian-freedom-station-2258'?{...tirrithStationHex(),speed:0,facing:0}:{})}))];
}
export function removeFleetPurchase(entries,index){
 const entry=entries[index];if(!entry)return entries;
 const size=fleetPurchaseGroupSize(entry.catalogId);
 if(size===1)return entries.filter((_,i)=>i!==index);
 const siblings=entries.map((x,i)=>x.ownerId===entry.ownerId&&x.catalogId===entry.catalogId?i:-1).filter(i=>i!==-1);
 const start=Math.floor(siblings.indexOf(index)/size)*size;
 const removed=new Set(siblings.slice(start,start+size));
 return entries.filter((_,i)=>!removed.has(i));
}
export function fleetTotals(entries,members){return members.map(m=>({ownerId:m.user_id,ships:entries.filter(x=>x.ownerId===m.user_id).map(x=>({...x,points:fleetEntryPoints(x)})),points:entries.filter(x=>x.ownerId===m.user_id).reduce((n,x)=>n+fleetEntryPoints(x),0)}));}
export function validateFleet(entries,members,mapPreset,mode='free',{ownerId=null,allowPrivateCSS=false,allowOutpostScenario=false,battleYear=null,autonomousOwners=[],forceFactions={}}={}){

 const selected=ownerId===null?members:members.filter(m=>m.user_id===ownerId);
 if(!DEPLOYMENT_MODES.includes(mode)||!Array.isArray(entries)||entries.length<(ownerId===null&&mode==='free'&&autonomousOwners.length?1:ownerId===null?2:1)||entries.length>(ownerId===null?MAX_BATTLE_SHIPS:MAX_FLEET_SHIPS)||!validParticipantCount(members)||selected.length!==(ownerId===null?members.length:1)||members.length>2&&(mode!=='free'||ownerId!==null||autonomousOwners.length>0))throw new RangeError('Choose a deployment mode and 1–17 ships per fleet');
 entries=entries.map(x=>dateFleetEntry(x,battleYear,{isAsturias:isAsturiasId,hasHistoricalFighters:hasHistoricalCentauriFighters}));
 if(entries.some(x=>x.vesselName!==undefined&&(typeof x.vesselName!=='string'||!x.vesselName.trim()||x.vesselName.length>60||/[\x00-\x1f\x7f]/.test(x.vesselName))))throw new RangeError('Invalid vessel name');
 validateFleetBattleYear(entries,battleYear,{shipLookup:getBuiltinShip,fighterLookup:id=>FIGHTER_CATALOG.find(f=>f.id===id)});
 const map=MAP_PRESETS[mapPreset];if(!map)throw new RangeError('Unknown map');
 for(const m of selected){const n=entries.filter(x=>x.ownerId===m.user_id).length;if((n<1&&!(ownerId===null&&mode==='free'&&autonomousOwners.includes(m.user_id)))||n>MAX_FLEET_SHIPS)throw new RangeError('Each player needs 1–17 ships or an approved autonomous fighter force');}
 const unique=new Set();
 for(const x of entries){churioBonuses(x.catalogId,x.churioBonuses);const ship=configureCarrierHangar(getBuiltinShip(x.catalogId),x.hangarConversions??{}).hull;if(ship?.uniqueVessel&&!isAsturiasId(ship.id)){if(unique.has(ship.id))throw new RangeError('Unique vessel may only be selected once per battle');unique.add(ship.id);}if((!(mapPreset==='tirrith_system'&&ship?.id==='civilian-freedom-station-2258')&&(!ship?.selectable||!ship.automaticCombatReady))||!selected.some(m=>m.user_id===x.ownerId))throw new RangeError('Choose a verified ship and a battle player');
  if(ship.chameleonSensors!==undefined&&!allowPrivateCSS||Object.hasOwn(x,'chameleonDisguiseHullId')||Object.hasOwn(x,'chameleonDefenderPreferences')||Object.hasOwn(x,'chameleon'))throw new RangeError('Chameleon Sensors require complete private multiplayer integration');
  if(isShadowOutpost(ship)&&(!allowOutpostScenario||ownerId!==null||mode!=='free'||outpostScenarioValuation(ship.id)!==ship.combatPoints||!Number.isSafeInteger(ship.combatPoints)||ship.combatPoints<0||(x.speed??0)!==0))throw new RangeError('Regeneration Outpost requires explicit scenario valuation and stationary free deployment');
  if(mapPreset==='tirrith_system'&&ship.id==='civilian-freedom-station-2258'&&(x.q!==tirrithStationHex().q||x.r!==tirrithStationHex().r||(x.speed??0)!==0))throw new RangeError('Freedom Station must occupy its fixed Tirrith hex at speed zero');
  validateBaseDeployment(ship,x.speed??0,x.baseRotation??defaultBaseRotation(ship));
  validateSatelliteDeployment(ship,x.speed??0,x.satelliteControl,forceFactions[x.ownerId]??null);
  purchaseShipMissiles(ship,x.missileLoadout??{});
  purchaseBlastAmmo(ship,x.blastLoadout??{});
  const f=fighterPurchase(ship,x.fighterFlights??{},x.fighterAmmo??{},{historicalFighterYear:x.historicalFighterYear}),c=combatFlyerPurchase(ship,x.combatFlyers??0);const boarding=boardingPurchase(ship,x.boarding??{},fighterComplementBoxes(f.flights),c.count);validateFleetHangarAllocation(ship,f,c,boarding);
  if(![x.q,x.r,x.facing,x.speed??0].every(Number.isInteger)||!boardContains(map,x)||x.facing<0||x.facing>5||Math.abs(x.speed??0)>10)throw new RangeError('Choose a starting hex, facing and speed from −10 to 10');
  if(mode==='meeting'){const side=members.findIndex(m=>m.user_id===x.ownerId);if(x.r-boardRowStart(map,x.q)!==(side===0?0:map.rows-1)||(x.speed??0)<0)throw new RangeError('Meeting Engagement deploys on opposing top and bottom edges, at speeds 0–10');}
 }
 fleetDeploymentLimits(entries,selected,getBuiltinShip,{autonomousOwners});
 for(const m of selected){const flights=entries.filter(x=>x.ownerId===m.user_id).flatMap(x=>{const h=getBuiltinShip(x.catalogId);if(h?.faction!=='Earth Alliance')return [];return h.fixedFighterComplement?[{id:h.fixedFighterComplement.id,count:Math.ceil(h.fixedFighterComplement.count/6)}]:Object.entries(x.fighterFlights??{}).map(([id,count])=>({id,count}));});validateBadgerDeployment(flights);}
 // Count each purchased flight; shared family cap applies to rare and uncommon variants.
 for(const m of selected){const counts=entries.filter(x=>x.ownerId===m.user_id).flatMap(x=>Object.entries(x.fighterFlights??{}).filter(([,n])=>n>0).map(([id,count])=>({record:FIGHTER_CATALOG.find(f=>f.id===id),count})));validateVariantCounts(counts,id=>FIGHTER_CATALOG.find(f=>f.id===id)?.name??id);}
 if(mode==='meeting')for(const a of entries.filter(x=>x.ownerId===members[0].user_id))for(const b of entries.filter(x=>x.ownerId===members[1].user_id))if(hexDistance(a,b)<30)throw new RangeError('Meeting Engagement fleets must start at least 30 hexes apart');
 validateChurioDamageSlots(entries);
 return entries.map(x=>({...x,...(x.fleetService==='interstellar-alliance'?{fleetService:x.fleetService}:{}),speed:x.speed??0,fighterFlights:{...x.fighterFlights},...(combatFlyerCapacity(configureCarrierHangar(getBuiltinShip(x.catalogId),x.hangarConversions??{}).hull)?{combatFlyers:x.combatFlyers??0}:{})}));
}
export function defaultFleetPosition(side,index,mapPreset,mode){const m=MAP_PRESETS[mapPreset];if(mode==='free'&&side>=2)return {...boardHexAt(m,Math.min(m.columns-1,2+index%Math.max(1,m.columns-4)),side===2?Math.min(2,m.rows-1):Math.max(0,m.rows-3)),facing:side===2?2:5,speed:0};return mode==='meeting'?{...boardHexAt(m,Math.max(0,Math.min(m.columns-1,side===0?index:m.columns-1-index)),side===0?0:m.rows-1),facing:side===0?2:5,speed:0}:{...boardHexAt(m,Math.min(m.columns-1,side===0?3:15),Math.min(m.rows-1,10+index*2)),facing:side===0?0:3,speed:0};}

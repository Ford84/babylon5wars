import {purchaseShipMissiles} from './ship-missile-technology.mjs';
import {validateBadgerDeployment} from './earth-fleet-restrictions.mjs';
import {deploymentFamily} from './deployment-families.mjs';
import {hasIndependentBays,hangarBayDefinitions,allocateHangarGroups,configureCarrierHangar} from './hangar-bays.mjs';
import {fighterFlightData} from './fighter-catalog.mjs';
import {validateVariantCounts} from './variant-deployment.mjs';
import {purchaseFighterNavigators} from './fighter-navigators.mjs';
import {equipPurchasedFighterAmmunition} from './fighter-ammunition.mjs';
import {boardingPurchase} from './breaching-pod-rules.mjs';
import {combatFlyerPurchase,combatFlyerCapacity} from './flyer-shuttle.mjs';
export {combatFlyerCapacity,combatFlyerPurchase};
import {getBuiltinShip} from './ship-catalog.mjs';
import {MAP_PRESETS,boardContains,boardHexAt,boardRowStart} from './battle-setup.mjs';
import {hexDistance} from './phases.mjs';
import {newFighterFlight} from './centauri-combat-data.mjs';
import {FIGHTER_CATALOG,fighterOptionsForCarrier} from './fighter-catalog.mjs';
export {fighterOptionsForCarrier};
export const FIGHTER_PURCHASE_OPTIONS=FIGHTER_CATALOG;
export function fighterPurchase(ship,selection={},ammo={}, {preview=false}={}){
 if(!ammo||typeof ammo!=='object'||Array.isArray(ammo)||Object.keys(ammo).some(k=>!['loadedPerFighter','reserve','navigator','dummyPerFighter','yLoadedPerFighter','yReserve'].includes(k)))throw new RangeError('Invalid fighter ammunition selection');
 const finish=(count,points,flights)=>{
  if(!preview&&ship?.faction==='Earth Alliance')validateBadgerDeployment(flights.map(f=>({id:f.flightType,count:1})));
  const equipped=equipPurchasedFighterAmmunition({ship,flights,loadedPerFighter:ammo.loadedPerFighter,reserve:ammo.reserve??0,dummyPerFighter:ammo.dummyPerFighter??0,yLoadedPerFighter:ammo.yLoadedPerFighter,yReserve:ammo.yReserve??0,lookup:fighterFlightData});
  const navigatorPoints=purchaseFighterNavigators(equipped.flights,ammo.navigator,fighterFlightData);
  return {...equipped,count,points:points+equipped.points+navigatorPoints};
 };
 if(!selection||typeof selection!=='object'||Array.isArray(selection))throw new RangeError('Invalid fighter selection');
 const capacity=ship?.hangar?.fighters||0;
 if(ship?.fixedFighterComplement){const {id,count}=ship.fixedFighterComplement,data=fighterOptionsForCarrier(ship).find(x=>x.id===id);if(Object.values(selection).some(n=>n!==0)||!data||!Number.isInteger(count)||count<1||count>capacity)throw new RangeError('This vessel has a fixed fighter complement');const flights=Array.from({length:Math.ceil(count/6)},(_,i)=>newFighterFlight(id,Math.min(6,count-i*6)));return finish(count,count*data.combatPoints,flights);}
 let count=0,points=0;const flights=[];
 for(const [id,n] of Object.entries(selection)){
  const data=fighterOptionsForCarrier(ship).find(x=>x.id===id);
  if(!data||!Number.isInteger(n)||n<0||n>Math.floor(capacity/6))throw new RangeError('Invalid fighter flight purchase');
  count+=n*6;points+=n*data.fullFlightCombatPoints;
  if(count>capacity)throw new RangeError('Fighter hangar capacity exceeded');
  for(let i=0;i<n;i++)flights.push(newFighterFlight(id));
 }
 return finish(count,points,flights);
}
export function validateFleetHangarAllocation(hull,fighters,flyers,boarding){
 if(!hasIndependentBays(hull))return null;
 const groups=fighters.flights.map((f,i)=>({id:'flight-'+i,craft:f.fighters.map(x=>({id:'flight-'+i+':'+x.slot,kind:'fighter',flightType:f.flightType,fighterClass:fighterFlightData(f.flightType).class}))}));
 const add=(kind,count,podSlot)=>{for(let i=0;i<count;i++){const id=kind+'-'+(podSlot??'')+'-'+i;groups.push({id,craft:[{id,kind,podSlot}]});}};
 add('shuttle',(hull.hangar.shuttles??0)-boarding.shuttles);
 add('assaultShuttle',flyers.count);
 for(const slot of ['shuttles','fighters','assault','dedicated'])add('pod',boarding[slot]??0,slot);
 return allocateHangarGroups(hull,hangarBayDefinitions(hull),groups);
}
export function fleetEntryPoints(entry){const {hull:ship,points:conversionPoints}=configureCarrierHangar(getBuiltinShip(entry.catalogId),entry.hangarConversions??{});const f=fighterPurchase(ship,entry.fighterFlights??{},entry.fighterAmmo??{},{preview:true}),c=combatFlyerPurchase(ship,entry.combatFlyers??0),b=boardingPurchase(ship,entry.boarding??{},f.count,c.count);return (ship?.combatPoints||0)+conversionPoints+f.points+c.points+b.points+purchaseShipMissiles(ship,entry.missileLoadout??{}).points;}
// Source SCS: Limited Deployment (33%), except in IA service.
// The SCS does not state a denominator. Use the Compendium's count-based
// one-in-three convention (round up, including the first limited vessel).
export const FLEET_SERVICES=['standard','interstellar-alliance'];
export function fleetDeploymentLimits(entries,members,lookup=getBuiltinShip){
 for(const m of members){
  const fleet=entries.filter(x=>x.ownerId===m.user_id),services=new Set(fleet.map(x=>x.fleetService??'standard'));
  if(services.size!==1||!FLEET_SERVICES.includes([...services][0]))throw new RangeError('Choose one valid service for the entire fleet');
  const service=[...services][0],hulls=fleet.map(x=>lookup(x.catalogId));
  if(service==='interstellar-alliance'&&!hulls.some(h=>h?.limitedDeploymentException==='Interstellar Alliance service'))throw new RangeError('IA service requires a ship with the reviewed IA service exception');
  // Compendium Special Deployment: rare variants are one per nine of the
  // named parent hull family. Round up as for existing limited deployment,
  // so a single rare ship can be selected for a standalone test battle.
  validateVariantCounts(hulls.map(h=>({record:h,count:1})),parent=>lookup(parent)?.name??deploymentFamily(parent)?.name??parent);
  const group=h=>h.limitedDeploymentFamily??h.id;
  for(const h of new Map(hulls.filter(x=>x?.limitedDeploymentPercent!=null).map(x=>[group(x),x])).values()){
   const limit=h.limitedDeploymentPercent;
   if(!Number.isInteger(limit)||limit<=0||limit>100)throw new RangeError('Invalid reviewed deployment percentage');
   if(service==='interstellar-alliance'&&h.limitedDeploymentException==='Interstellar Alliance service')continue;
   const count=hulls.filter(x=>x&&x.limitedDeploymentPercent!=null&&group(x)===group(h)).length,maximum=Math.ceil(fleet.length*limit/100);
   if(count>maximum)throw new RangeError(h.name+' Limited Deployment ('+limit+'%): '+count+' selected, maximum '+maximum+' in this fleet');
  }
 }
 return true;
}
// Performance-tested maximum: 17 per side, circular presets use batches as needed.
export const MAX_FLEET_SHIPS=17,MAX_BATTLE_SHIPS=2*MAX_FLEET_SHIPS;
export const DEPLOYMENT_MODES=['free','meeting'];
export function fleetTotals(entries,members){return members.map(m=>({ownerId:m.user_id,ships:entries.filter(x=>x.ownerId===m.user_id).map(x=>({...x,points:fleetEntryPoints(x)})),points:entries.filter(x=>x.ownerId===m.user_id).reduce((n,x)=>n+fleetEntryPoints(x),0)}));}
export function validateFleet(entries,members,mapPreset,mode='free'){
 if(!DEPLOYMENT_MODES.includes(mode)||!Array.isArray(entries)||entries.length<2||entries.length>MAX_BATTLE_SHIPS||members.length!==2)throw new RangeError('Choose a deployment mode and 1–17 ships per fleet');
 const map=MAP_PRESETS[mapPreset];if(!map)throw new RangeError('Unknown map');
 for(const m of members){const n=entries.filter(x=>x.ownerId===m.user_id).length;if(n<1||n>MAX_FLEET_SHIPS)throw new RangeError('Each player needs 1–17 ships');}
 const unique=new Set();
 for(const x of entries){const ship=configureCarrierHangar(getBuiltinShip(x.catalogId),x.hangarConversions??{}).hull;if(ship?.uniqueVessel){if(unique.has(ship.id))throw new RangeError('Unique vessel may only be selected once per battle');unique.add(ship.id);}if(!ship?.selectable||!ship.automaticCombatReady||!members.some(m=>m.user_id===x.ownerId))throw new RangeError('Choose a verified ship and a battle player');
  purchaseShipMissiles(ship,x.missileLoadout??{});
  const f=fighterPurchase(ship,x.fighterFlights??{},x.fighterAmmo??{}),c=combatFlyerPurchase(ship,x.combatFlyers??0);const boarding=boardingPurchase(ship,x.boarding??{},f.count,c.count);validateFleetHangarAllocation(ship,f,c,boarding);
  if(![x.q,x.r,x.facing,x.speed??0].every(Number.isInteger)||!boardContains(map,x)||x.facing<0||x.facing>5||Math.abs(x.speed??0)>10)throw new RangeError('Choose a starting hex, facing and speed from −10 to 10');
  if(mode==='meeting'){const side=members.findIndex(m=>m.user_id===x.ownerId);if(x.r-boardRowStart(map,x.q)!==(side===0?0:map.rows-1)||(x.speed??0)<0)throw new RangeError('Meeting Engagement deploys on opposing top and bottom edges, at speeds 0–10');}
 }
 fleetDeploymentLimits(entries,members);
 for(const m of members){const flights=entries.filter(x=>x.ownerId===m.user_id).flatMap(x=>{const h=getBuiltinShip(x.catalogId);if(h?.faction!=='Earth Alliance')return [];return h.fixedFighterComplement?[{id:h.fixedFighterComplement.id,count:Math.ceil(h.fixedFighterComplement.count/6)}]:Object.entries(x.fighterFlights??{}).map(([id,count])=>({id,count}));});validateBadgerDeployment(flights);}
 // Count each purchased flight; shared family cap applies to rare and uncommon variants.
 for(const m of members){const counts=entries.filter(x=>x.ownerId===m.user_id).flatMap(x=>Object.entries(x.fighterFlights??{}).filter(([,n])=>n>0).map(([id,count])=>({record:FIGHTER_CATALOG.find(f=>f.id===id),count})));validateVariantCounts(counts,id=>FIGHTER_CATALOG.find(f=>f.id===id)?.name??id);}
 if(mode==='meeting')for(const a of entries.filter(x=>x.ownerId===members[0].user_id))for(const b of entries.filter(x=>x.ownerId===members[1].user_id))if(hexDistance(a,b)<30)throw new RangeError('Meeting Engagement fleets must start at least 30 hexes apart');
 return entries.map(x=>({...x,...(x.fleetService==='interstellar-alliance'?{fleetService:x.fleetService}:{}),speed:x.speed??0,fighterFlights:{...x.fighterFlights},...(combatFlyerCapacity(configureCarrierHangar(getBuiltinShip(x.catalogId),x.hangarConversions??{}).hull)?{combatFlyers:x.combatFlyers??0}:{})}));
}
export function defaultFleetPosition(side,index,mapPreset,mode){const m=MAP_PRESETS[mapPreset];return mode==='meeting'?{...boardHexAt(m,Math.max(0,Math.min(m.columns-1,side===0?index:m.columns-1-index)),side===0?0:m.rows-1),facing:side===0?2:5,speed:0}:{...boardHexAt(m,Math.min(m.columns-1,side===0?3:15),Math.min(m.rows-1,10+index*2)),facing:side===0?0:3,speed:0};}

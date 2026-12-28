import {newCondition} from './ship-condition.mjs';
import {MAP_PRESETS,boardHexAt,boardContains} from './battle-setup.mjs';
import {hexWorld} from './map-camera.mjs';
import {tirrithStationHex,tirrithGateHex,tirrithHexDistance,TIRRITH_INSTALLATION_DISTANCE} from './tirrith-layout.mjs';
export {TIRRITH_INSTALLATION_DISTANCE};
export function tirrithInstallations(map=MAP_PRESETS.tirrith_system){
 if(map.columns!==140||map.rows!==80||map.shape!=='rectangular')return [];
 const station=tirrithStationHex();
 const gate=tirrithGateHex();
 if(!boardContains(map,station)||!boardContains(map,gate))throw new Error('Tirrith installation outside board');
 if(tirrithHexDistance(station,gate)!==TIRRITH_INSTALLATION_DISTANCE)throw new Error('Tirrith installation distance must be 116 hexes');
 return [
  {id:'tirrith-freedom-station',label:'Freedom Station',kind:'station',hex:station,shipClassId:'civilian-freedom-station-2258',modelUrl:'/models/freedom-station.glb',diameter:30,yaw:0},
  {id:'tirrith-jump-gate',label:'Jump Gate',kind:'jump-gate',hex:gate,modelUrl:'/models/jumpgate.glb',diameter:24,pitch:Math.PI/2,yaw:Math.PI/2}
 ];
}

export function tirrithInstallationVisuals(map){
 return tirrithInstallations(map).map(o=>({...o,...hexWorld(o.hex.q,o.hex.r),model:{id:o.id,format:'glb',url:o.modelUrl}}));
}

export const FREEDOM_STATION_HULL='civilian-freedom-station-2258';
export function validateTirrithStationRows(rows,mapPreset){
 if(mapPreset!=='tirrith_system')return;
 const stations=rows.filter(row=>{
  const trial=typeof row.private_state_json==='string'?JSON.parse(row.private_state_json).trial:row.private_state?.trial;
  return trial?.libraryId===FREEDOM_STATION_HULL;
 });
 if(stations.length!==1)throw RangeError('Tirrith requires exactly one Freedom Station');
 const anchor=tirrithInstallations()[0].hex;
 for(const row of stations){
  if(row.q!==anchor.q||row.r!==anchor.r||(row.speed??0)!==0)throw RangeError('Freedom Station must occupy its fixed Tirrith hex at speed zero');
 }
}

/** Scenario-authorised installation, not a fleet purchase. No implicit owner. */
export function registerTirrithStation(rows,players,mapPreset,configuration,hull){
 if(configuration==null){if(mapPreset==='tirrith_system')throw RangeError('Assign Freedom Station to a player or AI before starting');return rows;}
 if(mapPreset!=='tirrith_system')throw RangeError('Freedom Station installation requires Tirrith');
 if(!players.some(p=>p.user_id===configuration.ownerId))throw RangeError('Freedom Station requires an explicit participant owner');
 if(hull?.id!==FREEDOM_STATION_HULL)throw RangeError('Missing Freedom Station 2258 SCS');
 if(rows.some(r=>r.id==='tirrith-freedom-station'))throw RangeError('Duplicate Freedom Station installation');
 const anchor=tirrithInstallations()[0].hex;
 if(rows.some(r=>r.q===anchor.q&&r.r===anchor.r))throw RangeError('Freedom Station deployment hex is occupied');
 const row={id:'tirrith-freedom-station',owner_id:configuration.ownerId,label:'Freedom Station',...anchor,facing:0,speed:0,private_state:{trial:{id:'tirrith-freedom-station',ownerId:configuration.ownerId,libraryId:hull.id,shipDataRevision:hull.dataRevision,...anchor,facing:0,speed:0,baseRotation:'clockwise',fleetService:rows.find(r=>r.owner_id===configuration.ownerId)?.private_state?.trial?.fleetService??'standard',fighterFlights:configuration.fighterFlights??{},fighterAmmo:configuration.fighterAmmo??{},hangarConversions:configuration.hangarConversions??{},boarding:configuration.boarding??{},blastLoadout:configuration.blastLoadout??{}}}};
 const result=[...rows,row];validateTirrithStationRows(result,mapPreset);return result;
}

export function tirrithGatePoint(mapPreset){
 if(mapPreset!=='tirrith_system')return null;
 const gate=tirrithInstallations()[1];
 return {id:gate.id,kind:'jump-point',fixedGate:true,libraryId:'civilian-fixed-jump-gate',condition:newCondition('civilian-fixed-jump-gate'),label:gate.label,...gate.hex,facing:3,readyTurn:1,status:'closed',sourceEnvironment:'normal-space',endpointEnvironment:'normal-space',destinationEnvironment:'hyperspace',vortexRole:'entry'};
}

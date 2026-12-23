import {MAP_PRESETS,boardHexAt,boardContains} from './battle-setup.mjs';
import {hexWorld} from './map-camera.mjs';
export const TIRRITH_INSTALLATION_DISTANCE=116;
export function tirrithInstallations(map=MAP_PRESETS.tirrith_system){
 if(map.columns!==140||map.rows!==80||map.shape!=='rectangular')return [];
 const station=boardHexAt(map,11,39);
 const gate={q:station.q+116,r:station.r-58};
 if(!boardContains(map,station)||!boardContains(map,gate))throw new Error('Tirrith installation outside board');
 return [
  {id:'tirrith-freedom-station',label:'Freedom Station',kind:'station',hex:station,shipClassId:'civilian-freedom-station-2258',modelUrl:'/models/freedom-station.glb',diameter:42,yaw:0},
  {id:'tirrith-jump-gate',label:'Jump Gate',kind:'jump-gate',hex:gate,modelUrl:'/models/jumpgate.glb',diameter:24,yaw:Math.PI/2}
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
 if(stations.length>1)throw RangeError('Tirrith has only one Freedom Station');
 const anchor=tirrithInstallations()[0].hex;
 for(const row of stations){
  if(row.q!==anchor.q||row.r!==anchor.r||(row.speed??0)!==0)throw RangeError('Freedom Station must occupy its fixed Tirrith hex at speed zero');
 }
}

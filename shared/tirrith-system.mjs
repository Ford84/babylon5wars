import {MAP_PRESETS,boardHexAt,boardContains} from './battle-setup.mjs';
export const TIRRITH_INSTALLATION_DISTANCE=116;
export function tirrithInstallations(map=MAP_PRESETS.tirrith_system){
 if(map.columns!==140||map.rows!==80||map.shape!=='rectangular')return [];
 const station=boardHexAt(map,11,39);
 const gate={q:station.q+116,r:station.r-58};
 if(!boardContains(map,station)||!boardContains(map,gate))throw new Error('Tirrith installation outside board');
 return [
  {id:'tirrith-freedom-station',label:'Freedom Station',kind:'station',hex:station,shipClassId:'civilian-freedom-station-2258',modelUrl:'/models/freedom-station.glb'},
  {id:'tirrith-jump-gate',label:'Jump Gate',kind:'jump-gate',hex:gate,modelUrl:'/models/jumpgate.glb'}
 ];
}

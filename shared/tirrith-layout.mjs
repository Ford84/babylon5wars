import {MAP_PRESETS,boardHexAt} from './battle-setup.mjs';

// The RPG gives 700 miles between the station and gate. The scenario uses
// 116 hexes (about six miles per hex); the lunar orbit has no published distance.
export const TIRRITH_INSTALLATION_DISTANCE=116;
export const TIRRITH_STATION_EDGE_COLUMN=45;
export const tirrithStationHex=()=>boardHexAt(MAP_PRESETS.tirrith_system,TIRRITH_STATION_EDGE_COLUMN,1);
export const tirrithGateHex=()=>boardHexAt(MAP_PRESETS.tirrith_system,135,72);

// Axial distance on the tactical hex lattice.
export function tirrithHexDistance(a,b){
 const dq=a.q-b.q,dr=a.r-b.r;
 return Math.max(Math.abs(dq),Math.abs(dr),Math.abs(dq+dr));
}

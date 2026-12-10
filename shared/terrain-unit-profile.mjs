// Server-owned terrain identity. Never inherit resistance from a carrier or faction.
import {hullProfile} from './hull-registry.mjs';
import {fighterFlightData} from './fighter-catalog.mjs';
import {armedShuttleProfile} from './combat-flyers.mjs';
export function terrainUnitProfile(unit){
 if(unit?.kind==='fighter-flight')return fighterFlightData(unit.flightType);
 if(unit?.kind==='shuttle')return armedShuttleProfile(unit)??unit.stats??{};
 return hullProfile(unit?.private_state?.trial?.libraryId??unit?.public_state?.libraryId??unit?.libraryId)??{};
}

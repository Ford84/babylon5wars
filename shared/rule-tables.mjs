import {criticalTableForSystem} from './critical-tables.mjs';
import {isBlastWeapon} from './freedom-refit-weapon-rules.mjs';
import {reactorOverloadAllowed} from './reactor-survival.mjs';
import {hullProfile,hullSystems,hullWeapon} from './vorchar.mjs';
import {SYSTEMS} from './ship-condition.mjs';
import {CENTAURI_HIT_CHARTS} from './centauri-combat-data.mjs';
import {VORCHAN_LIBRARY_RECORD as LIB} from './vorchan-trial-library.mjs';
export const locationTable=(chart,libraryId=LIB.id)=>hullProfile(libraryId)?.hitCharts[chart]||[];
export function criticalTable(systemId,secondary=false,libraryId=LIB.id){
 if(secondary)return criticalTableForSystem(null,null,true);
 const kind=hullSystems(libraryId).find(s=>s.id===systemId)?.kind;
 const weapon=kind==='weapon'?hullWeapon(libraryId,systemId):null;
 return criticalTableForSystem(kind,weapon,secondary,kind==='reactor'?reactorOverloadAllowed(hullProfile(libraryId)):true);
}

// Margin = final target number minus the shared flight d20. The existing
// resolveFlightAttack thresholds and rounding remain authoritative.
export const FLIGHT_MARGIN_TABLE=Object.freeze([[null,-5,'No fighters hit'],[-4,-3,'1/6 of active fighters hit'],[-2,-1,'1/3 of active fighters hit'],[0,2,'1/2 of active fighters hit'],[3,4,'2/3 of active fighters hit'],[5,6,'5/6 of active fighters hit'],[7,null,'All active fighters hit']]);

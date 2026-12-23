// Named scenario fleets. Only the refitted ships have crew enhancements.
import {CHURIO_BATTLE_DAMAGE} from './churio-battle-damage.mjs';
import {getBuiltinShip} from './ship-catalog.mjs';
import {defaultFleetPosition} from './fleet-setup.mjs';
import {VARLA_PRIDO_ID,CHURIO_MOGRATH_ID} from './churio-ships.mjs';
export const CHURIO_ROSTER=Object.freeze([
 [VARLA_PRIDO_ID,'Varla Prido'],
 ['centauri-demos-v3-2e-sf','Harlock'],
 ['centauri-demos-v3-2e-sf','Havelock'],
 [CHURIO_MOGRATH_ID,'Coalarlis'],
 ['centauri-maximus-v2-2e-sf','Vacelini'],
 ['centauri-balvarin-v2-2e-sf','Garaele'],
 ['centauri-vorchan-v3-2e-sf',"Eperre'lea"]
].map(([catalogId,vesselName])=>Object.freeze({catalogId,vesselName})));
const CHURIO_SHIP_IDS=Object.freeze(CHURIO_ROSTER.map(v=>v.catalogId));
export const FLEET_PRESETS=Object.freeze([
 Object.freeze({id:'house-churio-undamaged',label:"House Churio's Fleet (01/01/2258)",shipIds:CHURIO_SHIP_IDS}),
 Object.freeze({id:'house-churio',label:"House Churio's Fleet (01/05/2258)",shipIds:CHURIO_SHIP_IDS})
]);
export function fleetPresetAvailable(id){const p=FLEET_PRESETS.find(p=>p.id===id);return !!p&&p.shipIds.every(id=>{const h=getBuiltinShip(id);return h?.selectable&&h.automaticCombatReady;});}
export function applyFleetPreset(entries,members,ownerId,mapPreset,mode,id){
 const p=FLEET_PRESETS.find(p=>p.id===id),side=members.findIndex(m=>m.user_id===ownerId);
 if(side<0||!p||!fleetPresetAvailable(id))throw RangeError('Fleet preset unavailable');
 const other=entries.filter(x=>x.ownerId!==ownerId);
 if(other.some(x=>p.shipIds.includes(x.catalogId)&&getBuiltinShip(x.catalogId)?.uniqueVessel))throw RangeError('A unique vessel is already assigned to the other fleet');
 return [...other,...p.shipIds.map((catalogId,i)=>({ownerId,catalogId,vesselName:CHURIO_ROSTER[i].vesselName,...(p.id==='house-churio'&&CHURIO_BATTLE_DAMAGE[i]?.hullId===catalogId?{churioDamageSlot:i}:{}),fighterFlights:{},...defaultFleetPosition(side,i,mapPreset,mode)}))];
}

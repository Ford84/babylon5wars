import {gateImportedActivation} from './ship-activation.mjs';
import {CHURIO_SHIPS} from './churio-ships.mjs';
import {crewFor} from './crew-rules.mjs';
import {DEMOS} from './demos.mjs';
import {SECUNDUS} from './secundus.mjs';
import {CIVILIAN_LINER} from './civilian-liner.mjs';
import {WHITE_STAR} from './white-star.mjs';
import {WHITE_STAR_VARIANTS} from './white-star-variants.mjs';
import {IMPORTED_SHIPS} from './imported-ships.mjs';
import {PRIMUS} from './primus.mjs';
import {MOGRATTI} from './mogratti.mjs';
import {MOGRATH} from './mograth.mjs';
import {VORCHAR} from './vorchar-data.mjs';
import {VORCHAN_LIBRARY_RECORD as base} from './vorchan-trial-library.mjs';
import {VORCHAN_SCS_IDENTIFICATION} from './vorchan-scs-identification.mjs';
const vorchan={...base,scs:VORCHAN_SCS_IDENTIFICATION};
export const HULL_PROFILES=Object.freeze([vorchan,VORCHAR,MOGRATH,MOGRATTI,PRIMUS,SECUNDUS,...IMPORTED_SHIPS.map(gateImportedActivation),CIVILIAN_LINER,DEMOS,WHITE_STAR,...WHITE_STAR_VARIANTS,...CHURIO_SHIPS]);
export function createHullRegistry(records,{fallbackId}={}){
 const byId=new Map();
 for(const record of records){
  if(typeof record?.id!=='string'||!record.id||byId.has(record.id))throw new Error('Invalid or duplicate hull ID: '+record?.id);
  byId.set(record.id,record);
 }
 if(fallbackId!==undefined&&!byId.has(fallbackId))throw new Error('Unknown fallback hull');
 const profile=id=>byId.get(id)||null;
 const resolved=id=>profile(id)||byId.get(fallbackId);
 const systems=id=>resolved(id)?.scs?.systems||[];
 return Object.freeze({profile,systems,thrusters:id=>Object.fromEntries(systems(id).filter(s=>s.kind==='thruster').map(s=>[s.id,s.iconValue+crewFor(resolved(id)).thrusterRating])),weapon:(id,mountId)=>{const h=resolved(id),m=h?.weaponMounts.find(x=>x.id===mountId);return h?.weapons.find(w=>w.id===m?.weaponId);}});
}
const registry=createHullRegistry(HULL_PROFILES,{fallbackId:vorchan.id});
export const hullProfile=registry.profile,hullSystems=registry.systems,hullThrusters=registry.thrusters,hullWeapon=registry.weapon;

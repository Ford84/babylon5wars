// Runtime shape stays compatible; generated registry stores only installations.
export function serializeImportedShips(records){
 const sources=records.map(h=>({...h,weapons:h.weapons.map(w=>({id:w.id,mounts:w.mounts}))}));
 return "// Generated imported hull records; review before enabling.\nimport {shipWeapon} from './weapon-catalog.mjs';\nexport const IMPORTED_SHIP_SOURCES=Object.freeze("+JSON.stringify(sources,null,2)+");\nexport const IMPORTED_SHIPS=Object.freeze(IMPORTED_SHIP_SOURCES.map(h=>({...h,weapons:h.weapons.map(w=>shipWeapon(w.id,w.mounts))})));\n";
}

// Generated imports are indexed by module path, not reserialised as one array.
import {encodeCompactSCS} from './compact-scs-encoding.mjs';
const safeId=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const safePath=/^\.\/ships\/[a-z0-9-]+\/[a-z0-9-]+\.mjs$/;
export function importedShipPath(id){
 if(!safeId.test(id))throw new Error('Invalid imported hull ID: '+id);
 return './ships/'+id.split('-')[0]+'/'+id+'.mjs';
}
export function serializeImportedShipIndex(paths){
 if(new Set(paths).size!==paths.length||paths.some(p=>!safePath.test(p)))throw new Error('Invalid or duplicate imported ship module path');
 const imports=paths.map((p,i)=>'import source'+i+' from '+JSON.stringify(p)+';').join('\n');
 const names=paths.map((_,i)=>'source'+i).join(',');
 return '// Generated imported hull index; data lives in individual modules.\n'+imports+'\nimport {shipWeaponForHull as shipWeapon} from "./weapon-catalog.mjs";\nimport {projectImportedActivation} from "./ship-activation-registry.mjs";\nexport const IMPORTED_SHIP_MODULE_PATHS=Object.freeze('+JSON.stringify(paths,null,2)+');\nexport const IMPORTED_SHIP_DEFINITIONS=Object.freeze(['+names+'].flat());\nexport const IMPORTED_SHIP_SOURCES=Object.freeze(IMPORTED_SHIP_DEFINITIONS.map(h=>projectImportedActivation(h)));\nexport const IMPORTED_SHIPS=Object.freeze(IMPORTED_SHIP_SOURCES.map(h=>({...h,weapons:h.weapons.map(w=>shipWeapon(w.id,w.mounts,w.technologyOrigin?{technologyOrigin:w.technologyOrigin}:{}))})));\n';
}
export function serializeImportedShipRecord(record){
 const path=importedShipPath(record.id),scsPath=path.replace(/\.mjs$/,'-scs.mjs');
 if(!record.scs||!Array.isArray(record.weapons))throw new Error('Incomplete imported hull: '+record.id);
 const source=JSON.parse(JSON.stringify({...record,weapons:record.weapons.map(w=>({id:w.id,mounts:w.mounts,...(w.technologyOrigin?{technologyOrigin:w.technologyOrigin}:{})}))}));
 const fields=Object.entries(source).map(([k,v])=>' '+JSON.stringify(k)+': '+(k==='scs'?'scs':JSON.stringify(v))).join(',\n');
 const compact=encodeCompactSCS(source.scs);
 const geometry=Object.entries(compact).map(([k,v])=>' '+JSON.stringify(k)+': '+(Array.isArray(v)?'[\n'+v.map(x=>'  '+JSON.stringify(x)).join(',\n')+'\n ]':JSON.stringify(v))).join(',\n');
 return {path,files:[{path,content:'// Source-backed hull record; weapon installations are IDs and counts.\nimport scs from '+JSON.stringify('./'+scsPath.split('/').at(-1))+';\nexport default {\n'+fields+'\n};\n'},{path:scsPath,content:'// Exact source SCS geometry and tracks; no inferred values.\nimport {expandCompactHull} from "../../compact-scs.mjs";\nconst scs={\n'+geometry+'\n};\nexport default expandCompactHull({scs}).scs;\n'}]};
}
export function planImportedShipModules(paths,records){
 const additions=records.map(serializeImportedShipRecord),next=[...paths,...additions.map(x=>x.path)];
 return {paths:next,files:additions.flatMap(x=>x.files),index:serializeImportedShipIndex(next)};
}

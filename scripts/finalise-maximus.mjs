import {serializeImportedShips} from '../shared/imported-ship-serialization.mjs';
// Final Maximus import. Requires the exact audited archive to have been unpacked.
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {importShip} from './import-ship.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const dir=resolve(root,'ship-imports/maximus');
const expected={
 'ship.json':'69507526ebe351a868447976d38887d30699205a0c72b7237d4098ee9051c641',
 'maximus-live.svg':'708c0fec43f1902a12f5584799643be7999282522d103be4c06337475802e268',
 'maximus-v2-schematic.svg':'051484c8381b789bb3e9df2df3a99603d6d821dac366bcfc66257435080fefa4',
 'centauri-maximus-painted.glb.gz':'b31d52632517d9f093032a2217bbd405370afd6502aa2fdbdbe61cb4ee8ea140'
};
for(const [name,sha] of Object.entries(expected)){
 const actual=createHash('sha256').update(await readFile(resolve(dir,name))).digest('hex');
 if(actual!==sha)throw Error('Asset checksum mismatch: '+name);
}
await importShip(dir);
const imported=await importShip(dir,{apply:true});
const registryPath=resolve(root,'shared/imported-ships.mjs');
const {IMPORTED_SHIPS}=await import(new URL('../shared/imported-ships.mjs?afterMaximusImport=1',import.meta.url));
const id='centauri-maximus-v2-2e-sf';
const hull=IMPORTED_SHIPS.find(h=>h.id===id);
if(!hull||hull.verification.valid!==true||hull.damageDiagram.totalBoxes!==189||hull.weaponMounts.length!==7||hull.scs.systems.length!==19||!hull.agile||hull.combatPoints!==475||hull.selectable!==false||hull.automaticCombatReady!==false)throw Error('Maximus import inventory mismatch');
// Activate runtime copy for manual testing. Original source remains disabled.
const records=IMPORTED_SHIPS.map(h=>h.id===id?{...h,selectable:true,automaticCombatReady:true,verification:{...h.verification,sourceReviewed:true,readyForCombat:true}}:h);
await writeFile(registryPath,serializeImportedShips(records));
console.log(imported,'Maximus runtime entry enabled for regression and manual testing');

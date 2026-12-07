// Fighter analogue of the existing Tishat registration path. No ship-hull adapter.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir,rename,unlink} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {validateAssetBytes} from './audit-assets.mjs';
const dir=resolve(process.argv[2]),root=resolve('.'),raw=JSON.parse(await readFile(resolve(dir,'fighter.json'),'utf8'));
const sha=b=>createHash('sha256').update(b).digest('hex');
assert.equal(raw.id,'narn-tarza-v2-2e-sf');assert.equal(raw.selectable,false);
assert.equal(raw.source.sha256,sha(await readFile(resolve(dir,'source.pdf'))));
assert.equal(raw.source.sha256,'e14e3fe3809de74f9db35e1e84aabefed4cb09ad3b721f3dec7eb41191dda3cc');
assert.equal(raw.structureBoxes,10);assert.equal(raw.weapon.id,'fighter-light-particle-beam');assert.equal(raw.weapon.guns,2);assert.equal(raw.weapon.linked,true);
const geom=JSON.parse(await readFile(resolve(dir,'source-geometry.json'),'utf8'));assert.equal(geom.sourceSha256,raw.source.sha256);assert.equal(geom.flights.length,8);
const rects=[];for(const f of geom.flights){assert.equal(f.fighters.length,6);assert.equal(f.printedNoteBoxes.length,4);rects.push(...f.printedNoteBoxes);for(const x of f.fighters){assert.equal(x.damageBoxes.length,10);rects.push(...x.damageBoxes,x.droppedOut,x.destroyed);}}
assert.equal(rects.length,608);assert.equal(new Set(rects.map(JSON.stringify)).size,608);
const {weapon,ammunitionWeapon,...rest}=raw;
const archive=resolve(root,'fighter-imports/tarza');await mkdir(archive,{recursive:true});
const index=resolve(root,'shared/fighter-catalog.mjs'),before=await readFile(index,'utf8');
const mark="export const FIGHTER_CATALOG=Object.freeze([";
assert.ok(before.includes(mark)&&before.includes('GORITH_FLIGHT_DATA,FRAZI_FLIGHT_DATA]);')&&!before.includes('TARZA_SOURCE'));
const module="// Official Tarza FCS — source reviewed, disabled until ammunition/navigator integration.\nimport {fighterWeapon} from './weapon-catalog.mjs';\nimport {LIGHT_ION_TORPEDO} from './fighter-ammunition.mjs';\nexport const TARZA_SOURCE=Object.freeze({..."+JSON.stringify(rest,null,2)+",weapon:fighterWeapon('fighter-light-particle-beam',2,true,{firingArc:'standard-fighter-forward'}),ammunitionWeapon:LIGHT_ION_TORPEDO});\n";
const files=[];
for(const name of ['fighter.json','source-text.txt','source-geometry.json','conversion-report.json'])files.push([resolve(archive,name),await readFile(resolve(dir,name))]);
files.push([resolve(root,'shared/tarza-fighter-source.mjs'),Buffer.from(module)]);
for(const name of ['narn-tarza-v2-schematic.svg','narn-tarza-live.svg']){const bytes=await readFile(resolve(dir,name));validateAssetBytes(bytes,'svg');assert.match(bytes.toString(),/viewBox="0 0 612 792"/);files.push([resolve(root,'public/images',name),bytes]);}
const written=[],temp=index+'.tarza-new';
try{for(const [path,bytes] of files){await writeFile(path,bytes,{flag:'wx'});written.push(path);}
 const after=before.replace(mark,"import {TARZA_SOURCE} from './tarza-fighter-source.mjs';\nexport {TARZA_SOURCE as TARZA_FLIGHT_DATA};\n"+mark).replace('GORITH_FLIGHT_DATA,FRAZI_FLIGHT_DATA]);','GORITH_FLIGHT_DATA,FRAZI_FLIGHT_DATA,TARZA_SOURCE]);');
 await writeFile(temp,after,{flag:'wx'});written.push(temp);assert.equal(await readFile(index,'utf8'),before);await rename(temp,index);
}catch(e){for(const f of written.reverse())await unlink(f).catch(()=>{});throw e;}
console.log('REGISTERED Tarza fighter SCS (disabled, model deferred)');

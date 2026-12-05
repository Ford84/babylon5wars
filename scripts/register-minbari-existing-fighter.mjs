import assert from 'node:assert/strict';
import {readFile,writeFile,copyFile,mkdir,rename,unlink} from 'node:fs/promises';
import {resolve} from 'node:path';
import {validateAssetBytes} from './audit-assets.mjs';
const dir=resolve(process.argv[2]||''),root=resolve('.');
const raw=JSON.parse(await readFile(resolve(dir,'fighter.json'),'utf8'));
assert.equal(raw.id,'minbari-tishat-v2-2e-sf');assert.equal(raw.source.sha256,'46aae29b83d1ebffb1518de53cb2ccc49fbdbc109539578d434799e7d8acc034');
assert.equal(raw.selectable,false);assert.equal(raw.weapon.id,'light-fusion-cannon');assert.equal(raw.weapon.guns,2);assert.equal(raw.weapon.linked,true);assert.equal(raw.structureBoxes,9);
const {weapon,...data}=raw,record={...data,modelDeferred:true};
const archive=resolve(root,'fighter-imports/tishat');await mkdir(archive,{recursive:true});
const index=resolve(root,'shared/fighter-catalog.mjs'),before=await readFile(index,'utf8');
const marker="import {NIAL_SOURCE} from './nial-fighter-source.mjs';",end="SITARA_FLIGHT_DATA,NIAL_SOURCE]);";
assert.ok(before.includes(marker)&&before.includes(end)&&!before.includes('TISHAT_SOURCE'));
const generated="// Original Minbari Tishat FCS; disabled until model and fighter acceptance.\nimport LIGHT_FUSION_CANNON from './weapons/light-fusion-cannon.mjs';\nexport const TISHAT_SOURCE=Object.freeze({..."+JSON.stringify(record,null,2)+",weapon:Object.freeze({...LIGHT_FUSION_CANNON,name:'Light Fusion Cannon',weaponClass:'molecular',guns:2,linked:true,fireControl:null,interceptable:true,firingArc:'standard-fighter-forward'})});\n";
const files=[[resolve(archive,'fighter.json'),await readFile(resolve(dir,'fighter.json'))],[resolve(archive,'source-text.txt'),await readFile(resolve(dir,'source-text.txt'))],[resolve(root,'shared/tishat-fighter-source.mjs'),Buffer.from(generated)]];
for(const name of ['tishat-v2-schematic.svg','tishat-live.svg']){const bytes=await readFile(resolve(dir,name));validateAssetBytes(bytes,'svg');assert.match(bytes.toString(),/viewBox="0 0 612 792"/);files.push([resolve(root,'public/images',name),bytes]);}
const written=[],temp=index+'.tishat-new';
try{for(const [path,bytes] of files){await writeFile(path,bytes,{flag:'wx'});written.push(path);}
 const after=before.replace(marker,marker+"\nimport {TISHAT_SOURCE} from './tishat-fighter-source.mjs';\nexport {TISHAT_SOURCE as TISHAT_FLIGHT_DATA};").replace(end,"SITARA_FLIGHT_DATA,NIAL_SOURCE,TISHAT_SOURCE]);");
 await writeFile(temp,after,{flag:'wx'});written.push(temp);assert.equal(await readFile(index,'utf8'),before);await rename(temp,index);
}catch(e){for(const f of written.reverse())await unlink(f).catch(()=>{});throw e;}
console.log('REGISTERED Tishat (disabled, model deferred)');

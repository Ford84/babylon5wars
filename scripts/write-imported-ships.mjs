import {readFile,writeFile,mkdir,rename,unlink} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {IMPORTED_SHIP_MODULE_PATHS} from '../shared/imported-ships.mjs';
import {planImportedShipModules,serializeImportedShipIndex} from '../shared/imported-ship-serialization.mjs';
// New files are exclusive-create; a failed write leaves the old index intact.
export async function appendImportedShips(root,records,{paths=IMPORTED_SHIP_MODULE_PATHS}={}){
 const plan=planImportedShipModules(paths,records),index=resolve(root,'shared/imported-ships.mjs');
 const previous=await readFile(index,'utf8');
 if(previous!==serializeImportedShipIndex(paths))throw Error('Imported hull index changed; restart from a clean checkout');
 const created=[],temp=index+'.new';
 try{
  for(const file of plan.files){
   const dest=resolve(root,'shared',file.path);
   await mkdir(dirname(dest),{recursive:true});
   await writeFile(dest,file.content,{flag:'wx'});created.push(dest);
  }
  await writeFile(temp,plan.index,{flag:'wx'});created.push(temp);
  if(await readFile(index,'utf8')!==previous)throw Error('Concurrent imported hull index modification');
  await rename(temp,index);
 }catch(error){
  for(const path of created.reverse())await unlink(path).catch(()=>{});
  throw error;
 }
 return plan.paths;
}

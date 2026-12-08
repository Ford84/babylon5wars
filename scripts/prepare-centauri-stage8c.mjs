// Use the exact supplied original artwork package, not synthetic SCS files.
// Usage: node scripts/prepare-centauri-stage8c.mjs EXTRACTED_ARTWORK_DIR OUTPUT_DIR
// Output is a canonical import bundle, with no invented source review receipt.
// Then npm run import:ship -- OUTPUT_DIR/lias (dry run) or .../dargan --development.
import {readFile,mkdir,writeFile,copyFile} from 'node:fs/promises';
import {resolve,basename} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {importShip} from './import-ship.mjs';
import {validateAssetBytes} from './audit-assets.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const sha=b=>createHash('sha256').update(b).digest('hex');
const names=['lias','dargan'];
const assetHashes={
 lias:{'lias-live.svg':'ec69af023870bc6a5be3f05a3562b86b424d5f0d91bf470fdcfa777a35e3315e','lias-v2-schematic.svg':'50f77758cfd9c07e1f69c6432e87430755f18d3a7a88404e9ee5d342be1a80e5'},
 dargan:{'dargan-live.svg':'9ddfc8d91a4bdc9873491d8ac2bfbd59f84a5ce84ab90e74fcfacf6504da388d','dargan-v2-schematic.svg':'4b8d565b037bad47d402a08d1c3979d0fec105b9f39d3783e28fe6b4bbaa701c'}
};
export function auditCentauriGeometry(h,geometry){
 const actual=[...h.scs.systems.flatMap(s=>s.damageBoxes.map(b=>b.rect)),...(h.scs.cargoFlyerTracks??[]).flatMap(t=>t.damageBoxes.map(b=>b.rect)),...(h.smallCraftDamageTracks?.ordinaryShuttles??[]).flatMap(t=>t.map(b=>b.rect))];
 const original=geometry.allCells;
 if(actual.length!==original.length||actual.length!==geometry.extractedCellCount)throw Error('Printed SCS cell count differs');
 // Match each physical cell exactly once, allowing 0.002 PDF-point rounding.
 const unmatched=new Set(original.map((_,i)=>i));
 for(const rect of actual){
  const candidates=[...unmatched].filter(i=>original[i].every((v,j)=>Math.abs(v-rect[j])<=0.002));
  if(candidates.length!==1)throw Error('Missing or ambiguous original rectangle '+JSON.stringify(rect));
  unmatched.delete(candidates[0]);
 }
 if(unmatched.size)throw Error('Unused original SCS cells');
 return actual.length;
}
export async function prepareCentauriBundle(input,output,{name,repositoryRoot=root,preview=true}={}){
 if(!names.includes(name))throw Error('Expected lias or dargan');
 const h=JSON.parse(await readFile(resolve(repositoryRoot,'ship-imports-prepared/centauri-'+name+'-v2-2e-sf/ship.json'),'utf8'));
 const src=resolve(input,name),dest=resolve(output,name),pdf=await readFile(resolve(src,'source.pdf'));
 if(sha(pdf)!==h.source.sha256)throw Error('Original PDF digest mismatch');
 const g=JSON.parse(await readFile(resolve(src,name+'-source-geometry.json'),'utf8'));
 if(g.source.sha256!==h.source.sha256)throw Error('Geometry digest mismatch');
 const cells=auditCentauriGeometry(h,g.geometry);
 const assets=await Promise.all(Object.entries(assetHashes[name]).map(async ([file,digest])=>{
  const bytes=await readFile(resolve(src,file));if(sha(bytes)!==digest)throw Error('Unexpected SVG digest '+file);
  validateAssetBytes(bytes,'svg');return {file,bytes};
 }));
 if(h.modelUrl)validateAssetBytes(await readFile(resolve(repositoryRoot,'public'+h.modelUrl)),'glb-gzip');
 await mkdir(dest,{recursive:true});
 await writeFile(resolve(dest,'source.pdf'),pdf,{flag:'wx'});
 await writeFile(resolve(dest,'ship.json'),JSON.stringify(h,null,2)+'\n',{flag:'wx'});
 for(const {file,bytes} of assets)await writeFile(resolve(dest,file),bytes,{flag:'wx'});
 // A previously supplied, real review receipt must not be manufactured here.
 const result=preview?await importShip(dest,{repositoryRoot,development:name==='dargan'}):null;
 return {name,folder:dest,cells,assetDigests:assetHashes[name],model:h.modelUrl??null,importPreview:result};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{if(process.argv.length!==4)throw Error('Usage: node scripts/prepare-centauri-stage8c.mjs EXTRACTED_ARTWORK_DIR OUTPUT_DIR');
 for(const name of names)console.log(JSON.stringify(await prepareCentauriBundle(process.argv[2],process.argv[3],{name}),null,2));}
 catch(e){console.error(e.message);process.exitCode=1;}
}

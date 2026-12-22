import {readFile} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {HULL_PROFILES} from '../shared/vorchar.mjs';
import {hullAssets,hullModel,SHOWCASE_MODELS,FIGHTER_MODELS,PREPARED_SHIP_MODELS} from '../shared/ship-assets.mjs';
import {TACTICAL_VARIANTS} from '../shared/tactical-variant-manifest.mjs';
import {FIGHTER_CATALOG} from '../shared/fighter-catalog.mjs';
import {SHOWCASE_SHEETS} from '../shared/showcase-sheets.mjs';
import {GPU_VARIANTS} from '../shared/gpu-variant-manifest.mjs';
const root=fileURLToPath(new URL('../public/',import.meta.url));
export function assetManifest(){
 const entries=new Map();
 function add(url,format,required=true){
  // The registered Constellation is Confederation, not Federation. Resolve the
  // obsolete live-artwork spelling only when auditing that registered hull.
  if(url==='/images/federation-constellation-live.svg'&&HULL_PROFILES.some(h=>h.id==='confederation-constellation-v1-2e-st'&&h.scsImage==='/images/confederation-constellation-v1-schematic.svg')&&!HULL_PROFILES.some(h=>h.scsImage?.startsWith('/images/federation-constellation-')))url='/images/confederation-constellation-live.svg';
  const key=url||'missing:'+format;
  const prior=entries.get(key);
  entries.set(key,{url,format,required:required||!!prior?.required});
 }
 for(const h of HULL_PROFILES){
  add(hullAssets(h.id)?.scsImage,'svg');
  if(h.customRefit||h.scs?.combatFlyerTracks||h.hangar?.bays?.length||h.verification?.exactProjectFontsVerified)add(hullAssets(h.id)?.scsImage?.replace(/-v\d+-schematic\.svg$/,'-live.svg'),'svg');
  // A disabled explicitly deferred hull has no model to audit; never count a fallback as its model.
  if(h.modelDeferred===true&&h.selectable===false&&h.automaticCombatReady===false&&!h.modelUrl)continue;
  const m=hullModel(h.id);if(m?.format!=='token')add(m?.url,m?.format);
 }
 for(const f of FIGHTER_CATALOG)if(f.scsImage){add(f.scsImage,'svg');add(f.scsImage.replace(/-v\d+-schematic\.svg$/,'-live.svg'),'svg');}
 for(const m of [...SHOWCASE_MODELS,...Object.values(FIGHTER_MODELS)])if(m.format!=='token')add(m.url,m.format);
 for(const m of PREPARED_SHIP_MODELS){if(!m.scsImage)continue;add(m.scsImage,'svg');add(m.scsImage.replace(/-v\d+-schematic\.svg$/,'-live.svg'),'svg');}
 for(const sheet of SHOWCASE_SHEETS){if(!sheet)throw Error('Missing model preview sheet mapping');if(sheet.url){add(sheet.url,'svg');add(sheet.url.replace(/-v\d+-schematic\.svg$/,'-live.svg'),'svg');}}
 for(const variant of Object.values(TACTICAL_VARIANTS))add(variant.url,'glb-gzip');
 for(const entry of Object.values(GPU_VARIANTS))for(const variant of [entry.mesh,entry.gpu])if(variant)add(variant.url,'glb-gzip');
 return [...entries.values()];
}
export function validateAssetBytes(bytes,format){
 if(!bytes.length)throw Error('Empty asset');
 if(format==='svg'){if(!/<svg(?:\s|>)/i.test(bytes.toString('utf8')))throw Error('Missing SVG root');return;}
 if(format==='glb-gzip')return validateAssetBytes(gunzipSync(bytes),'glb');
 if(format==='glb'){
  if(bytes.length<20||bytes.toString('ascii',0,4)!=='glTF'||bytes.readUInt32LE(4)!==2||bytes.readUInt32LE(8)!==bytes.length)throw Error('Invalid GLB header or length');
  return;
 }
 if(format==='stl'){
  if(bytes.length>=84&&bytes.readUInt32LE(80)>0&&84+50*bytes.readUInt32LE(80)===bytes.length)return;
  const text=bytes.toString('utf8');if(/^\s*solid\b/i.test(text)&&/facet\s+normal/i.test(text)&&/endsolid\b/i.test(text))return;
  throw Error('Invalid STL structure');
 }
 throw Error('Unsupported format: '+format);
}
export async function auditAssets(){
 const results=[];
 for(const entry of assetManifest()){
  try{
   if(typeof entry.url!=='string'||!entry.url.startsWith('/')||entry.url.includes('..')||entry.url.includes('\\'))throw Error('Invalid asset path');
   const path=resolve(root,'.'+entry.url);if(!path.startsWith(resolve(root)+sep))throw Error('Path outside public directory');
   validateAssetBytes(await readFile(path),entry.format);
   results.push({...entry,status:'ok'});
  }catch(e){results.push({...entry,status:entry.required?'error':'warning',message:e.code==='ENOENT'?'Missing file':e.message});}
 }
 return results;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const results=await auditAssets();
 for(const r of results)console.log(r.status.toUpperCase(),r.url,r.message||'');
 const errors=results.filter(r=>r.status==='error').length;
 console.log(results.length+' assets checked; '+errors+' errors; '+results.filter(r=>r.status==='warning').length+' warnings');
 if(errors||process.argv.includes('--strict')&&results.some(r=>r.status==='warning'))process.exitCode=1;
}

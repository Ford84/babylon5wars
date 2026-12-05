import {GPU_VARIANTS} from './gpu-variant-manifest.mjs';
// Preserve original and tactical identity, scaling and facing metadata.
// On capable GPUs prefer combined KTX2/meshopt; otherwise use mesh-only.
export function compressedTacticalChoices(model,{gpu=true,variants=GPU_VARIANTS}={}){
 if(!model?.sourceUrl||!model.url)return [model];
 const entry=Object.hasOwn(variants,model.url)?variants[model.url]:null;
 if(!entry)return [model];
 const choices=[];
 if(gpu&&entry.gpu)choices.push({...model,url:entry.gpu.url,ktx2:true});
 if(entry.mesh)choices.push({...model,url:entry.mesh.url});
 return [...choices,model];
}

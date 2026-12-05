import {TACTICAL_VARIANTS} from './tactical-variant-manifest.mjs';
// Orthographic camera: use projected CSS pixels, not eye-to-target distance.
export const DETAIL_ENTER_PIXELS=48,DETAIL_EXIT_PIXELS=36;
export function chooseDetailFocus({focusId,previousId,projectedPixels}){
 if(!focusId||!Number.isFinite(projectedPixels))return null;
 return projectedPixels>=(focusId===previousId?DETAIL_EXIT_PIXELS:DETAIL_ENTER_PIXELS)?focusId:null;
}
export function tacticalAsset(model,variants=TACTICAL_VARIANTS){
 if(!model?.url||model.format!=='glb-gzip')return model;
 const entry=Object.hasOwn(variants,model.url)?variants[model.url]:null;
 return entry?{...model,url:entry.url,sourceUrl:model.url}:model;
}

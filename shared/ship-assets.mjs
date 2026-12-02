import {hullProfile} from './vorchar.mjs';
import {VORCHAN_MODELS} from './vorchan-models.mjs';
export const SMALL_CRAFT_ASSETS=Object.freeze({
 larisi:Object.freeze({id:'larisi',label:'Larisi Shuttle',url:'/models/shuttle/centauri-larisi-rc1.glb.gz',format:'glb-gzip'}),
 sentri:Object.freeze({id:'sentri',label:'Sentri Medium Fighter',url:'/models/fighters/centauri-sentri-rc3.stl',format:'stl'}),
 razik:Object.freeze({id:'razik',label:'Razik Light Fighter (Tactical Token)',format:'token'})
});
export function hullAssets(id){
 const hull=hullProfile(id);
 if(!hull)return null;
 return {scsImage:hull.scsImage||(hull.name==='Vorchar Warscout'?'/images/vorchar-v2-schematic.svg':'/images/vorchan-v3-schematic.svg'),modelUrl:hull.modelUrl||null,mapToken:hull.mapToken||null};
}
export const SCS_FONT_ROLES=Object.freeze({title:'Badloc ICG',armour:'Engravers Gothic BT',component:'Engravers Gothic BT',section:'Omni Black',weaponNumber:'Omni Black',body:'City Medium',italic:'City Medium Italic',movement:'OCR-A BT'});
export const DEFAULT_HULL_MODEL=VORCHAN_MODELS[0];

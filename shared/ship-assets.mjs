import {hullProfile,HULL_PROFILES} from './vorchar.mjs';
import {VORCHAN_MODELS} from './vorchan-models.mjs';
export const SMALL_CRAFT_ASSETS=Object.freeze({
 larisi:Object.freeze({id:'larisi',label:'Larisi Shuttle',url:'/models/shuttle/centauri-larisi-rc1.glb.gz',format:'glb-gzip'}),
 sentri:Object.freeze({id:'sentri',label:'Sentri Medium Fighter',url:'/models/fighters/centauri-sentri-rc3.stl',format:'stl'}),
 razik:Object.freeze({id:'razik',label:'Razik Light Fighter',url:'/models/fighters/centauri-razik-painted.glb.gz',format:'glb-gzip'}),
 rutarian:Object.freeze({id:'rutarian',label:'Rutarian Strike Fighter',url:'/models/fighters/centauri-rutarian-painted.glb.gz',format:'glb-gzip'})
});
export function hullAssets(id){
 const hull=hullProfile(id);
 if(!hull)return null;
 return {scsImage:hull.scsImage||(hull.name==='Vorchar Warscout'?'/images/vorchar-v2-schematic.svg':'/images/vorchan-v3-schematic.svg'),modelUrl:hull.modelUrl||null,mapToken:hull.mapToken||null};
}
export const SCS_FONT_ROLES=Object.freeze({title:'Badloc ICG',armour:'Engravers Gothic BT',component:'Engravers Gothic BT',section:'Omni Black',weaponNumber:'Omni Black',body:'City Medium',italic:'City Medium Italic',movement:'OCR-A BT'});
export const DEFAULT_HULL_MODEL=VORCHAN_MODELS[0];

export const MODEL_DEFAULTS=Object.freeze({previewSize:28,previewRotation:[-Math.PI/2,0,0],mapSize:14,mapRotation:[-Math.PI/2,0,Math.PI],palette:'vorchan'});
export const FIGHTER_FORMATION=Object.freeze([[-3,-5],[3,-5],[-5,0],[5,0],[-3,5],[3,5]]);
export const FIGHTER_MODELS=Object.freeze({
 'centauri-sentri-v3-2e-sf':{...SMALL_CRAFT_ASSETS.sentri,palette:'sentri',mapSize:4.8,mapRotation:[-Math.PI/2,Math.PI/2,0],formation:FIGHTER_FORMATION},
 'centauri-razik-v2-2e-sf':{...SMALL_CRAFT_ASSETS.razik,mapSize:4.8,mapRotation:[-Math.PI/2,0,0],formation:FIGHTER_FORMATION},
 'centauri-rutarian-v2-2e-sf':{...SMALL_CRAFT_ASSETS.rutarian,mapSize:4.8,mapRotation:[-Math.PI/2,0,0],formation:FIGHTER_FORMATION}
});
export function activeFighterSlots(flight){return (flight.fighters||[]).filter(f=>!f.destroyed&&!f.droppedOut&&Number.isInteger(f.slot)&&f.slot>=1&&f.slot<=6).map(f=>f.slot);}
export function fighterModel(id){return FIGHTER_MODELS[id]||{format:'token',formation:FIGHTER_FORMATION};}
export function hullModel(id){
 const h=hullProfile(id);if(!h)return null;
 if(h.modelUrl)return {id:h.id,label:h.name,url:h.modelUrl,format:h.modelFormat||'glb-gzip',...h.modelConfig};
 if(h.mapToken)return {id:h.mapToken,label:h.name+' (Tactical Token)',format:'token',token:h.mapToken,...h.modelConfig};
 return {...DEFAULT_HULL_MODEL,format:'stl',...MODEL_DEFAULTS,...h.modelConfig};
}
export const SHOWCASE_MODELS=Object.freeze([
 ...VORCHAN_MODELS.map(m=>({...MODEL_DEFAULTS,...m,label:'Vorchan Attack Cruiser',format:'stl'})),
 { ...MODEL_DEFAULTS,id:'vorchar',label:'Vorchar Warscout (Shared Hull)',url:VORCHAN_MODELS[0].url,format:'stl'},
 ...HULL_PROFILES.filter(h=>h.modelUrl||h.mapToken).map(h=>hullModel(h.id)),
 SMALL_CRAFT_ASSETS.larisi,FIGHTER_MODELS['centauri-sentri-v3-2e-sf'],FIGHTER_MODELS['centauri-razik-v2-2e-sf'],FIGHTER_MODELS['centauri-rutarian-v2-2e-sf']
]);

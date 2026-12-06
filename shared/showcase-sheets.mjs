import {hullProfile} from './hull-registry.mjs';
import {hullAssets,SHOWCASE_MODELS,FIGHTER_MODELS} from './ship-assets.mjs';
import {VORCHAN_MODELS} from './vorchan-models.mjs';
import {FIGHTER_CATALOG} from './fighter-catalog.mjs';
import {WHITE_STAR_SCS} from './white-star-scs-view.mjs';
import {COMBAT_FLYER,FLYER_CANNON_ARCS} from './combat-flyers.mjs';

// These are presentation aliases, never a lookup by shared mesh URL.
const aliases=Object.freeze({...Object.fromEntries(VORCHAN_MODELS.map(m=>[m.id,'centauri-vorchan-v3-2e-sf'])),vorchar:'centauri-vorchar-v2-2e-sf',
 'minbari-tigara':'minbari-tigara-v2-2e-sf','minbari-leshath':'minbari-leshath-v2-2e-sf','minbari-letann':'minbari-letann-v2-2e-sf2','minbari-shantavi':'minbari-shantavi-v2-2e-sf','minbari-morshin':'minbari-morshin-v2-2e-sf','minbari-morshin-side-fins':'minbari-morshin-v2-2e-sf','minbari-morshin-tall-fins':'minbari-morshin-v2-2e-sf'});
const craftSources=Object.freeze({
 larisi:{url:'/images/secundus-v2-schematic.svg',source:'Secundus Assault Cruiser SCS',note:'The Larisi Assault Shuttle profile is printed on the Secundus sheet.'},
 scion:{url:'/images/decurion-v2-schematic.svg',source:'Decurion Assault Cruiser SCS',note:'The Centauri Breaching Pod profile is printed on the Decurion sheet.'}
});
const minbariReferences = {
 'minbari-rolatha':'rolatha', 'minbari-tigara':'tigara', 'minbari-nial':'nial',
 'minbari-sharlin':'sharlin', 'minbari-tinashi':'tinashi'

};
const fighterIds=Object.fromEntries(Object.entries(FIGHTER_MODELS).map(([id,m])=>[m.id,id]));
export function showcaseSheet(model){
 if(!model)return null;
 const id=Object.hasOwn(aliases,model.id)?aliases[model.id]:model.id;
 const hull=hullProfile(id);
 if(hull){
  const url=hullAssets(id)?.scsImage;
  // Only explicit registered artwork or the two established legacy sheets.
  if(!hull.scsImage&&!['centauri-vorchan-v3-2e-sf','centauri-vorchar-v2-2e-sf'].includes(id))return null;
  if(url)return {kind:'hull',id,url,label:model.label,...(id==='minbari-tigara-v2-2e-sf'?{note:'Source-corrected control sheet: Molecular Disruptor fires in Raking mode only.'}:{}),...(['minbari-morshin-side-fins','minbari-morshin-tall-fins'].includes(model.id)?{note:'Alternate Morshin model geometry; shares the original Morshin Carrier SCS and combat record.'}:{}),button:id===WHITE_STAR_SCS.id?'Preview Original White Star SCS':(hull.customRefit?'View ':'Preview Original ')+model.label+' SCS'};
 }
 if(id===WHITE_STAR_SCS.id)return {kind:'hull',id,url:WHITE_STAR_SCS.scsImage,label:model.label,button:'Preview Original White Star SCS'};
 if(id==='minbari-tigara')return {kind:'hull-reference',id,label:model.label,url:'/images/tigara-v2-schematic.svg',button:'Preview Tigara Attack Cruiser SCS',note:'Source-corrected control sheet: Molecular Disruptor fires in Raking mode only.'};
 if(Object.hasOwn(minbariReferences,id)){
  const source=minbariReferences[id];
  const familyReference=id!==('minbari-'+source);
  return {kind:'hull-reference',id,label:model.label,url:'/images/'+source+'-reference-schematic.svg',
   button:familyReference?'View Tinashi Family Reference':'Preview '+model.label+' SCS',
   note:familyReference?'Tinashi War Frigate family reference. This sheet gives the base hull configuration.':'Original printed ship control sheet.'};
 }
 const fighter=FIGHTER_CATALOG.find(f=>f.id===(fighterIds[model.id]??model.id));
 if(fighter){
  const shared={id:fighter.id,label:model.label,fighter};
  return fighter.scsImage?{...shared,kind:'fighter',url:fighter.scsImage,catalogueFirst:fighter.presentation==='catalogue',button:'Preview Original '+model.label+' SCS'}:{...shared,kind:'fighter-reference',button:'View '+model.label+' Reference Sheet'};
 }
 if(id==='minbari-flyer')return {kind:'craft-reference',id,label:'Minbari Combat Flyer',craft:COMBAT_FLYER,arcs:FLYER_CANNON_ARCS,button:'View Combat Flyer Control Card',note:'Individual armed shuttle · source: Ships of the Fleet, Combat Flyers datacard on the Sharlin and Tinashi SCS.'};
 if(Object.hasOwn(craftSources,model.id))return {kind:'craft',id:model.id,label:model.label,...craftSources[model.id],button:'View '+model.label+' SCS Reference'};
 return null;
}
export const SHOWCASE_SHEETS=Object.freeze(SHOWCASE_MODELS.filter(m=>!m.sheetPending).map(m=>showcaseSheet(m)));

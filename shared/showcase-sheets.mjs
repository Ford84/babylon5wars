import {WAR_PREVIEW} from './war-preview.mjs';
import {PESTILENCE_PREVIEW} from './pestilence-preview.mjs';
import {hullProfile} from './hull-registry.mjs';
import {historicalReactorRefitNote} from './historical-reactor-refits.mjs';
import {hullAssets,SHOWCASE_MODELS,FIGHTER_MODELS} from './ship-assets.mjs';
import {VORCHAN_MODELS} from './vorchan-models.mjs';
import {FIGHTER_CATALOG} from './fighter-catalog.mjs';
import {WHITE_STAR_SCS} from './white-star-scs-view.mjs';
import {COMBAT_FLYER,FLYER_CANNON_ARCS,LARISI,LARISI_ARCS} from './combat-flyers.mjs';
import {CENTAURI_BREACHING_POD,EARTH_BREACHING_POD,NARN_BREACHING_POD,MINBARI_BREACHING_POD,NARN_ARMED_BREACHING_POD} from './breaching-pod-catalog.mjs';

// These are presentation aliases, never a lookup by shared mesh URL.
const aliases=Object.freeze({'vorlon-transport-open':'vorlon-transport-v2-2e-sf',...Object.fromEntries(VORCHAN_MODELS.map(m=>[m.id,'centauri-vorchan-v3-2e-sf'])),vorchar:'centauri-vorchar-v2-2e-sf',
 'minbari-tigara':'minbari-tigara-v2-2e-sf','minbari-leshath':'minbari-leshath-v2-2e-sf','minbari-letann':'minbari-letann-v2-2e-sf2','minbari-shantavi':'minbari-shantavi-v2-2e-sf','minbari-morshin':'minbari-morshin-v2-2e-sf','minbari-morshin-side-fins':'minbari-morshin-v2-2e-sf','minbari-morshin-tall-fins':'minbari-morshin-v2-2e-sf'});
const craftSources=Object.freeze({
 'earth-breaching-pod':{label:EARTH_BREACHING_POD.name,craft:EARTH_BREACHING_POD,arcs:{},sourceLabel:'Atlas of Earth Alliance Wars · printed p. 9'},
 'narn-breaching-pod':{label:NARN_BREACHING_POD.name,craft:NARN_BREACHING_POD,arcs:{},sourceLabel:'Atlas of Earth Alliance Wars · printed p. 10'},
 'minbari-breaching-pod':{label:MINBARI_BREACHING_POD.name,craft:MINBARI_BREACHING_POD,arcs:{},sourceLabel:'Atlas of Earth Alliance Wars · printed p. 9'},
 'narn-armed-breaching-pod':{label:NARN_ARMED_BREACHING_POD.name,craft:NARN_ARMED_BREACHING_POD,arcs:{},sourceLabel:'Atlas of Earth Alliance Wars · printed p. 10'},
 larisi:{label:LARISI.name,craft:LARISI,arcs:LARISI_ARCS,sourceLabel:'Secundus Assault Cruiser · printed Larisi datacard',originalCarrierUrl:'/images/secundus-v2-schematic.svg'},
 scion:{label:'Scion Breaching Pod',craft:CENTAURI_BREACHING_POD,arcs:{},sourceLabel:'Decurion Assault Cruiser · printed Centauri Breaching Pod datacard',originalCarrierUrl:'/images/decurion-v2-schematic.svg'},
 'minbari-flyer':{label:'Minbari Combat Flyer',craft:COMBAT_FLYER,arcs:FLYER_CANNON_ARCS,sourceLabel:'Sharlin / Tinashi · printed Combat Flyers datacard'}
});
const minbariReferences = {
 'minbari-rolatha':'rolatha', 'minbari-tigara':'tigara', 'minbari-nial':'nial',
 'minbari-sharlin':'sharlin', 'minbari-tinashi':'tinashi'

};
const fighterIds=Object.fromEntries(Object.entries(FIGHTER_MODELS).map(([id,m])=>[m.id,id]));
export function showcaseSheet(model){
 if(!model)return null;
 if(model.id===WAR_PREVIEW.id)return {kind:'hull-reference',id:model.id,label:WAR_PREVIEW.label,url:WAR_PREVIEW.scsImage,button:'Preview War SCS',note:WAR_PREVIEW.previewNote};
 if(model.id===PESTILENCE_PREVIEW.id)return {kind:'hull-reference',id:model.id,label:model.label??PESTILENCE_PREVIEW.label,url:PESTILENCE_PREVIEW.scsImage,button:'Preview Pestilence SCS',note:'Custom Pestilence control sheet · Raider conversion · preview only.'};
 const id=Object.hasOwn(aliases,model.id)?aliases[model.id]:model.id;
 const hull=hullProfile(id);
 if(hull){
  const url=hullAssets(id)?.scsImage;
  // Only explicit registered artwork or the two established legacy sheets.
  if(!hull.scsImage&&!['centauri-vorchan-v3-2e-sf','centauri-vorchar-v2-2e-sf'].includes(id))return null;
  if(url)return {kind:'hull',id,url,label:model.label,...(historicalReactorRefitNote(hull)?{note:historicalReactorRefitNote(hull)}:{}),...(id==='minbari-tigara-v2-2e-sf'?{note:'Source-corrected control sheet: Molecular Disruptor fires in Raking mode only.'}:{}),...(['minbari-morshin-side-fins','minbari-morshin-tall-fins'].includes(model.id)?{note:'Alternate Morshin model geometry; shares the original Morshin Carrier SCS and combat record.'}:{}),button:id===WHITE_STAR_SCS.id?'Preview Original White Star SCS':(hull.customRefit?'View ':'Preview Original ')+model.label+' SCS'};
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
  return fighter.scsImage?{...shared,kind:'fighter',url:fighter.scsImage,catalogueFirst:true,button:'View '+model.label+' Data Card'}:{...shared,kind:'fighter-reference',button:'View '+model.label+' Reference Sheet'};
 }
 if(Object.hasOwn(craftSources,id)){const card=craftSources[id];return {kind:'craft-reference',id,...card,button:'View '+card.label+' Control Card',note:'Individual craft · read-only game data, not a carrier control sheet.'};}
 return null;
}
export const SHOWCASE_SHEETS=Object.freeze(SHOWCASE_MODELS.filter(m=>!m.sheetPending).map(m=>showcaseSheet(m)));

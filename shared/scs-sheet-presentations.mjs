import {WAR_PREVIEW} from './war-preview.mjs';
// Presentation coordinates for source-preserving SCS sheets.
// Reviewed source records remain in their original coordinate system.
import approved from './scs-preserved-presentations.json' with {type:'json'};
import {mapCompactSheetGeometry} from './compact-scs.mjs';

const battlewagon='raider-battlewagon-v3-2e-sf';
const original='/images/raider-battlewagon-v3-2e-sf-v3-schematic.svg';
const migrated='/images/raider-battlewagon-v4-schematic.svg';
const pilot={original,sheet:migrated,transform:{scale:.75,translate:[60,107.5]}};
const round=n=>Math.round(n*1e6)/1e6;
function rect([x,y,X,Y],{scale,translate:[a,b]}){
 return [x*scale+a,y*scale+b,X*scale+a,Y*scale+b].map(round);
}
function tracks(value,transform){
 if(Array.isArray(value))return value.map(v=>tracks(v,transform));
 if(value&&typeof value==='object'){
  if(Array.isArray(value.rect))return {...value,rect:rect(value.rect,transform)};
  return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,tracks(v,transform)]));
 }
 return value;
}
export const preservedSheetPaths=new Set([migrated,WAR_PREVIEW.scsImage,...Object.values(approved.sheets).map(p=>p.sheet)]);
// Resolve the same artwork in the viewer and in asset validation. Preserved
// sheets already contain the live geometry and do not have a separate twin.
export function scsArtworkUrl(source){
 if(preservedSheetPaths.has(source))return source;
 if(typeof source!=='string'||!/^\/images\/[a-z0-9-]+-schematic\.svg$/.test(source))return null;
 const url=source==='/images/civilian-freedom-station-2258-schematic.svg'
  ?'/images/civilian-freedom-station-2258-live.svg':source.replace(/-v\d+-schematic\.svg$/,'-live.svg');
 return url===source?null:url;
}
// Released artwork has its own coordinate space. Resolve it at display time
// so catalogue records, combat rules and source comparisons stay unchanged.
export function preservedPresentation(hull){
 const plan=approved.sheets[hull?.id];
 return plan&&hull.scsImage===plan.original&&hull.dataRevision===plan.dataRevision?plan:null;
}
export const presentationRect=(bounds,plan)=>plan?rect(bounds,plan.transform):bounds;
export const presentationTransform=plan=>plan?
 `translate(${plan.transform.translate.join(' ')}) scale(${plan.transform.scale})`:undefined;
export function applyPreservedPresentation(hull,plan){
 if(!plan||hull?.scsImage!==plan.original||
    (plan.dataRevision!==undefined&&hull.dataRevision!==plan.dataRevision)||
    !hull.scs||!('systems' in hull.scs))return hull;
 const mapSystem=s=>({...s,damageBoxes:s.damageBoxes.map(c=>({...c,rect:rect(c.rect,plan.transform)}))});
 const scs=mapCompactSheetGeometry(hull.scs,mapSystem)??{
  ...hull.scs,systems:hull.scs.systems.map(mapSystem)
 };
 return {...hull,scsImage:plan.sheet,scs,
  ...(hull.smallCraftDamageTracks?{smallCraftDamageTracks:tracks(hull.smallCraftDamageTracks,plan.transform)}:{})};
}
export function withPreservedSheet(hull){
 return hull?.id===battlewagon?applyPreservedPresentation(hull,pilot):hull;
}

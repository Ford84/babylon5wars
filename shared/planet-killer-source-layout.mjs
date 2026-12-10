// Original Vorlon Planet-Killer V2: 2E/SF p1. The only mobile hull
// authorised by this helper has exactly the source's five weighted tracks.
// No base identity, ordinary combat valuation or activation is implied.
import {PLANET_KILLER_ID,PLANET_KILLER_SOURCE} from './planet-cracker-beam.mjs';
export const planetKillerSourceIdentity=h=>h?.id===PLANET_KILLER_ID&&h.source?.sha256===PLANET_KILLER_SOURCE&&h.faction==='Vorlon Empire'&&h.class==='enormous';
const layout=Object.freeze({forward_structure:108,port_structure:132,starboard_structure:132,primary_structure:108,aft_structure:108});
export function planetKillerScenarioValuation(h){
 return planetKillerSourceIdentity(h)&&h.scenarioOnly===true&&h.combatPoints===null&&h.source?.printedPointValue==='N/A'&&h.provisionalCombatPoints!==true&&h.selectable===false;
}
export function planetKillerMegaboxIds(h,s){
 if(!planetKillerSourceIdentity(h)||s?.kind!=='structure'||!Object.hasOwn(layout,s.id))return [];
 const cells=s.damageBoxes??[];
 // Refuse to reinterpret an incomplete or altered source track.
 if(s.boxes!==layout[s.id]||cells.length!==s.boxes)return [];
 const big=cells.filter(b=>b.value===10),small=cells.filter(b=>b.value===1);
 if(big.length!==12||big.length+small.length!==cells.length||new Set(cells.map(b=>b.id)).size!==cells.length)return [];
 if(big.some(b=>Math.abs(b.rect[2]-b.rect[0]-13.5)>.15||Math.abs(b.rect[3]-b.rect[1]-13.5)>.15))return [];
 return big.map(b=>b.id);
}
export function planetKillerWeightedLayout(h){
 return planetKillerSourceIdentity(h)&&Object.keys(layout).every(id=>{
  const tracks=h.scs?.systems?.filter(s=>s.id===id)??[];
  return tracks.length===1&&planetKillerMegaboxIds(h,tracks[0]).length===12;
 });
}

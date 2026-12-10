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

// Narrow registration gate; ordinary fleet valuation and firing stay unavailable.
export function reviewedPlanetKillerProfile(h){
 const s=h?.scs?.systems??[],one=(kind,id,boxes)=>s.filter(x=>x.kind===kind).length===1&&s.some(x=>x.kind===kind&&x.id===id&&x.boxes===boxes);
 return planetKillerScenarioValuation(h)&&planetKillerWeightedLayout(h)&&h.dataRevision===1&&h.powerModel==='capacitor'&&h.rammingFactor===1200&&h.accelerationCost===18&&h.turnCostRatio?.numerator===3&&h.turnCostRatio?.denominator===1&&h.turnDelayRatio?.numerator===3&&h.turnDelayRatio?.denominator===1&&s.length===29&&one('capacitor','power_capacitor',100)&&s.find(x=>x.id==='power_capacitor').rechargeRate===10&&one('weapon','planet_cracker_beam',110)&&one('command','command',28)&&h.weaponMounts?.length===1&&h.weaponMounts[0].weaponId==='planet-cracker-beam'&&h.weaponMounts[0].id==='planet_cracker_beam'&&h.hangar?.shuttles===6&&h.hangar?.fighters===0&&s.filter(x=>x.kind==='shield'&&x.shieldFactor===6).length===6&&h.firstOneTechnology===true&&h.advancedArmour===true&&h.advancedSensors===true;
}
export const planetKillerSpecialMount=(h,m)=>reviewedPlanetKillerProfile(h)&&m?.weaponId==='planet-cracker-beam'&&m.id==='planet_cracker_beam'&&m.arc?.verified===true&&m.arc.start===0&&m.arc.end===0&&m.arc.coverageDegrees===0&&m.arc.orientation==='forward-row';

import {reviewedPlanetKillerProfile} from './planet-killer-source-layout.mjs';
// Import acceptance for the one reviewed mobile-enormous family currently
// supported by the engine. A source record cannot opt into this class merely
// by declaring class="enormous" or copying the mechanic ID.
const GARUT_SOURCES=Object.freeze({
 'centauri-garut-v3-2e-s8':'1c8a21f8b49e9ae6f0a640f8f7a961d03a2ef49ff1b1e18e7b319641a113bbd8',
 'centauri-garut-v3-2e-s8-2006':'1c8a21f8b49e9ae6f0a640f8f7a961d03a2ef49ff1b1e18e7b319641a113bbd8'
});
const SIDES=['forward','port','starboard','aft'];
const has=(h,id)=>Array.isArray(h?.sourceMechanics)&&h.sourceMechanics.some(x=>x.id===id);
export function reviewedMobileEnormousHull(h){
 if(reviewedPlanetKillerProfile(h))return true;
 if(h?.class!=='enormous'||h.faction!=='Centauri Republic'||GARUT_SOURCES[h.id]!==h.source?.sha256)return false;
 if(h.limitedDeploymentPercent!==10||h.limitedDeploymentFamily!=='centauri-garut-v3-2e-s8')return false;
 if(!has(h,'enormous-ship-hull')||!has(h,'garut-structure-light-particle-hit'))return false;
 if(h.rammingFactor!==690||h.accelerationCost!==8||h.turnCostRatio?.numerator!==2||h.turnCostRatio?.denominator!==1||h.turnDelayRatio?.numerator!==2||h.turnDelayRatio?.denominator!==1)return false;
 if(!Array.isArray(h.scs?.sections)||!SIDES.every(s=>h.scs.sections.includes(s))||!h.scs.sections.includes('primary'))return false;
 const systems=h.scs.systems??[],byId=new Map(systems.map(s=>[s.id,s]));
 if(!SIDES.every(section=>systems.some(s=>s.kind==='structure'&&s.section===section)))return false;
 const primaryOverride=h.hitLocationOverrides?.primary?.structure_light_particle;
 const expected=h.id.endsWith('-2006')?'weapon_11':'primary_structure';
 if(!Array.isArray(primaryOverride)||primaryOverride.length!==1||primaryOverride[0]!==expected||!byId.has(expected))return false;
 if(!h.hitCharts?.primary?.some(row=>Array.isArray(row)&&row[0]<=9&&row[1]>=9&&row[2]==='structure_light_particle'))return false;
 return h.id.endsWith('-2006')?byId.get(expected)?.kind==='weapon'&&byId.get(expected)?.weaponCardId==='light-particle-beam'&&h.combatPoints===800:byId.get(expected)?.kind==='structure'&&h.combatPoints===750;
}

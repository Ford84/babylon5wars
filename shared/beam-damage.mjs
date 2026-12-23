import {SIDE_ONLY_HIT_ROUTING,sideOnlyFacing,sideOnlyPiercing} from './hull-hit-routing.mjs';
import {primaryOnlyShadow} from './specialist-combat-state.mjs';
import {weaponTechnologyOrigin} from './first-one-technology.mjs';
import {hasShadowLayout} from './shadow-stage1.mjs';
import {isStarbase,basePiercingSections} from './starbase-rules.mjs';
import {isLightCombatVessel} from './reactor-survival.mjs';
import {pulseVolleyPlan} from './advanced-fire-resolution.mjs';
import {VORCHAN_LIBRARY_RECORD as LIB} from './vorchan-trial-library.mjs';
// Compendium pp. 41–42: raking armour is paid once per shot; piercing has no overkill.
import {hullProfile} from './vorchar.mjs';
import {applyVorchanStandardVolley} from './vorchan-damage.mjs';
export function piercingSections(libraryId,incoming,sideChoice=null,baseOpposite=undefined){
 const h=(hullProfile(libraryId)||LIB);
 if(h.hitRouting===SIDE_ONLY_HIT_ROUTING)return sideOnlyPiercing(incoming,sideChoice);
 if(isStarbase(h)){if(!sideChoice)return null;const result=basePiercingSections(h,sideChoice,baseOpposite);return result.sections??null;}
 if(hasShadowLayout(h)||isLightCombatVessel(h)||primaryOnlyShadow(h))return ['primary'];
 if(h.class==='medium')return [incoming];
 if(h.class==='capital'||h.class==='base'||h.class==='enormous'&&h.hitCharts?.port&&h.hitCharts?.starboard)return [incoming,'primary',({forward:'aft',aft:'forward',port:'starboard',starboard:'port'})[incoming]];
 if(['forward','aft'].includes(incoming))return [incoming,'primary',incoming==='forward'?'aft':'forward'];
 if(!['forward','aft'].includes(sideChoice))return null;
 return [sideChoice,'primary'];
}
export function beamPlan(damage,libraryId,incoming,sideChoice,extras=[],baseOpposite=undefined){
 if(damage.pulse)return pulseVolleyPlan(damage);
 if(damage.raking)return Array.from({length:Math.ceil(damage.damage/damage.raking)},(_,i)=>({damage:Math.min(damage.raking,damage.damage-i*damage.raking),chart:null}));
 const sections=piercingSections(libraryId,incoming,sideChoice,baseOpposite);if(!sections)throw new RangeError('Defender must choose the piercing entry section');
 const remainder=damage.damage%sections.length;
 if(extras.length!==remainder||new Set(extras).size!==extras.length||extras.some(x=>!sections.includes(x)))throw new RangeError('Defender must allocate piercing remainder to distinct sections');
 return sections.map(chart=>({chart:((hullProfile(libraryId)||LIB).class==='medium'||isLightCombatVessel(hullProfile(libraryId))||primaryOnlyShadow(hullProfile(libraryId))||hasShadowLayout(hullProfile(libraryId)))?null:chart,damage:Math.floor(damage.damage/sections.length)+(extras.includes(chart)?1:0)}));
}
export function applyBeamPart({state,damage,part,location,incoming,armourPaid=[],attacker=null,target=null,linkedLocation=null,turn,attackerId}){
 if(!part.damage||state.shipDestroyed||damage.piercing&&state.sectionsLost?.includes(part.chart))return {state:structuredClone(state),trace:[],requiresChoice:false};
 if(damage.piercing&&part.chart&&(hullProfile(state.libraryId)||LIB).hitCharts[part.chart]?.find(([lo,hi])=>location.locationRoll>=lo&&location.locationRoll<=hi)?.[2]==='primary')throw new RangeError('Piercing primary redirects must be rerolled');
 const h=hullProfile(attacker?.private_state?.trial?.libraryId??attacker?.public_state?.libraryId??attacker?.libraryId),card=h?.weapons?.find(w=>w.id===damage.weaponId);
 const result=applyVorchanStandardVolley({state,attacker,target,linkedLocation,turn,attackerId,shadowReroll:location.shadowReroll??null,diffuserJournal:location.diffuserJournal??[],damage:part.damage,plasma:damage.plasma,plasmaStream:damage.plasmaStream,ignorePermanentArmour:damage.ignorePermanentArmour===true,weaponCategory:damage.weaponCategory,weaponOrigin:damage.weaponOrigin??(card?weaponTechnologyOrigin(card,h):undefined),rakingSubVolley:!!damage.raking,incoming,locationRoll:location.locationRoll,primaryRoll:location.primaryRoll??null,sideChoice:location.sideChoice,systemChoice:location.systemChoice,forcedChart:damage.piercing?part.chart:null,noOverkill:!!damage.piercing&&!damage.piercingStandard,adaptiveArmour:damage.adaptiveArmour??0,armourPaid:damage.raking&&!damage.plasmaStream?armourPaid:damage.mode==='Sustained'&&damage.piercing?(damage.previousArmourPaid??[]):[],eligibleSystemIds:location.primaryRoll&&['port','starboard'].includes(incoming)&&(hullProfile(state.libraryId)||LIB).hitCharts.primary.find(([lo,hi])=>location.primaryRoll>=lo&&location.primaryRoll<=hi)?.[2]==='side_thrust'?[incoming+'_thrust']:null});
 if(result.requiresChoice)return result;
 return result;
}

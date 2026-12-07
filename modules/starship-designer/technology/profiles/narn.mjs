// Narn source-derived construction profile. Reference-based, never combat-approved.
// No Centauri optional upgrade prices, arbitrary new hull valuation or hybrid
// White Star equipment are inherited. The separate universal panel remains research-only.
import {defineRaceProfile} from '../race-profile.mjs';
import {RESEARCH_REFERENCES,WEAPON_EFFECTS} from '../../valuation/universal-research-data.mjs';
import {HULL_PROFILES} from '../../../../shared/hull-registry.mjs';
import {FIGHTER_CATALOG,fighterAllowedInHangar} from '../../../../shared/fighter-catalog.mjs';
import {priceFighters} from '../../valuation/valuation-enhancements.mjs';
const factions=['Narn','Narn Regime'];
const referenceRows=RESEARCH_REFERENCES.filter(r=>r.race==='N').map(r=>[r.id,r.cp]);
const refs=new Map(referenceRows);
const eligible=h=>!!h&&refs.get(h.id)===h.combatPoints&&factions.includes(h.faction)&&!h.customRefit&&!h.uniqueVessel&&!h.experimentalTest&&/^[0-9a-f]{64}$/i.test(h.source?.sha256??'')&&Array.isArray(h.scs?.systems)&&h.scs.systems.length>0&&h.scs.systems.every(s=>s.verified===true)&&h.weaponMounts.every(m=>m.arc?.verified===true);
const hulls=HULL_PROFILES.filter(eligible);
const weaponIds=[...new Set(hulls.flatMap(h=>h.weaponMounts.map(m=>m.weaponId)))].filter(id=>Object.hasOwn(WEAPON_EFFECTS,id)).sort();
const inventory=()=>FIGHTER_CATALOG.filter(f=>factions.includes(f.faction)&&f.selectable!==false);
const compatible=(h,f)=>factions.includes(f?.faction)&&fighterAllowedInHangar(h,f);
function noEnhancements(h,base,requests=[]){if(requests.length)throw new RangeError('Narn optional enhancement eligibility and dates require separate source review');return {items:[],subtotalCP:0,issues:[],warnings:[]};}
function incomplete(h,mode){
 if(!h?.verification?.valuationDraft||!h.id?.startsWith('valuation-draft-narn-')||!factions.includes(h.faction))throw new RangeError('Narn new hardware valuation unavailable outside a reference-based draft');
 return {mode,status:'incomplete',subtotalCP:0,totalCP:null,items:[],issues:[{code:'narn-hardware-unpriced',detail:'Modified Narn hardware has no approved CP total. Use the separate universal research comparison where supported.'}],warnings:[{code:'research-only',detail:'The universal formula does not establish legal construction or specialist equipment prices.'}]};
}
function narnFighters(h,entries=[]){
 if(entries.some(e=>!inventory().some(f=>f.id===e.id&&compatible(h,f))))throw new RangeError('Unknown or incompatible Narn fighter');
 return priceFighters(h,entries);
}
export const NARN_PROFILE=defineRaceProfile({
 id:'narn',name:'Narn Regime',factions,
 capabilities:{references:'available',construction:'available',valuation:'available',engineering:'available',experimentalCombat:'research-pending'},
 note:'Source-backed reference drafts and published base/fighter costs only. Modified hardware estimates are research-only; optional enhancements and combat approval remain gated.',
 technology:{
  serviceAvailability:'Recorded reference and donor service years; no inferred earlier technology availability.',
  hullClasses:'Source-derived medium, heavy combat and capital hulls; no free-form new classes.',
  armourStructure:'Verified source damage tracks, editable draft armour and boxes; physical fit requires review.',
  reactorPower:'Reference surplus and recorded loads; no inferred absolute output or Centauri dedicated supply.',
  engineThrust:'Source conventional drive configuration preserved; edited rating and ratios require review.',
  movement:'Source manoeuvre tables; edited divisor, agility and drive changes not automatically approved.',
  sensorsEW:'Existing ELINT package preserved; donor package sensitivity is separate research.',
  specialDefences:'No jammer, gravitic drive, shield or adaptive armour technology inferred from other races.',
  hangarCompatibility:'Published fighter slots and Narn fighters; medium-only restrictions and assault shuttle reservations preserved.',
  enhancementsOfficers:'Optional enhancement pricing and service eligibility pending source review.',
  engineeringRestrictions:'Unapproved design documents only; new placements, arcs, power, capacity and hit charts require review.'
 },
 referenceRows,weaponIds,systemTemplateKinds:['structure','thruster','jump-engine'],enhancementIds:[],
 referenceEligible:eligible,fighterInventory:inventory,fighterCompatible:compatible,
 valuation:{id:'narn-reference-research-v1',version:'1.0-reference-only',estimateHull:h=>incomplete(h,'new-hull'),estimateRefit:(base,h)=>incomplete(h,'refit'),estimateHistorical:()=>{throw new RangeError('Narn historical refit pricing unavailable');},priceEnhancements:noEnhancements,priceFighters:narnFighters},approval:null
});

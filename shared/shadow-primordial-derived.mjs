// Source-specific derived profiles; no activation granted by a matching record.
// WotA printed pp57–58, with reviewed original hull records and weapon cards.
import patrol from './ships/shadow/shadow-patrol-cruiser-v1-2e-wa.mjs';
import cruiser from './ships/shadow/shadow-cruiser-v2-2e-sf.mjs';
import carrier from './ships/shadow/shadow-carrier-v2-2e-sf.mjs';
import dreadnought from './ships/shadow/shadow-dreadnought-v2-2e-sf.mjs';
import regular from './weapons/molecular-slicer-beam.mjs';
import heavy from './weapons/heavy-molecular-slicer-beam.mjs';
import {buildPrimordialShadow} from './shadow-primordial.mjs';
const bases=new Map([patrol,cruiser,carrier,dreadnought].map(h=>[h.id+'-primordial',h]));
const weapons=new Map([regular,heavy].map(w=>[w.id,w]));
const stable=v=>Array.isArray(v)?v.map(stable):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])])):v;
const equal=(a,b)=>JSON.stringify(stable(a))===JSON.stringify(stable(b));
const ignored=new Set(['selectable','automaticCombatReady','completeForAutomaticCombat','verification','activationEvidence','importContractVersion','modelUrl','modelFormat','modelConfig','modelDeferred','mapToken','reuseModel']);
const installation=({id,mounts,technologyOrigin})=>({id,mounts,...(technologyOrigin?{technologyOrigin}:{})});
const mechanical=h=>Object.fromEntries(Object.entries(h).filter(([k])=>!ignored.has(k)).map(([k,v])=>[k,k==='weapons'?v?.map(installation):v]));
export const isDerivedPrimordialSource=(h,shipClass)=>{const base=bases.get(h?.id);return !!base&&base.source.sha256===h.source?.sha256&&(!shipClass||base.class===shipClass);};
export function derivedPrimordialProfileIssues(h){
 if(!isDerivedPrimordialSource(h))return ['Not a supported source-derived Primordial hull'];
 const base=bases.get(h.id),expected=mechanical(buildPrimordialShadow(base,id=>weapons.get(id))),actual=mechanical(h),keys=new Set([...Object.keys(expected),...Object.keys(actual)]);
 return [...keys].filter(k=>!equal(expected[k],actual[k])).map(k=>'Derived Primordial source mismatch: '+k);
}

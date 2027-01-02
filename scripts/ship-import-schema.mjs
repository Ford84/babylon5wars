import {reviewedShadowOutpostProfile} from '../shared/shadow-outpost-source.mjs';
import {isShadowCapitalSource,shadowCapitalProfileIssues,reviewedShadowCapitalProfile} from '../shared/shadow-capital-profile.mjs';
import {readFileSync} from 'node:fs';
import {customGeometryDigestIssues} from './custom-geometry-digest.mjs';
import {isShadowDestroyerSource} from '../shared/shadow-destroyer-profile.mjs';
import {isShadowPatrolSource} from '../shared/shadow-patrol-profile.mjs';
import {isBlastWeapon} from '../shared/freedom-refit-weapon-rules.mjs';
export const SHIP_SCHEMA=JSON.parse(readFileSync(new URL('../ship-imports/ship.schema.json',import.meta.url),'utf8'));
// Small dependency-free evaluator for the explicitly used Draft 2020-12 subset.
// Unsupported assertion keywords must not be added without implementation/tests.
const annotations=new Set(['$schema','$id','$defs','$ref','title','description','type','const','enum','properties','required','additionalProperties','items','minItems','maxItems','minLength','pattern','minimum','maximum','exclusiveMinimum','if','then','else']);
const isObject=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const typeMatches=(v,t)=>t==='object'?isObject(v):t==='array'?Array.isArray(v):t==='null'?v===null:t==='integer'?Number.isSafeInteger(v):t==='number'?typeof v==='number'&&Number.isFinite(v):typeof v===t;
export function validateShipSchema(value){
 const issues=[];
 function check(v,s,p){
  for(const k of Object.keys(s))if(!annotations.has(k))throw Error('Unsupported ship schema keyword: '+k);
  const bad=message=>issues.push({path:p,message});
  if(s.if){
   const start=issues.length;
   check(v,s.if,p);
   const matches=issues.length===start;
   issues.length=start;
   if(matches&&s.then)check(v,s.then,p);
   if(!matches&&s.else)check(v,s.else,p);
  }
  if(s.$ref){const name=s.$ref.replace(/^#\/\$defs\//,'');if(!Object.hasOwn(SHIP_SCHEMA.$defs,name))throw Error('Invalid schema reference: '+s.$ref);check(v,SHIP_SCHEMA.$defs[name],p);}
  if(s.type&&![s.type].flat().some(t=>typeMatches(v,t))){bad('Expected '+[s.type].flat().join(' or '));return;}
  if(Object.hasOwn(s,'const')&&v!==s.const)bad('Expected '+JSON.stringify(s.const));
  if(s.enum&&!s.enum.includes(v))bad('Not an allowed value');
  if(typeof v==='string'){if(v.length<(s.minLength??0))bad('Text is required');if(s.pattern&&!new RegExp(s.pattern).test(v))bad('Invalid format');}
  if(typeof v==='number'){if(s.minimum!==undefined&&v<s.minimum)bad('Below minimum');if(s.maximum!==undefined&&v>s.maximum)bad('Above maximum');if(s.exclusiveMinimum!==undefined&&v<=s.exclusiveMinimum)bad('Must exceed minimum');}
  if(Array.isArray(v)){if(v.length<(s.minItems??0)||s.maxItems!==undefined&&v.length>s.maxItems)bad('Invalid item count');if(s.items)v.forEach((x,i)=>check(x,s.items,p+'.'+i));}
  if(isObject(v)){
   for(const k of s.required??[])if(!Object.hasOwn(v,k))issues.push({path:p+'.'+k,message:'Required field'});
   for(const [k,x] of Object.entries(v)){if(Object.hasOwn(s.properties??{},k))check(x,s.properties[k],p+'.'+k);else if(s.additionalProperties===false)issues.push({path:p+'.'+k,message:'Unknown field'});else if(isObject(s.additionalProperties))check(x,s.additionalProperties,p+'.'+k);}
  }
 }
 const fixedGate=value?.id==='civilian-fixed-jump-gate'&&value?.source?.sha256==='a760fcbab79b81af97600001057c029b1c27edb86549e2f030b4bdd2280813cb'&&String(value.source.page)==='118'&&value.class==='enormous'&&value.combatPoints===null&&value.selectable===false&&value.automaticCombatReady===false;
 const schema=fixedGate?structuredClone(SHIP_SCHEMA):SHIP_SCHEMA;
 if(fixedGate){
  for(const k of ['initiativeBonus','accelerationCost','hangarRate'])schema.properties[k].type=['integer','null'];
  for(const k of ['turnCost','turnDelay'])schema.properties[k].items.type=['integer','null'];
 }
 check(value,schema,'ship');
 for(const issue of customGeometryDigestIssues(value))issues.push({path:'ship.'+issue.path,message:issue.message});
 if(value?.id==='civilian-freedom-station-2258'){
  for(const id of ['w_33','w_34'])if(!value.scs?.ammunitionTracks?.[id])issues.push({path:'ship.scs.ammunitionTracks.'+id,message:'Required station ammunition track'});
 }
 for(const [id,track] of Object.entries(value?.scs?.ammunitionTracks??{})){
  const mount=value.weaponMounts?.find(m=>m.id===id);
  if(!mount||track.mountId!==id||track.weaponId!==mount.weaponId||!isBlastWeapon(track.weaponId))issues.push({path:'ship.scs.ammunitionTracks.'+id,message:'Ammunition track must match a blast mount'});
  if(!Array.isArray(track.cells)||track.cells.length!==track.capacity||new Set(track.cells.map(c=>c.id)).size!==track.cells.length||track.cells.some(c=>c.capacity!==1))issues.push({path:'ship.scs.ammunitionTracks.'+id,message:'Ammunition cells must uniquely represent the full capacity'});
 }
 if(value?.engineEfficiency===null&&!fixedGate&&!((isShadowPatrolSource(value)||isShadowDestroyerSource(value)||isShadowCapitalSource(value)||reviewedShadowOutpostProfile(value))&&value.shadow?.bioDrive===true))issues.push({path:'ship.engineEfficiency',message:'Null engine efficiency requires the reviewed N/A source and Bio-Drives'});
 if((value?.combatPoints===null||typeof value?.pivotCost==='number'||value?.shadow?.regenerationOutpost===true)&&!fixedGate&&!reviewedShadowOutpostProfile(value)&&!(value?.combatPoints===null&&value?.valuationStatus==='unpriced'&&value?.selectable===false&&value?.automaticCombatReady===false&&Array.isArray(value?.pivotCost)))issues.push({path:'ship',message:'Unpriced scenario valuation and scalar pivot cost require exact Regeneration Outpost source'});
 if(value?.shadowEquipment&&!value.shadowEquipment.phasingDriveId&&!reviewedShadowOutpostProfile(value))issues.push({path:'ship.shadowEquipment.phasingDriveId',message:'Physical phasing drive mapping required outside the reviewed stationary Outpost'});
 return {valid:issues.length===0,issues};
}
export function validateImportVersion(input){
 if(input?.schemaVersion===undefined)return {version:'legacy-unversioned',valid:true,issues:[]};
 return {version:input.schemaVersion,...validateShipSchema(input)};
}

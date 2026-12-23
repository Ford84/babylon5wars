// B5W 2E §§5.5.3, 5.6.4, 5.9, 7.4.2. Pure combat-tier snapshot helpers.
const integer=(n)=>Number.isInteger(n)&&n>=0;
const require=(ok,msg)=>{if(!ok)throw new RangeError(msg)};
// Arc membership is supplied by the authoritative geometry resolver, including same-hex choices.
export function shieldSnapshot(systems){
 require(Array.isArray(systems),'Shield systems required');
 const ids=new Set();
 return Object.freeze(systems.map(s=>{
  require(typeof s.id==='string'&&s.id&&!ids.has(s.id)&&integer(s.strength)&&integer(s.criticalLoss??0),'Invalid shield system');ids.add(s.id);
  require(typeof s.destroyed==='boolean'&&typeof s.deactivated==='boolean','Explicit shield condition required');
  require(s.absorptionDisabled===undefined||typeof s.absorptionDisabled==='boolean','Invalid absorption condition');
  return Object.freeze({id:s.id,absorptionDisabled:s.absorptionDisabled===true,strength:s.destroyed||s.deactivated?0:Math.max(0,s.strength-(s.criticalLoss??0))});
 }));
}
export function selectShield(snapshot,{range,attackerKind,coveringIds,selectedId,sameHexFighterProtection=false}){
 require(integer(range)&&typeof attackerKind==='string'&&Array.isArray(coveringIds),'Verified attack geometry required');
 require(coveringIds.every(id=>snapshot.some(s=>s.id===id)),'Unknown covering shield');
 if(range===0&&['fighter','fighter-flight','shuttle','combat-flyer'].includes(attackerKind)&&!(sameHexFighterProtection&&['fighter','fighter-flight'].includes(attackerKind)))return {shield:null,choices:[],bypassed:true};
 const choices=snapshot.filter(s=>s.strength>0&&coveringIds.includes(s.id));
 if(selectedId!=null)require(choices.some(s=>s.id===selectedId),'Shield selection unavailable');
 const shield=selectedId!=null?choices.find(s=>s.id===selectedId):choices.length===1?choices[0]:null;
 return {shield,choices,bypassed:false,requiresChoice:choices.length>1&&!shield};
}
export function shieldHitModifier(selection){require(!selection.requiresChoice,'Defender must select shield');return -(selection.shield?.strength??0)||0;}
// Input contains whole volleys, not raking sub-volleys or piercing segments.
export function absorbShieldVolleys(selection,volleys,{mode='standard',usedDefences=[],targetId}={}){
 require(!selection.requiresChoice,'Defender must select shield');
 require(Array.isArray(volleys)&&volleys.every(integer),'Invalid volley damage');
 require(['standard','raking','piercing','pulse','sustained'].includes(mode),'Unsupported shield mode');
 require(mode==='pulse'||volleys.length===1,'Supply unsplit damage for non-pulse attacks');
 require(Array.isArray(usedDefences),'Invalid defence history');
 const shield=selection.shield;
 if(mode==='sustained'&&shield)require(typeof targetId==='string'&&targetId.length>0,'Sustained target required');
 const key=shield?`shield:${targetId??''}:${shield.id}`:null;
 const strength=shield?.absorptionDisabled||(mode==='sustained'&&usedDefences.includes(key))?0:shield?.absorptionStrength??shield?.strength??0;
 const damage=volleys.map(v=>Math.max(0,v-strength));
 const absorbed=volleys.map((v,i)=>v-damage[i]);
 return {damage,absorbed,shieldId:shield?.id??null,usedDefences:mode==='sustained'&&key&&absorbed.some(Boolean)?[...new Set([...usedDefences,key])]:[...usedDefences]};
}

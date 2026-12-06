import {weaponType,weaponTypeBehaviour} from './weapon-types.mjs';
import {executableShipMode} from './weapon-modes.mjs';
import {composeWeaponBehaviours} from './weapon-behaviours.mjs';
const check=(ok,message)=>{if(!ok)throw new RangeError(message);};
const integer=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
export function prepareWeapon(input,existing={}){
 check(input&&typeof input==='object'&&!Array.isArray(input),'Invalid weapon record');
 const allowed=['id','name','class','modes','powerRequired','maximumRange','rangePenaltyPerHex','rangeHexesPerStep','fireControl','intercept','armingTurns','firingOptions','behaviours','source'];
 check(Object.keys(input).every(k=>allowed.includes(k)),'Unknown weapon field');
 const w=structuredClone(input);
 check(typeof w.id==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(w.id)&&!Object.hasOwn(existing,w.id),'Invalid or duplicate weapon ID');
 check(typeof w.name==='string'&&w.name.trim().length>0,'Missing weapon name');
 const t=weaponType(w.class);check(t.status==='implemented'&&t.id!=='antimatter','Unsupported ship weapon type or requires individual review');w.class=t.label;
 check(Array.isArray(w.modes)&&w.modes.length>0,'Missing firing modes');
 const modes=w.modes.map(executableShipMode);
 check(!modes.some(m=>['pulse','sustained','defensive','special','flash'].includes(m.id)),'Advanced mode imports require individual source and combat compatibility review');
 w.modes=modes.map(m=>m.id==='raking'&&m.volleySize!==10?'Raking ('+m.volleySize+')':m.label);
 check(new Set(w.modes).size===w.modes.length,'Duplicate modes');
 check(modes.every(m=>m.id!=='raking'||integer(m.volleySize,1,1000)),'Invalid volley size');
 check(integer(w.powerRequired,0,1000)&&integer(w.armingTurns,1,100),'Invalid power or arming');
 check(w.maximumRange===null||integer(w.maximumRange,1,10000),'Invalid maximum range');
 check(integer(w.rangePenaltyPerHex,-100,0)&&integer(w.rangeHexesPerStep,1,1000),'Invalid range penalty');
 check(Array.isArray(w.fireControl)&&w.fireControl.length===3&&w.fireControl.every(v=>v===null||integer(v,-100,100)),'Invalid fire control');
 check(w.intercept===null||integer(w.intercept,-100,-1),'Invalid interception rating');
 check(t.interceptable||w.intercept===null,'Unsupported laser interception');
 check(Array.isArray(w.firingOptions)&&w.firingOptions.length>0,'Missing firing options');
 for(const o of w.firingOptions){
  check(o&&Object.keys(o).every(k=>['turns','shots','damageDice'].includes(k))&&integer(o.turns,1,100)&&integer(o.shots,1,100),'Invalid firing option');
  const d=o.damageDice;
  check(d&&Object.keys(d).every(k=>['count','sides','bonus','perHex'].includes(k))&&integer(d.count,1,100)&&integer(d.sides,2,100)&&integer(d.bonus,-1000,1000)&&integer(d.perHex,-100,0),'Invalid damage dice');
 }
 w.behaviours??=[];
 const flags=composeWeaponBehaviours(w.behaviours);
 // Existing consumers still contain ID-specific special handling. Do not enable new variants prematurely.
 check(w.behaviours.length===0,'Special behaviour imports require engine compatibility review');
 check(w.firingOptions.length===1&&w.firingOptions[0].turns===w.armingTurns&&w.firingOptions[0].shots===1,'Only fixed-charge single-shot imports supported pending compatibility review');
 check(w.source&&typeof w.source.publication==='string'&&w.source.publication.trim()&&typeof w.source.reference==='string'&&w.source.reference.trim(),'Missing source reference');
 check(Object.keys(w.source).every(k=>['publication','reference'].includes(k)),'Invalid source fields');
 const d=w.firingOptions[0].damageDice;
 const raking=modes.find(m=>m.id==='raking');
 check(modes.filter(m=>m.id==='raking').length<=1,'Multiple raking sizes unsupported');
 return {...w,damageDice:{...d},damage:d.count+'d'+d.sides+(d.bonus>=0?'+':'')+d.bonus+(d.perHex?' '+d.perHex+' per hex':''),rateOfFire:'1 per '+w.armingTurns+' turn(s)',behaviour:{...weaponTypeBehaviour(t.id),...flags,...(raking?{rakingVolleySize:raking.volleySize}:{})},verification:{sourceReviewed:false,readyForCombat:false}};
}

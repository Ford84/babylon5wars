// Pure CP estimation, no changes to combat, saved state, or official catalogues.
import {FEATURES,MODELS,SUPPORT,HISTORICAL,VALIDATION} from './valuation-model-v08.mjs';
export {VALIDATION};
const own=(o,k)=>Object.hasOwn(o,k);
const num=(v,label,min=0)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<min)throw new RangeError('Invalid '+label);return v;};
const integer=(v,label,min=0)=>{num(v,label,min);if(!Number.isSafeInteger(v))throw new RangeError('Invalid integer '+label);return v;};
const round=v=>Math.round(v);
const money=v=>Math.round(v*100)/100;
const note=(code,detail)=>({code,detail});
const unsupported=(a,code,detail)=>a.push(note(code,detail));
const sum=(a,f)=>a.reduce((n,x)=>n+f(x),0);
const zeroFeatures=()=>Object.fromEntries(FEATURES.map(k=>[k,0]));
const knownKinds=new Set(['structure','weapon','thruster','engine','sensor','command','reactor','hangar','jump-engine','cargo']);
function checkHull(h){
 if(!h||!['Centauri','Centauri Republic'].includes(h.faction))throw new RangeError('Only Centauri hulls are calibrated');
 if(!Array.isArray(h.scs?.systems)||!h.scs.systems.length||!Array.isArray(h.weaponMounts))throw new TypeError('Full SCS systems and weaponMounts required');
 if(h.crewQuality&&h.crewQuality!=='standard'||h.customRefit)throw new RangeError('Provide a standard-crew hardware-only hull; price enhancements separately');
}
export function extractFeatures(h){
 checkHull(h);const f=zeroFeatures(),issues=[],warnings=[];
 const sys=h.scs.systems, mounts=h.weaponMounts;
 const ids=new Set(),ms=new Set();
 for(const s of sys){
  if(typeof s.id!=='string'||!s.id||ids.has(s.id))throw new RangeError('Invalid/duplicate system ID');ids.add(s.id);
  const boxes=integer(s.boxes,'system boxes',1),arm=integer(s.armour,'system armour');
  if(s.verified!==true)unsupported(issues,'unverified-system',s.id);
  if(!knownKinds.has(s.kind))unsupported(issues,'unknown-system',s.kind);
  if(s.kind!=='weapon'){
   const kind=s.kind==='structure'?'structure':['reactor','command'].includes(s.kind)?s.kind:s.kind==='jump-engine'?'jump':'other_internal';
   f[kind+'_boxes']+=boxes;f[kind+'_armour_boxes']+=boxes*arm;
  }
  if(s.kind==='engine')f.free_thrust+=num(s.iconValue,'engine rating');
  if(s.kind==='thruster')f.thruster_rating+=num(s.iconValue,'thruster rating');
 }
 for(const m of mounts){
  if(typeof m.id!=='string'||!m.id||ms.has(m.id))throw new RangeError('Invalid/duplicate mount ID');ms.add(m.id);
  const s=sys.find(s=>s.id===m.id&&s.kind==='weapon');
  const boxes=integer(m.damageBoxes,'mount boxes',1),arm=integer(m.armour,'mount armour');
  if(!s||s.boxes!==boxes||s.armour!==arm||s.weaponCardId&&s.weaponCardId!==m.weaponId)throw new RangeError('Mount/system mismatch '+m.id);
  f.weapon_boxes+=boxes;f.weapon_armour_boxes+=boxes*arm;
  const k='weapon:'+m.weaponId;if(own(f,k))f[k]++;else unsupported(issues,'unknown-weapon',m.weaponId);
 }
 for(const s of sys.filter(s=>s.kind==='weapon'))if(!ms.has(s.id))throw new RangeError('Weapon system without mount '+s.id);
 f.sensor_ew=num(h.sensorStrength,'sensor strength');f.elint=Number(Boolean(h.elint));
 f.engine_efficiency=num(h.engineEfficiency?.thrust,'engine thrust',.0001)/num(h.engineEfficiency?.power,'engine power',.0001);
 f.initiative=num(h.initiativeBonus,'initiative',-Infinity);
 f.small_profile=20-sum(['forward','aft','port','starboard'],k=>num(h.defence?.[k],'defence '+k))/4;
 if(!h.hangar||typeof h.hangar!=='object')throw new TypeError('Explicit hangar record required');
 f.fighter_capacity=integer(h.hangar.fighters??0,'fighter capacity');f.assault_shuttle_capacity=integer(h.hangar.assaultShuttles??0,'assault shuttle capacity');
 f.jump_engine=Number(sys.some(s=>s.kind==='jump-engine'));
 if(f.jump_engine)f.jump_speed_advantage=25-num(h.jumpDelay,'jump delay',1);
 else if(h.jumpDelay!=null&&h.jumpDelay!==0)throw new RangeError('Jump delay without jump engine');
 const power=num(h.extraPower,'extra power',-Infinity);f.surplus_power=Math.max(0,power);
 if(power<0)unsupported(issues,'power-deficit','No calibrated deficit price');
 f.elint_sensor_ew=f.sensor_ew*f.elint;
 f.agile=Number(Boolean(h.agile));
 f.unconditional_unreliability=-Number(Boolean(h.unconditionalUnreliability));
 if(h.fleetInitiativeBonus||h.minesweeper||h.chameleonSensors||h.commandRedundancy||sys.filter(s=>s.kind==='command').length>1||h.graviticDrive||h.dedicatedWeaponPower||h.specialRules||h.unreliableAfterDate)unsupported(issues,'specialist-capability','One or more capabilities lack isolated calibration; review manually');
 if(Array.isArray(h.unpricedCapabilities))for(const k of h.unpricedCapabilities)unsupported(issues,'declared-unpriced',String(k));
 for(const k of FEATURES){const [lo,hi,n]=SUPPORT[k];if(f[k]<lo-1e-8||f[k]>hi+1e-8)warnings.push(note('outside-training-range',k+': '+f[k]+' (observed '+lo+'–'+hi+')'));if(f[k]!==0&&n<2)warnings.push(note('single-family-evidence',k));}
 warnings.push(note('model-scope','No arc-width, detailed manoeuvre, ordinary shuttle or crew effects in this regression. Review non-modelled capabilities explicitly.'));
 return {features:f,issues,warnings};
}
function lines(f,model){
 return FEATURES.filter(k=>f[k]!==0).map(k=>({feature:k,value:f[k],coefficient:model.coefficients[k],cp:f[k]*model.coefficients[k],source:'estimated',familySupport:SUPPORT[k][2]}));
}
function result(mode,subtotal,items,issues,warnings,extra={}){
 if(!Number.isFinite(subtotal))throw new RangeError('Non-finite estimate');
 if(subtotal<=0)issues.push(note('nonpositive-valuation','Review model extrapolation'));
 return {version:'0.8',unit:'CP',mode,status:issues.length?'incomplete':'provisional',subtotalCP:money(subtotal),totalCP:issues.length?null:round(subtotal),items:items.map(i=>({...i,cp:money(i.cp)})),issues,warnings,...extra};
}
export function estimateHull(h){
 const {features:f,issues,warnings}=extractFeatures(h),m=MODELS.whole;
 const items=[{feature:'model_intercept',cp:m.intercept,source:'estimated'},...lines(f,m)];
 return result('new-hull',sum(items,x=>x.cp),items,issues,warnings,{features:f,validation:VALIDATION.whole});
}
export function estimateRefit(base,design,publishedBaseCP){
 integer(publishedBaseCP,'published base CP',1);
 const a=extractFeatures(base),b=extractFeatures(design),d=Object.fromEntries(FEATURES.map(k=>[k,b.features[k]-a.features[k]])),m=MODELS.variant;
 const issues=[...a.issues,...b.issues],warnings=[...b.warnings];
 if(d.jump_engine||d.jump_speed_advantage)unsupported(issues,'jump-capability','Jump installation or delay change not independently priced');
 if(d.initiative)unsupported(issues,'initiative-change','Permanent initiative change not isolated');
 if(d.surplus_power)unsupported(issues,'power-change','Dedicated/free power changes require explicit valuation review');
 for(const k of FEATURES)if(Math.abs(d[k])>1e-9&&SUPPORT[k][2]<2)unsupported(issues,'sparse-change',k);
 const diff=(x,y)=>JSON.stringify(x)!==JSON.stringify(y);
 for(const k of ['class','turnCost','turnDelay','turnCostDivisor','turnDelayDivisor','accelerationCost','pivotCost','rollCost','shuttles','hangarRate','fleetInitiativeBonus','graviticDrive'])if(diff(base[k],design[k]))unsupported(issues,'nonmodelled-change',k);
 if(diff(base.hangar?.shuttles,design.hangar?.shuttles))unsupported(issues,'nonmodelled-change','ordinary shuttle complement');
 const items=[{feature:'published_base',cp:publishedBaseCP,source:'published'},...lines(d,m)];
 return result('refit',sum(items,x=>x.cp),items,issues,warnings,{deltaCP:money(sum(items.slice(1),x=>x.cp)),featureDelta:d,validation:VALIDATION.variant});
}
export function estimateHistorical(baseCP,changes){
 integer(baseCP,'base CP',1);if(!changes||typeof changes!=='object'||Array.isArray(changes))throw new TypeError('Historical feature changes required');
 const issues=[],warnings=[note('scope','Historical change clauses, not individual armour systems; limited to small historical-style upgrades.')],items=[{feature:'published_base',cp:baseCP,source:'published'}];
 for(const [k,v] of Object.entries(changes)){num(v,k,-Infinity);if(!own(HISTORICAL,k)){unsupported(issues,'unsupported-historical-change',k);continue;}const r=HISTORICAL[k];if(!Number.isSafeInteger(v)||(!k.startsWith('weapon:')&&v<0))throw new RangeError('Invalid historical change '+k);if(v!==0&&r.families<2)unsupported(issues,'sparse-historical-change',k);items.push({feature:k,value:v,coefficient:r.coefficient,cp:v*r.coefficient,source:'estimated'});}
 return result('historical-refit',sum(items,x=>x.cp),items,issues,warnings,{deltaCP:money(sum(items.slice(1),x=>x.cp)),validation:VALIDATION.historical});
}

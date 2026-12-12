// Agents of Gaming, Wars of the Ancients, printed pp5–6,57–59 (PDF pp6–7,58–60).
const sources={
  "86ae9bec7c12802ec61aeeb85f0ace54634d14ed764f0664db3c966b46649343": {
    "name": "Shadow Cruiser",
    "initiativeBonus": 2,
    "class": "capital",
    "points": 2750,
    "era": "Ancient",
    "upgrade": true
  },
  "effee1a87b508d023417c32ddd192ef3f2848d17f9a772f70f8657cb396d811d": {
    "name": "Shadow Carrier",
    "initiativeBonus": 2,
    "class": "capital",
    "points": 3000,
    "era": "Ancient",
    "upgrade": true
  },
  "252a36456329dcd7f3d5167ac31c8c1df47bd4a0bfb044581a03e0e2b3d98afa": {
    "name": "Shadow Dreadnought",
    "initiativeBonus": 2,
    "class": "capital",
    "points": 4250,
    "era": "Ancient",
    "upgrade": true
  },
  "ddd2cee843250f9122eec15be5f889624855ccbd0c28e3246f083cac7e2729b1": {
    "name": "Shadow Patrol Cruiser",
    "initiativeBonus": 8,
    "class": "heavy_combat",
    "points": 950,
    "era": "Ancient",
    "upgrade": true
  },
  "da3fd6e96157a08b18e1712ca15e34c6d7a2ab40b88ea9306355842896f1e4aa": {
    "name": "Shadow Battle Cruiser",
    "class": "capital",
    "points": 4925,
    "era": "Primordial",
    "upgrade": false,
    "limitedDeploymentPercent": 33
  },
  "a83a192f6993ce7c4df4f7f8ea53ece66148e6707967adbf222828e427ed71d4": {
    "name": "Shadow Destroyer",
    "class": "medium",
    "points": 1250,
    "era": "Ancient",
    "upgrade": false,
    "excludedPrimordial": true
  },
  "599b327c64603e82e6d03cfd5e0229dc753e7cb8ddee90fee2da3ebe4d62b94a": {
    "name": "Shadow Scout",
    "class": "medium",
    "points": 1300,
    "era": "Ancient",
    "upgrade": false,
    "excludedPrimordial": true
  },
  "0f24ec9a90d6ab56493390a6eeca4e9832164dd04de0d6da0863e6b10fa66f29": {
    "name": "Shadow Strike Destroyer",
    "class": "medium",
    "points": 1200,
    "era": "Ancient",
    "upgrade": false,
    "excludedPrimordial": true
  }
};
const upgrades={"light-molecular-slicer-beam":"molecular-slicer-beam","molecular-slicer-beam":"heavy-molecular-slicer-beam"};
const uint=x=>Number.isSafeInteger(x)&&x>=0;

const fail=m=>{throw new RangeError(m);};

const copy=x=>JSON.parse(JSON.stringify(x));

const shadowSource=h=>sources[h?.source?.sha256]??null;

export function isNativePrimordial(h){const s=shadowSource(h);return !!s&&s.era==='Primordial'&&h.shadow?.integratedPilot===true;}

export function hasPrimordialShadow(h){const s=shadowSource(h);return isNativePrimordial(h)||!!s?.upgrade&&h.shadow?.primordial===true&&h.shadow?.integratedPilot===true&&h.primordialUpgrade?.basePoints===s.points;}

export function primordialUpgradeQuote(h){
 const s=shadowSource(h);
 if(!s?.upgrade||h.shadow?.primaryOnly!==true||h.shadow?.integratedPilot!==true||h.shadow?.primordial===true||h.primordialUpgrade||h.serviceLabel!=='Ancient'||h.class!==s.class||h.combatPoints!==s.points||h.initiativeBonus!==s.initiativeBonus)fail('Only an unmodified Ancient Shadow capital ship or HCV is eligible');
 return {basePoints:s.points,upgradePoints:s.points/5,combatPoints:s.points*6/5,initiativeBonus:h.initiativeBonus+1,weaponUpgrades:(h.weaponMounts??[]).filter(m=>Object.hasOwn(upgrades,m.weaponId)).map(m=>({mountId:m.id,from:m.weaponId,to:upgrades[m.weaponId]}))};
}

export function buildPrimordialShadow(h,resolveWeapon){
 const q=primordialUpgradeQuote(h),n=copy(h);
 if(typeof resolveWeapon!=='function')fail('Reviewed upgraded weapon resolver required');
 n.id=h.id+'-primordial';n.name=h.name+' (Primordial)';n.serviceLabel='Primordial';n.combatPoints=q.combatPoints;n.initiativeBonus=q.initiativeBonus;
 n.shadow={...n.shadow,primordial:true};n.primordialUpgrade={baseHullId:h.id,basePoints:q.basePoints,upgradePoints:q.upgradePoints,source:'Wars of the Ancients pp57–58',weaponUpgrades:q.weaponUpgrades};
 const cards=new Map(n.weapons.map(w=>[w.id,w])),counts=new Map();let additionalPower=0;
 for(const m of n.weaponMounts){
  const id=upgrades[m.weaponId]??m.weaponId,changed=id!==m.weaponId;
  if(changed){
   const card=resolveWeapon(id);
   if(!card||card.id!==id||!uint(card.powerRequired)||card.verification?.sourceReviewed!==true)fail('Missing source-reviewed upgraded slicer '+id);
   cards.set(id,copy(card));m.weaponId=id;
   const sys=n.scs.systems.find(s=>s.id===m.id&&s.kind==='weapon');
   if(!sys)fail('Missing physical weapon system');
   if(!uint(sys.powerRequired))fail('Missing source power requirement for '+m.id);
   additionalPower+=card.powerRequired-sys.powerRequired;
   sys.weaponCardId=id;sys.powerRequired=card.powerRequired;
  }
  counts.set(id,(counts.get(id)??0)+1);
 }
 n.weapons=[...counts].map(([id,mounts])=>({...cards.get(id),id,mounts}));
 // WotA pp57–58 specifies replacement weapons, but no revised reactor output.
 // Conservative derived power policy: keep original generation and subtract
 // the additional weapon load. Preserve every original physical track.
 if(Number.isSafeInteger(h.extraPower))n.extraPower=h.extraPower-additionalPower;
 n.historicalRefitOf=h.id;
 if(n.limitedDeploymentPercent!=null)n.limitedDeploymentFamily=h.limitedDeploymentFamily??h.id;
 n.scsImage='/images/'+n.id+'-v1-schematic.svg';
 n.specialNotes=[...(h.specialNotes??[]),'Primordial: first pilot hit ignored; pain per 20 damage or destroyed tendril capacity; telepathic immunity except Triad, Mindriders and Lorien.'];
 if(Number.isSafeInteger(h.extraPower))n.specialNotes.push('Derived power interpretation: original output unchanged; weapon replacement consumes '+additionalPower+' additional power.');
 n.reuseModel=!!n.modelUrl;
 n.selectable=false;n.automaticCombatReady=false;n.completeForAutomaticCombat=false;
 n.verification={...n.verification,readyForCombat:false,activationBlocked:['Derived Primordial SCS and power balance not yet reviewed','Shadow battle acceptance outstanding']};
 delete n.activationEvidence;delete n.variantOf;delete n.deployment; // eligible sources are base hulls; retain other printed restrictions.
 return n;
}

export function primordialProfileIssues(h){
 if(!h?.shadow?.primordial&&shadowSource(h)?.era!=='Primordial'&&!h?.primordialUpgrade)return [];
 const s=shadowSource(h),issues=[],bad=(path,message)=>issues.push({path,message});
 const additionalPoints=h.shadowEnhancements?.points??0;
 if(!uint(additionalPoints))bad('shadowEnhancements.points','Invalid enhancement valuation');
 if(!hasPrimordialShadow(h))bad('shadow.primordial','Requires source-locked native or derived Primordial Shadow vessel');
 if(h.serviceLabel!=='Primordial')bad('serviceLabel','Primordial label required');
 if(s?.era==='Primordial'){
  if(h.primordialUpgrade||h.combatPoints!==s.points+additionalPoints||h.initiativeBonus!==3)bad('primordialUpgrade','Native Battle Cruiser statistics already include Primordial benefits');
  if(h.limitedDeploymentPercent!==33)bad('limitedDeploymentPercent','Printed Battle Cruiser restriction is 33%');
 }else if(s?.upgrade){
  if(h.combatPoints!==s.points*6/5+additionalPoints||h.primordialUpgrade?.upgradePoints!==s.points/5||h.class!==s.class||h.initiativeBonus!==s.initiativeBonus+1)bad('primordialUpgrade','Wrong source upgrade valuation or class');
  if(h.weaponMounts?.some(m=>m.weaponId==='light-molecular-slicer-beam')||h.primordialUpgrade?.weaponUpgrades?.some(u=>upgrades[u.from]!==u.to||!h.weaponMounts?.some(m=>m.id===u.mountId&&m.weaponId===u.to)))bad('primordialUpgrade.weaponUpgrades','Apply the slicer replacements exactly once');
 }
 return issues;
}

export function shadowPain(h,damage,tendrilLoss=0){if(!uint(damage)||!uint(tendrilLoss))fail('Invalid Shadow pain damage');return Math.floor((damage+tendrilLoss)/(hasPrimordialShadow(h)?20:10));}

export function primordialPilotProtection(h,damage,system,penetrating){
 if(!uint(penetrating))fail('Invalid penetrating damage');
 const ignored=hasPrimordialShadow(h)&&system?.kind==='pilot'&&penetrating>0&&damage.primordialPilotHitIgnored!==true?1:0;
 return {penetrating:penetrating-ignored,ignored,...(ignored?{primordialPilotHitIgnored:true}:{})};
}

export function primordialTelepathVulnerability(h,attacker){
 if(!hasPrimordialShadow(h))return true;
 return ['triad','mindriders','lorien'].includes(attacker?.telepathTradition);
}

export function shadowTelepathCost(h,rating){
 if(h?.shadow?.integratedPilot!==true||!uint(rating)||rating>15)fail('Requires Shadow vessel and verified P-rating (0–15)');
 return rating*50;
}

export function validateShadowEra(h,era){
 if(!['ancient','primordial'].includes(era))fail('Invalid First One age');
 const s=shadowSource(h);
 if(era==='primordial'&&s?.excludedPrimordial)fail(s.name+' is unavailable in the Primordial timeframe');
 return true;
}

export function reviewedShadowDeploymentHull(h){
 return isNativePrimordial(h)?{...h,limitedDeploymentPercent:33}:h;
}

export function autonomousShadowModifiers(f){
 return f?.flightType==='shadow-medium-fighter-v2-2e-sf'&&f.shadowAutonomous===true?{initiative:-3,offensive:-2}:{initiative:0,offensive:0};
}

function diffuserPair(h,portId,starboardId){
 const ds=h?.shadow?.diffusers;
 if(!Array.isArray(ds)||!h.shadow?.primaryOnly)fail('Shadow ship diffuser configuration required');
 const p=ds.find(d=>d.systemId===portId&&d.side==='port'),s=ds.find(d=>d.systemId===starboardId&&d.side==='starboard');
 if(!p||!s||!uint(p.dischargeRate)||p.dischargeRate<1||p.dischargeRate!==s.dischargeRate||!Array.isArray(p.tendrils)||!Array.isArray(s.tendrils)||p.tendrils.map(t=>t.capacity).sort((a,b)=>a-b).join(',')!==s.tendrils.map(t=>t.capacity).sort((a,b)=>a-b).join(','))fail('Choose a symmetric port/starboard diffuser pair');
 return [p,s];
}

export function diffuserIncreaseQuote(h,{portId,starboardId,increase}){
 const [p,s]=diffuserPair(h,portId,starboardId);
 if(!uint(increase)||increase<1||increase>5)fail('A diffuser pair may gain 1–5 discharge points');
 const prior=h.shadowEnhancements?.diffuserIncreases??[];
 if(prior.some(x=>[portId,starboardId].some(id=>[x.portId,x.starboardId].includes(id))))fail('Combine all increases into one original-base purchase per pair');
 const newRate=p.dischargeRate+increase,points=5*Array.from({length:increase},(_,i)=>p.dischargeRate+i+1).reduce((a,b)=>a+b,0);
 return {portId,starboardId,increase,oldRate:p.dischargeRate,newRate,points};
}

export function additionalTendrilQuote(h,{portId,starboardId,capacity}){
 const [p,s]=diffuserPair(h,portId,starboardId);
 if(h.shadowEnhancements?.additionalTendrils)fail('Only one additional tendril pair per ship');
 const all=h.shadow.diffusers.flatMap(d=>d.tendrils.map(t=>t.capacity));
 if(!all.length||all.some(n=>!uint(n)||!n)||![5,10,15].includes(capacity)||capacity>Math.min(...all))fail('Extra tendril capacity exceeds printed minimum or allowed values');
 return {portId,starboardId,capacity,rate:p.dischargeRate,points:capacity*p.dischargeRate};
}

export function planShadowEnhancements(h,{diffuserIncreases=[],additionalTendrils=null}={}){
 if(!Array.isArray(diffuserIncreases)||h.shadowEnhancements)fail('Enhancements are selected once against the standard layout');
 if(!diffuserIncreases.length&&!additionalTendrils)fail('Select at least one Shadow enhancement');
 const n=copy(h),used=new Set(),increases=[];let points=0;
 for(const r of diffuserIncreases){
  const q=diffuserIncreaseQuote(n,r);
  if([q.portId,q.starboardId].some(id=>used.has(id)))fail('A diffuser pair cannot be enhanced twice');
  used.add(q.portId);used.add(q.starboardId);increases.push(q);points+=q.points;
  for(const d of n.shadow.diffusers.filter(d=>[q.portId,q.starboardId].includes(d.systemId)))d.dischargeRate=q.newRate;
 }
 let extra=null;
 if(additionalTendrils){
  extra=additionalTendrilQuote(n,additionalTendrils);points+=extra.points;
  const ids=new Set(n.shadow.diffusers.flatMap(d=>[d.systemId,...d.tendrils.map(t=>t.id)]));
  for(const d of n.shadow.diffusers.filter(d=>[extra.portId,extra.starboardId].includes(d.systemId))){
   const id=d.systemId+':extra-tendril';if(ids.has(id))fail('Duplicate extra tendril ID');
   d.tendrils.push({id,capacity:extra.capacity});
  }
 }
 n.shadowEnhancements={diffuserIncreases:increases,additionalTendrils:extra,points,source:'Wars of the Ancients pp58–59'};
 n.combatPoints+=points;
 // Distinguish draft identities from the parent; the final importer assigns
 // a source-reviewed ID tied to the actual enhanced SCS and its fingerprint.
 n.id=h.id+'-enhanced-'+increases.map(q=>encodeURIComponent(q.portId)+'-'+encodeURIComponent(q.starboardId)+'-'+q.increase).concat(extra?['tendrils-'+encodeURIComponent(extra.portId)+'-'+encodeURIComponent(extra.starboardId)+'-'+extra.capacity]:[]).join('_');
 n.name=h.name+' (Enhanced)';n.selectable=false;n.automaticCombatReady=false;n.completeForAutomaticCombat=false;
 n.verification={...n.verification,readyForCombat:false,activationBlocked:['Enhanced diffuser labels and tendril SCS geometry require source review']};delete n.activationEvidence;
 return n;
}

export function shadowPrimordialRoster(){
 return Object.entries(sources).filter(([,s])=>s.upgrade||s.era==='Primordial').map(([sha256,s])=>({name:s.name,sourceSha256:sha256,native:s.era==='Primordial',basePoints:s.points,combatPoints:s.upgrade?s.points*6/5:s.points,initiativeBonus:s.upgrade?s.initiativeBonus+1:3,...(s.limitedDeploymentPercent?{limitedDeploymentPercent:s.limitedDeploymentPercent}:{})}));
}
// An autonomous flight does not occupy carrier structure. Determine control
// from authoritative presence of the spawning capital ship rather than from
// fighter-submitted status, with a distinct opt-in scenario deployment mode.
export function shadowFighterControl(f,carriers,carrierAvailable){
 if(f?.flightType!=='shadow-medium-fighter-v2-2e-sf')return f;
 if(!Array.isArray(carriers)||typeof carrierAvailable!=='function')fail('Authoritative carrier presence required');
 const parent=carriers.find(u=>u.id===f.carrierId);
 const autonomous=!parent||!carrierAvailable(parent,f);
 return {...f,shadowAutonomous:autonomous};
}
export function autonomousShadowPurchase(count){
 if(!uint(count)||count<1||count>6)fail('Autonomous Shadow flight must contain 1–6 fighters');
 return {count,points:count*150,linkedStructureBoxes:0,initiativeBonus:17,offensiveBonus:6};
}

export function shadowEnhancementIssues(h){
 if(h?.shadowEnhancements===undefined)return [];
 try{
  const e=h.shadowEnhancements;
  if(!e||!uint(e.points)||!Array.isArray(e.diffuserIncreases))fail('Missing enhancement purchase record');
  const before=copy(h);delete before.shadowEnhancements;
  if(!uint(before.combatPoints)||before.combatPoints<e.points)fail('Invalid enhancement points');
  before.combatPoints-=e.points;
  const extra=e.additionalTendrils??null;
  if(extra){
   for(const id of [extra.portId,extra.starboardId]){
    const d=before.shadow.diffusers.find(x=>x.systemId===id),t=d?.tendrils.filter(x=>x.id===id+':extra-tendril')??[];
    if(t.length!==1||t[0].capacity!==extra.capacity)fail('Missing added tendril');
    d.tendrils=d.tendrils.filter(x=>x.id!==id+':extra-tendril');
   }
  }
  for(const q of e.diffuserIncreases){
   for(const id of [q.portId,q.starboardId]){
    const d=before.shadow.diffusers.find(x=>x.systemId===id);
    if(!d||d.dischargeRate!==q.newRate)fail('Diffuser rating differs from purchase');
    d.dischargeRate=q.oldRate;
   }
  }
  const plan=planShadowEnhancements(before,{diffuserIncreases:e.diffuserIncreases.map(({portId,starboardId,increase})=>({portId,starboardId,increase})),additionalTendrils:extra?{portId:extra.portId,starboardId:extra.starboardId,capacity:extra.capacity}:null});
  const want=plan.shadowEnhancements;
  if(want.points!==e.points||JSON.stringify(want.diffuserIncreases)!==JSON.stringify(e.diffuserIncreases)||JSON.stringify(want.additionalTendrils)!==JSON.stringify(extra)||JSON.stringify(plan.shadow.diffusers)!==JSON.stringify(h.shadow.diffusers))fail('Inconsistent Shadow enhancement purchase or layout');
  return [];
 }catch(err){return [{path:'shadowEnhancements',message:err.message}];}
}

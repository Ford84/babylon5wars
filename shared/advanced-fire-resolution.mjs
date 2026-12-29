import {isBlastWeapon,blastAmmoTypes,blastProfile} from './freedom-refit-weapon-rules.mjs';
import {weaponTypeForRecord} from './weapon-types.mjs';
import {weaponTechnologyOrigin} from './first-one-technology.mjs';
import {weaponForMode} from './weapon-mode-profile.mjs';
import {checkMountArc,lineOfSight} from './weapon-targeting.mjs';
// Advanced ship-fire adapters. These work on reviewed cards and immutable
// snapshots. Catalogue activation and small-craft stack prompts are separate.
import {prepareAdvancedWeapon} from './advanced-weapon-profiles.mjs';
import {rateReadiness,variableRate,selectedFiringOption} from './weapon-rate-of-fire.mjs';
import {resolvePulse} from './pulse-fire.mjs';
import {sustainedShot,resolveSustainedShot,recordSustainedDefences,resetSustainedAfterNormalShot} from './sustained-fire.mjs';
import {absorbShieldVolleys} from './shields.mjs';
import {adaptiveProtection} from './adaptive-armour.mjs';
const fail=m=>{throw new RangeError(m)};
export function advancedFireReadiness({weapon,trial,mountId,gun=1,turn,order={},conditions}){
 const mode=order.mode??weapon.modes[0],state=trial.advancedSystems?.sustained?.[mountId];
 weapon=weaponForMode(weapon,mode);
 if(isBlastWeapon(weapon.id)){
  const ammo=trial.weaponReadiness?.[mountId]?.[gun]?.ammo,type=order.ammoType??'basic';
  if(!blastAmmoTypes(weapon.id).includes(type)||!Number.isInteger(ammo?.[type])||ammo[type]<=0)return {ready:false,reason:'Selected blast ammunition unavailable'};
 }
 if(mode==='Sustained'){
  if(!state)return {ready:false,reason:'Missing sustained state'};
  if(state.turn!==turn)return {ready:false,reason:'Sustained state is from another turn'};
  const cfg=prepareAdvancedWeapon(weapon).sustained;
  if(!conditions)return {ready:false,reason:'Verified sustained arc and target required'};
  const shot=sustainedShot(cfg,state,conditions);
  return {ready:shot.allowed,reason:shot.reason??null,automaticHit:shot.automaticHit===true,sustained:true};
 }
 if(state?.active)return {ready:false,reason:'Sustained attack must finish before normal fire'};
 if(state?.cooldownTurn===turn||state&&state.turn===turn&&!state.online)return {ready:false,reason:'Sustained weapon offline or cooling down'};
 return rateReadiness({weapon,history:trial.weaponReadiness?.[mountId]?.[gun],turn,order});
}
export function buildPulseDamage({weapon,rateOfFireTurns,targetNumber,attackRoll,volleyRoll,pulseDamageDice=null,shield=null,adaptiveArmour=null,damageLoss=0,automaticHit=false,sourceProfile=null,ammoType='basic'}){
 const hybrid=!!weapon.modeProfiles;weapon=weaponForMode(weapon,'Pulse');if(hybrid)rateOfFireTurns??=weapon.armingTurns;
 let profile=prepareAdvancedWeapon(weapon).pulse;
 const blast=isBlastWeapon(weapon.id);
 if(blast){if(!blastAmmoTypes(weapon.id).includes(ammoType))fail('Invalid blast ammunition');const bp=blastProfile(weapon.id);profile={...profile,damage:bp.damage+(ammoType==='penetrating'?bp.penetratingBonus:0),grouping:ammoType==='cluster'?4:5,maximum:bp.maximum};}
 if(!profile)fail('Not a pulse weapon');
 // Older resolved attacks omitted the rate for fixed-interval cards. Only
 // those cards have an unambiguous source-backed fallback; variable-rate
 // attacks must retain their server-selected interval for deterministic replay.
 const resolvedTurns=rateOfFireTurns??(!variableRate(weapon)?selectedFiringOption(weapon).turns:null);
 const option=weapon.firingOptions.find(o=>o.turns===resolvedTurns)?.pulse;
 if(!option)fail('Invalid pulse rate of fire');
 const kind=option.volleyCountBonus?'normal':'rapid';
 // Automatic collateral hits have no to-hit margin; roll the base pulse count.
 const result=resolvePulse({profile,extraVolleyBonus:blast&&ammoType==='cluster'?1:0,option:kind,targetNumber:automaticHit?1:targetNumber,attackRoll:automaticHit?1:attackRoll,volleyRoll});
 if(!Number.isInteger(damageLoss)||damageLoss<0)fail('Invalid pulse damage critical');
 // Linked pulse mounts share the attack and count roll. The printed pulse
 // maximum applies to each gun, and every resulting pulse is a separate volley.
 const guns=weapon.linkedGuns??1;
 if(!Number.isSafeInteger(guns)||guns<1)fail('Invalid linked gun count');
 let perPulse=result.volleys.map(v=>Math.max(1,v.damage-damageLoss));
 if(option.damageDice){
  const {count,sides,bonus}=option.damageDice,expected=result.count*guns;
  if(!Array.isArray(pulseDamageDice)||pulseDamageDice.length!==expected||pulseDamageDice.some(row=>!Array.isArray(row)||row.length!==count||row.some(n=>!Number.isSafeInteger(n)||n<1||n>sides)))fail('Invalid pulse damage dice journal');
  perPulse=pulseDamageDice.map(row=>bonus+row.reduce((n,v)=>n+Math.max(1,v-damageLoss),0));
 }
 const raw=option.damageDice?perPulse:Array.from({length:guns},()=>perPulse).flat();
 const defence=shield&&weapon.shieldBypass!=='tri-phasic'?absorbShieldVolleys({shield},raw,{mode:'pulse'}):{damage:raw,absorbed:raw.map(()=>0)};
 const type=weaponTypeForRecord(weapon),category=type.classes??type.id;
 return {weaponId:weapon.id,...(sourceProfile?{weaponOrigin:weaponTechnologyOrigin(weapon,sourceProfile)}:{}),mode:'Pulse',pulse:true,rateOfFireTurns:resolvedTurns,volleyRoll,dice:[volleyRoll],dieSides:option.baseDice.sides,pulseCount:raw.length,bonus:result.bonus,raw:raw.reduce((a,b)=>a+b,0),damage:defence.damage.reduce((a,b)=>a+b,0),pulseVolleys:defence.damage,shieldAbsorbed:defence.absorbed.reduce((a,b)=>a+b,0),adaptiveArmour:adaptiveArmour?adaptiveProtection(adaptiveArmour,category,{triPhasic:weapon.shieldBypass==='tri-phasic'}):0,weaponCategory:type.id,...(type.classes?{weaponClasses:type.classes}:{}),raking:null,piercing:false,plasma:type.armourMode==='half',matter:type.overkill==='discard'};
}
export function sustainedConditions({targetId,inArc,lineOfSight,movementQualified}){
 return {targetId,inArc:inArc===true,lineOfSight:lineOfSight===true,movementQualified:movementQualified===true};
}
// A continuation shares its first-shot identity; paid defences are read
// from the immutable pre-fire snapshot rather than mutable damage tracks.
export function sustainedDamage({weapon,trial,mountId,targetId,damage,shield,adaptiveArmour}){
 const state=trial.advancedSystems?.sustained?.[mountId];
 if(!state)fail('Missing sustained state');
 const used=state.active?.usedDefences??[];
 const key=id=>'shield:'+targetId+':'+id;
 const r=shield?absorbShieldVolleys({shield},[damage.damage],{mode:'sustained',usedDefences:used,targetId}):{damage:[damage.damage],absorbed:[0],usedDefences:used};
 const type=weaponTypeForRecord(weapon,'Sustained'),cat=type.classes??type.id;
 return {...damage,mode:'Sustained',damage:r.damage[0],shieldAbsorbed:r.absorbed[0],adaptiveArmour:adaptiveArmour?adaptiveProtection(adaptiveArmour,cat,{triPhasic:weapon.shieldBypass==='tri-phasic'}):0,previousArmourPaid:used.filter(k=>k.startsWith('armour:'+targetId+':')).map(k=>k.slice(('armour:'+targetId+':').length)),usedDefences:r.usedDefences,exposureTurn:state.turn-(state.active?.shots??0),weaponCategory:type.id,...(type.classes?{weaponClasses:type.classes}:{})};
}
export function commitAdvancedFire(trial,{weapon,mountId,mode,targetId,conditions,hit,misfired=false,damage,trace=[]}){
 const state=trial.advancedSystems?.sustained?.[mountId];if(!state)return;
 if(mode!=='Sustained'){trial.advancedSystems.sustained[mountId]=resetSustainedAfterNormalShot(state);return;}
 const cfg=prepareAdvancedWeapon(weapon).sustained;
 let n=resolveSustainedShot(cfg,state,conditions,hit,{misfired});
 const keys=[...(damage?.usedDefences??[]),...trace.filter(x=>x.armour>0||x.adaptiveArmour>0).map(x=>'armour:'+targetId+':'+x.systemId)];
 if(hit&&keys.length)n=recordSustainedDefences(n,keys);
 trial.advancedSystems.sustained[mountId]=n;
}

// Only server-generated movement records can qualify a continuation. A
// missing record never grants an automatic hit. Stage 11E produces records.
export function verifiedSustainedConditions({source,target,mount,turn,blockingHexes=[],terrainVerified=true}){
 const trial=source.private_state?.trial;
 const record=trial?.advancedSystems?.sustainedMovement?.[mount.id];
 return sustainedConditions({targetId:target.id,inArc:checkMountArc({shooter:source,target,arc:mount.arc,sameHexPrevious:record?.turn===turn&&record.targetId===target.id?record.approach??null:null}).allowed,
 lineOfSight:terrainVerified&&!target.withdrawn&&lineOfSight({shooter:source,target,blockingHexes}).clear,
 movementQualified:record?.turn===turn&&record.targetId===target.id&&record.qualified===true});
}
export function advancedModeForCard(weapon,mode){
 // Card-specific advanced profiles still require the reviewed arming and
 // damage definitions. Hull selection remains gated independently.
 if(!weapon?.modes?.includes(mode))return null;
 if(mode==='Pulse'&&weapon.firingOptions?.some(o=>o.pulse))return {resolution:'pulse',hitModifier:0};
 if(mode==='Sustained'&&Number.isInteger(weapon.sustainedTurns))return {resolution:'sustained',hitModifier:0};
 return null;
}
export function pulseVolleyPlan(damage){return damage.pulseVolleys.map(d=>({damage:d,chart:null})).filter(p=>p.damage>0);}

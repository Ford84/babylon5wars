import {commitFixedGateDamage,neutralFixedGateTargets,neutralGateChoice} from './fixed-gate-targets.mjs';
import {ballisticInterceptionValue} from './ai-ballistic-value.mjs';
export {expectedSaturationHits,saturationInterceptionValue} from './ai-ballistic-value.mjs';
import {mergeShadowPolarityHistory} from './shadow-fighter-bombs.mjs';
import {segmentedAttackId} from './shadow-slicer.mjs';
import {isFullSlicer,slicerDefensiveRating} from './shadow-stage6-weapons.mjs';
import {releaseCancelledModernOrders} from './vorlon-combat-bridge.mjs';
import {modernShotCard} from './vorlon-modern-weapons.mjs';
import {commitAdvancedFire} from './advanced-fire-resolution.mjs';
import {weaponForMode} from './weapon-mode-profile.mjs';
import {advancePiercingMissile} from './ballistic-piercing.mjs';
import {advanceFlashMissile,photonFlashResult} from './ballistic-flash.mjs';
import {recordHarmHit,multiwarheadCount,recordChaffHit} from './ship-missile-technology.mjs';
import {rollDice} from './dice.mjs';
import {nonStackingInterceptionGroup,retainFighterInterception} from './interception-policy.mjs';
import {cssOf} from './chameleon-combat.mjs';
import {chameleonDisguised} from './chameleon-sensors.mjs';
import {cssImpactAlias} from './chameleon-ballistics.mjs';
import {hasBattleChameleon,refreshBattleChameleons} from './battle-chameleon.mjs';
import {resolveCSSGroupedTier,prepareCSSGroupedTier,replayCSSGroupedTier} from './chameleon-grouped-tier.mjs';
import {queueCSSGroupedDamage} from './chameleon-private-phase.mjs';
import {lightTorpedoSalvo} from './fighter-ballistic.mjs';
import {podCollateralHost,ballisticCollateralAttack} from './pod-collateral.mjs';
import {shieldForAttack,sensorProfile} from './advanced-defences.mjs';
import {defensiveInterceptRating} from './defensive-targeting-rules.mjs';
import {isBallisticCraft,expandBallisticSalvo,prepareBallisticCraftAttack,advanceBallisticCraftAttack} from './ballistic-craft-impact.mjs';
import {fighterFlightStatus,fighterFlightData} from './centauri-combat-data.mjs';
import {shuttleDamageState,applyShuttleDamageState} from './flyer-shuttle.mjs';
import {stampFighterDamage} from './fighter-combat.mjs';
import {improvedDefensiveFire} from './first-one-supplementary.mjs';
import {weaponTechnologyOrigin,hasFirstOneCapability} from './first-one-technology.mjs';
// Authoritative ballistic ship tier, resolved before conventional ship fire.
// Ballistic and conventional defensive allocations share the same reserve pool.
import {ballisticDistance,ballisticImpact} from './ballistic-weapons.mjs';
import {ballisticSalvoProfile,ballisticWeaponOrigin,isExplosiveMineSalvo} from './ballistic-profiles.mjs';
import {ballisticOriginSource,prepareBallisticShipAttack,advanceBallisticShipAttack,ballisticShipPreview} from './ballistic-ship-impact.mjs';
import {hullProfile} from './hull-registry.mjs';
import {effectiveCondition,projectTrial} from './ship-condition.mjs';
import {checkMountArc,facingDirections} from './weapon-targeting.mjs';
import {guardianCanProtect} from './guardian-array.mjs';
import {shieldSelectionForAttack,applyExposure} from './advanced-defences.mjs';
const fail=m=>{throw new RangeError(m);};
const trial=x=>x.private_state.trial;
const gunKey=segmentedAttackId;
const record=(s,type,details)=>s.journal.push({turn:s.turn,phase:s.phase,type,...details});
const active=(s,t)=>s&&!s.withdrawn&&(isBallisticCraft(s)?s.status==='deployed'&&(s.kind!=='fighter-flight'||fighterFlightStatus(s).activeCount>0):!effectiveCondition(trial(s),t).shipDestroyed);
export function incomingBallisticShips(s,units,playerId){
 return (s.ballisticSalvos??[]).filter(a=>a.turn===s.turn&&!a.proximity&&!a.cancelled&&!a.resolved).flatMap(a=>{if(a.missileType!=='M')return expandBallisticSalvo(a);const target=units.find(u=>u.id===a.targetId);if(target?.kind!=='fighter-flight')return [];return expandBallisticSalvo({...a,count:multiwarheadCount(a,fighterFlightStatus(target).activeCount)}).filter(x=>x.count>0);}).flatMap(salvo=>{
  const current=units.find(u=>u.id===salvo.sourceId),source=lightTorpedoSalvo(salvo)?{...(current??salvo.sourceSnapshot),ballisticOtherFire:Object.values(s.fighterOrders??{}).flat().some(o=>o.attackerId===salvo.sourceId&&!(o.weaponId==='tail'&&fighterFlightData((current??salvo.sourceSnapshot).flightType).tailWeapon))}:isExplosiveMineSalvo(salvo)?salvo.sourceSnapshot:current,target=units.find(u=>u.id===salvo.targetId);
  if(!source||!target||(!target.private_state?.trial&&!isBallisticCraft(target))||!active(target,s.turn)||playerId&&target.owner_id!==playerId)return [];
  const impact=ballisticImpact(salvo,target,ballisticSalvoProfile(salvo));
  if(!impact.eligible)return [];
  const origin=ballisticOriginSource(salvo,source,target,s.lastHexEntry??{});
  const aspect=facingDirections(origin,target,{sameHexPrevious:origin.sameHexPrevious[target.id]});
  const shield=isBallisticCraft(target)?{requiresChoice:false,choices:[]}:shieldSelectionForAttack({attacker:origin,target,turn:s.turn,range:impact.distance});
  return [{salvo,source,target,origin,aspect,shield}];
 });
}
function reserves(s,playerId){return (s.declarations??[]).filter(d=>d.playerId===playerId).flatMap(d=>d.fire.shots.filter(x=>x.role==='defensive'));}
function rating(entry,reserve,units,turn){
 const defender=units.find(u=>u.id===reserve.shipId);
 if(!active(defender,turn))return null;
 const hull=hullProfile(trial(defender).libraryId),mount=hull.weaponMounts.find(m=>m.id===reserve.mountId),weapon=reserve.vorlon?modernShotCard(reserve,null):weaponForMode(hull.weapons.find(w=>w.id===mount?.weaponId),reserve.mode);
 if(!mount||!Number.isInteger(weapon?.intercept)||weapon.intercept>=0)return null;
 const c=effectiveCondition(trial(defender),turn);
 const prongs=reserve.vorlon?.mountIds??[mount.id];
 if(c.powerOff||c.commandDisabled||prongs.some(id=>c.destroyedSystems.includes(id)||trial(defender).powerAllocation?.deactivated?.includes(id))||!reserve.vorlon&&c.weapons[mount.id]?.destroyedGuns?.includes(reserve.gun))return null;
 const previous=entry.origin.sameHexPrevious[entry.target.id];
 const legal=prongs.every(id=>{const m=hull.weaponMounts.find(m=>m.id===id);return defender.id===entry.target.id?checkMountArc({shooter:defender,target:entry.origin,arc:m?.arc,sameHexPrevious:previous?{shooter:previous.target,target:previous.shooter}:null}).allowed:guardianCanProtect({defender,source:entry.origin,target:entry.target,mount:m});});
 return legal?defensiveInterceptRating(hull,mount.id,isFullSlicer(weapon)?slicerDefensiveRating(reserve.slicerDice,reserve.slicerConstant):weapon.intercept):null;
}
function automaticBallisticIntercept(entry,reserve,units,scenario={}){
 const defender=units.find(u=>u.id===reserve.shipId);if(!defender||isBallisticCraft(defender))return false;
 const dh=hullProfile(trial(defender).libraryId),ah=sensorProfile(entry.source);
 const mount=dh.weaponMounts.find(m=>m.id===reserve.mountId),weapon=reserve.vorlon?modernShotCard(reserve,null):weaponForMode(dh.weapons.find(w=>w.id===mount?.weaponId),reserve.mode);
 const incoming={category:'ballistic',technologyOrigin:ballisticWeaponOrigin(entry.salvo,ah)};
 return improvedDefensiveFire({defenderProfile:dh,incomingWeapon:incoming,defensiveWeapon:weapon,attackerProfile:ah,options:scenario.firstOneRules??{}}).automaticIntercept;
}
export function ballisticFighterAttacks(s,units,playerId){return incomingBallisticShips(s,units,playerId).map(e=>({id:e.salvo.id,count:e.salvo.count,...(saturationDefenceEstimate(e,s,units)??{}),source:e.source,target:e.target,ballistic:true,technologyOrigin:ballisticWeaponOrigin(e.salvo,sensorProfile(e.source)),launchHex:e.origin,interceptable:true,sameHexPrevious:e.origin.sameHexPrevious[e.target.id]?{shooter:e.origin.sameHexPrevious[e.target.id].target,target:e.origin.sameHexPrevious[e.target.id].shooter}:null}));}
export function ballisticDefenceView(s,units,playerId){
 return incomingBallisticShips(s,units,playerId).map(e=>({
 id:e.salvo.id,mode:e.salvo.mode,sameHexPrevious:e.origin.sameHexPrevious[e.target.id]?{shooter:e.origin.sameHexPrevious[e.target.id].target,target:e.origin.sameHexPrevious[e.target.id].shooter}:null,sourceId:e.source.id,targetId:e.target.id,sourceLabel:e.source.label,targetLabel:e.target.label,count:e.salvo.count,origin:e.salvo.origin,
 aspectChoices:e.aspect.requiresChoice?e.aspect.choices??[]:[],requiresAspect:e.aspect.requiresChoice,
 shieldChoices:e.shield.requiresChoice?e.shield.choices:[],automaticIntercept:reserves(s,playerId).some(r=>rating(e,r,units,s.turn)!==null&&automaticBallisticIntercept(e,r,units,s.scenario)),allowedGuns:reserves(s,playerId).filter(r=>rating(e,r,units,s.turn)!==null).map(gunKey)
 }));
}
export function validateBallisticDefence(s,units,playerId,{assignments=[],directions={},shieldChoices={},ordinaryAssignments=[]}={}){
 if(!Array.isArray(assignments)||!directions||typeof directions!=='object'||Array.isArray(directions)||!shieldChoices||typeof shieldChoices!=='object'||Array.isArray(shieldChoices))fail('Invalid ballistic defence');
 const entries=incomingBallisticShips(s,units,playerId),view=ballisticDefenceView(s,units,playerId);
 const used=new Set(ordinaryAssignments.map(gunKey)),out=[];
 if(Object.keys(directions).some(id=>!view.some(e=>e.id===id&&e.requiresAspect))||view.some(e=>e.requiresAspect&&!e.aspectChoices.includes(directions[e.id])))fail('Choose a verified ballistic incoming aspect');
 if(Object.keys(shieldChoices).some(id=>!view.some(e=>e.id===id&&e.shieldChoices.length))||view.some(e=>e.shieldChoices.length&&!e.shieldChoices.some(c=>c.id===shieldChoices[e.id])))fail('Choose each overlapping ballistic shield');
 for(const a of assignments){
  const r=reserves(s,playerId).find(x=>gunKey(x)===gunKey(a)),e=entries.find(x=>x.salvo.id===a.attackId);
  if(!r||!e||used.has(gunKey(r)))fail('Ballistic interception needs a unique reserved gun');
  let base=rating(e,r,units,s.turn);if(base===null)fail('Gun cannot intercept this launch hex');
  const automaticIntercept=automaticBallisticIntercept(e,r,units,s.scenario);if(automaticIntercept)base=0;
  const defender=units.find(u=>u.id===r.shipId),hull=hullProfile(trial(defender).libraryId),mount=hull.weaponMounts.find(m=>m.id===r.mountId),weapon=r.vorlon?modernShotCard(r,null):weaponForMode(hull.weapons.find(w=>w.id===mount.weaponId),r.mode),nonStackingGroup=nonStackingInterceptionGroup(weapon);
  used.add(gunKey(r));out.push({shipId:r.shipId,mountId:r.mountId,gun:r.gun,...(r.slicerSegment!==undefined?{slicerSegment:r.slicerSegment}:{}),attackId:e.salvo.id,gunId:gunKey(r),base,...(automaticIntercept?{automaticIntercept:true}:{}),...(nonStackingGroup?{nonStackingGroup}:{})});
 }
 return {assignments:out,directions:{...directions},shieldChoices:{...shieldChoices}};
}
export function filterAfterBallistics(s){
 const spent=new Set(s.defences.flatMap(d=>(d.ballistic?.assignments??[]).map(gunKey)));
 const ships=new Map(s.ships.map(x=>[x.id,x]));
 const units=new Map([...s.ships,...neutralFixedGateTargets(s),...(s.fighterFlights??[]),...(s.shuttles??[])].map(x=>[x.id,x]));
 const liveUnit=id=>active(units.get(id),s.turn);
 for(const d of s.defences)for(const a of d.ballistic?.assignments??[]){
  const t=trial(ships.get(a.shipId)),history=t.weaponReadiness?.[a.mountId]?.[a.gun];if(history)history.lastFiredTurn=s.turn;
  const h=hullProfile(t.libraryId),m=h.weaponMounts.find(m=>m.id===a.mountId),card=h.weapons.find(w=>w.id===m?.weaponId);if(card?.modeProfiles&&t.advancedSystems?.sustained?.[a.mountId]&&!t.advancedSystems.sustained[a.mountId].completed)commitAdvancedFire(t,{weapon:card,mountId:a.mountId,mode:'Pulse',hit:false});
 }
 const liveGun=x=>{
  const ship=ships.get(x.shipId);if(!active(ship,s.turn)||spent.has(gunKey(x)))return false;
  const c=effectiveCondition(trial(ship),s.turn);
  return !c.powerOff&&!c.commandDisabled&&(x.vorlon?x.vorlon.mountIds.every(id=>!c.destroyedSystems.includes(id)):!c.destroyedSystems.includes(x.mountId)&&!c.weapons[x.mountId]?.destroyedGuns?.includes(x.gun));
 };
 for(const d of s.declarations)d.fire.shots=d.fire.shots.filter(x=>liveGun(x)&&(x.role==='defensive'||liveUnit(x.targetId))&&(!x.targetIds||x.targetIds.every(liveUnit)));
 const keys=new Set(s.declarations.flatMap(d=>d.fire.shots.filter(x=>x.role==='offensive').map(gunKey)));
 const reserveKeys=new Set(s.declarations.flatMap(d=>d.fire.shots.filter(x=>x.role==='defensive').map(gunKey)));
 for(const d of s.defences){d.fighterUpdates=(d.fighterUpdates??[]).filter(f=>liveUnit(f.id));}
 const fighterIds=new Set(s.defences.flatMap(d=>(d.fighterAttacks??[]).filter(a=>liveUnit(a.source.id)&&liveUnit(a.target.id)).map(a=>a.id)));
 for(const d of s.defences)d.fighterAttacks=(d.fighterAttacks??[]).filter(a=>fighterIds.has(a.id));
 for(const d of s.defences){
  d.defence.assignments=d.defence.assignments.filter(a=>reserveKeys.has(gunKey(a))&&(keys.has(a.attackId)||fighterIds.has(a.attackId)));
  d.fighterModifiers=Object.fromEntries(Object.entries(d.fighterModifiers??{}).filter(([id])=>keys.has(id)||fighterIds.has(id)).map(([id,m])=>[id,retainFighterInterception(m,(flightId,slot)=>{const f=units.get(flightId);return liveUnit(flightId)&&f.kind==='fighter-flight'&&fighterFlightStatus(f).activeSlots.includes(slot);})]));
 }
 releaseCancelledModernOrders(s,spent);
}
// The tier's input snapshot stays private. Damage is applied only when every
// independent volley and defender decision is complete; all torpedoes already
// launched remain simultaneous even if their source is destroyed in the tier.
function ballisticIntercepts(s,d,id){
 return [...(d.assignments??[]).filter(a=>a.attackId===id),...s.defences.flatMap(row=>(row.ballisticFighterModifiers?.[id]?.contributions??[]).filter(a=>a.automaticIntercept===true).map(a=>({gunId:a.groupId,base:0,automaticIntercept:true})))];
}
// Public terminal outcome: never expose a concealed warhead or private CSS identity.
export function recordBallisticDispositions(s,units,results=[],css=false){
 for(const [index,a] of (s.ballisticSalvos??[]).entries()){
  if(a.turn!==s.turn||a.proximity&&!a.cancelled)continue;
  const id=css?(a.publicCSSId??'salvo-'+a.turn+'-'+(index+1)):a.id;
  if(s.journal.some(j=>j.turn===s.turn&&j.type==='ballistic_salvo_disposition'&&j.salvoId===id))continue;
  const rows=results.filter(r=>css?(r.salvoId===id||r.salvoId?.startsWith(id+'-spread-')||r.salvoId?.startsWith(id+'-sub-')):((r.salvo.id===a.id||r.salvo.parentId===a.id)&&r.salvo.targetId===a.targetId));
  const target=units.find(u=>u.id===a.targetId);
  const hits=rows.reduce((n,r)=>n+(css?r.hits??0:r.result.hits??0),0);
  const intercepted=rows.reduce((n,r)=>n+(css?r.automaticInterceptionCount??0:r.result.automaticInterceptionCount??(r.result.automaticallyIntercepted?r.salvo.count:0)),0);
  const interceptionMiss=hits===0&&rows.some(r=>css?r.missReason==='interception_modifier':Number.isFinite(r.result.roll)&&Number.isFinite(r.preview?.targetNumber)&&r.preview.breakdown?.interception<0&&r.result.roll>r.preview.targetNumber&&r.result.roll<=r.preview.targetNumber-r.preview.breakdown.interception);
  const disposition=a.cancelled?'cancelled':rows.length?(intercepted>=a.count&&!hits?'intercepted':hits?'hit':'missed'):!target||!active(target,s.turn)?'target_unavailable':!ballisticImpact(a,target,ballisticSalvoProfile(a)).eligible?'out_of_range':'no_eligible_impact';
  record(s,'ballistic_salvo_disposition',{salvoId:id,sourceId:a.sourceId,targetId:a.targetId,disposition,hits,intercepted,count:a.count,...(disposition==='missed'&&interceptionMiss?{missReason:'interception_modifier'}:{}),weaponId:a.weaponId,...(!css&&a.sourceSnapshot?.kind==='fighter-flight'&&a.name?{weaponName:a.name}:{}),...(!css&&a.missileRevealed&&a.missileType?{missileType:a.missileType}:{}),...(!css&&a.mountId?{mountId:a.mountId}:{}),...(a.origin?{origin:{q:a.origin.q,r:a.origin.r}}:{}),...(!css&&a.targetAtLaunch?{targetAtLaunch:{q:a.targetAtLaunch.q,r:a.targetAtLaunch.r}}:{}),...(target&&Number.isFinite(target.q)&&Number.isFinite(target.r)?{targetAtResolution:{q:target.q,r:target.r},...(a.origin?{distance:ballisticDistance(a.origin,target)}:{})}:{}),...(!css&&(!a.missileType||a.missileRevealed)&&Number.isFinite(a.maximumTravelRange)?{maximumTravelRange:a.maximumTravelRange}:{})});
 }
}
export function resolveBallisticShipTier(s,units,die){
 if(!(s.ballisticSalvos??[]).length||s.ballisticResolvedTurn===s.turn)return true;
 if(hasBattleChameleon(s)){
  if((s.ballisticSalvos??[]).some(a=>a.weaponId==='confederation-photon-torpedo'&&!a.cancelled&&!a.resolved))fail('Confederation photon Flash damage against Chameleon systems requires separate replay integration');
  if((s.ballisticSalvos??[]).some(a=>['confederation-ionic-rocket-pod','confederation-em-missile'].includes(a.weaponId)&&!a.cancelled&&!a.resolved))fail('Confederation ionic and EM impacts against Chameleon systems require separate replay integration');
  return resolveCSSBallisticTier(s,units,die);
 }

 if(!s.ballisticTier){
  const entries=incomingBallisticShips(s,units),attacks=[];
  for(const e of entries){
   const d=s.defences.find(d=>d.playerId===e.target.owner_id)?.ballistic??{};
   const prepare=isBallisticCraft(e.target)?prepareBallisticCraftAttack:prepareBallisticShipAttack;
   const fighterModifier=s.defences.reduce((n,d)=>n+(d.ballisticFighterModifiers?.[e.salvo.id]?.total??0),0);
   attacks.push(prepare({aspect:e.aspect,fighterModifier,salvo:e.salvo,source:e.source,target:e.target,units,turn:s.turn,firstOneRules:s.scenario?.firstOneRules??{},initial:s.ewSnapshot??units,disruptions:s.elintDisruptions??[],lastHexEntry:s.lastHexEntry??{},direction:d.directions?.[e.salvo.id],shieldId:d.shieldChoices?.[e.salvo.id],intercepts:ballisticIntercepts(s,d,e.salvo.id)},die));
   if(e.salvo.missileType==='F'||e.salvo.weaponId==='confederation-photon-torpedo'){const a=attacks.at(-1);a.flashOrigin={q:e.origin.q,r:e.origin.r,sameHexPrevious:e.origin.sameHexPrevious};a.flashJournal=[];}
   const host=isExplosiveMineSalvo(e.salvo)||e.salvo.weaponId==='confederation-photon-torpedo'||['F','P','X','C'].includes(e.salvo.missileType)?null:podCollateralHost(e.source,e.target,units,{alreadyLaunched:true});if(host&&attacks.at(-1)?.result?.automaticInterceptionCount!==e.salvo.count){const count=e.salvo.count-(attacks.at(-1)?.result?.automaticInterceptionCount??0);const a=ballisticCollateralAttack({...e,salvo:{...e.salvo,count}},units,shieldForAttack({attacker:e.origin,target:host,turn:s.turn,range:0}));attacks.push(a);record(s,'pod_ballistic_collateral',{salvoId:e.salvo.id,targetId:host.id,podId:e.target.id,hits:a.result.hits});}
  }
  for(const a of attacks)if(a.salvo.missileType==='X'&&a.result.hits>0){[a.harmRoll]=rollDice(die,6,1,{actorId:a.salvo.ownerId,unitId:a.salvo.sourceId,targetId:a.salvo.targetId,attackId:a.salvo.id,label:'HARM Sensor Disruption'});}
  s.ballisticTier={attacks,choices:{},baseSectionInitial:structuredClone(s.baseSectionChoices??{}),initial:Object.fromEntries(units.map(x=>[x.id,structuredClone(x.kind==='fighter-flight'?x:isBallisticCraft(x)?shuttleDamageState(x):trial(x).condition.damage)])),initialTrials:Object.fromEntries(units.filter(x=>x.private_state?.trial).map(x=>[x.id,structuredClone(trial(x))])),targets:Object.fromEntries(units.filter(x=>isBallisticCraft(x)||x.neutralInstallation).map(x=>[x.id,structuredClone(x)]))};
  for(const a of attacks)if(a.result.hits>0&&a.salvo.missileType){const original=s.ballisticSalvos.find(x=>x.id===a.salvo.id);if(original)original.missileRevealed=true;}
  record(s,'ballistic_attacks_rolled',{attacks:attacks.map(a=>({id:a.salvo.id,shipId:a.salvo.sourceId,targetId:a.salvo.targetId,roll:a.result.roll,hits:a.result.hits,targetNumber:a.preview.targetNumber,breakdown:a.preview.breakdown??null,...(a.result.automaticallyIntercepted?{automaticallyIntercepted:true}:{}),...(a.result.automaticInterceptionCount?{automaticInterceptionCount:a.result.automaticInterceptionCount}:{}),...(a.result.hits>0&&a.salvo.missileType?{missileType:a.salvo.missileType}:{})}))});
 }
 const tier=s.ballisticTier,states=structuredClone(tier.initial),trials=structuredClone(tier.initialTrials??Object.fromEntries(s.ships.map(x=>[x.id,trial(x)]))),outcomes=[],exposures=[],used=new Map();let ledger=structuredClone(tier.baseSectionInitial??{});
 for(let i=0;i<tier.attacks.length;i++){
  const a=tier.attacks[i],target=s.ships.find(x=>x.id===a.salvo.targetId)??tier.targets[a.salvo.targetId],key=JSON.stringify([a.salvo.sourceId,a.salvo.mountId,a.salvo.targetId]);
  if(a.salvo.missileType==='F'||a.salvo.weaponId==='confederation-photon-torpedo'){
   const r=advanceFlashMissile(a,units,states,s.turn,die,ledger);if(r.baseSectionLedger)ledger=r.baseSectionLedger;tier.attacks[i]=r.attack;Object.assign(states,r.states);outcomes.push({attackId:a.salvo.id,targetId:target.id,trace:r.trace});exposures.push(...r.exposures);
   if(!r.complete){s.ballisticPending=r.pending;const neutral=neutralGateChoice(s,r.pending,die);if(neutral){chooseBallisticDamage(s,r.pending.actorId,{attackId:r.pending.attackId,hitIndex:r.pending.hitIndex,value:neutral.value});return resolveBallisticShipTier(s,units,die);}return false;}continue;
  }
  const options={die,choices:tier.choices[a.salvo.id]??{},baseSectionLedger:ledger,turn:s.turn};
  const source=s.ships.find(x=>x.id===a.salvo.sourceId);
  const r=a.salvo.missileType==='P'?advancePiercingMissile(a,states[target.id],{...options,adaptiveArmour:trial(target).advancedSystems?.adaptiveArmour??null}):a.craft?advanceBallisticCraftAttack(a,target,states[target.id],{...options,source,usedSlots:used.get(key)??[]}):advanceBallisticShipAttack(a,states[target.id],{...options,targetTrial:trials[target.id],adaptiveArmour:trial(target).advancedSystems?.adaptiveArmour??null});
  if(a.craft&&a.salvo.mode==='normal')used.set(key,r.usedSlots);
  if(r.baseSectionLedger)ledger=r.baseSectionLedger;
  tier.attacks[i]=r.attack;states[target.id]=r.state;if(r.targetTrial)trials[target.id]=r.targetTrial;outcomes.push({attackId:a.salvo.id,targetId:target.id,trace:r.trace,...(a.harmRoll?{harmSensorLoss:a.harmRoll,effectiveTurn:s.turn+1}:{}),...(a.salvo.missileType==='C'&&a.result.hits>0?{chaff:true,chaffSource:a.salvo.sourceId}:{})});exposures.push(...r.exposures);
  if(!r.complete){s.ballisticPending=r.pending;const neutral=neutralGateChoice(s,r.pending,die);if(neutral){chooseBallisticDamage(s,r.pending.actorId,{attackId:r.pending.attackId,hitIndex:r.pending.hitIndex,value:neutral.value});return resolveBallisticShipTier(s,units,die);}return false;}
 }
 s.baseSectionChoices=ledger;
 for(const x of s.ships){
  let t=trials[x.id]??trial(x);t.condition.damage=states[x.id];
  for(const a of tier.attacks.filter(a=>a.salvo.targetId===x.id&&a.harmRoll))t=recordHarmHit(t,s.turn,a.harmRoll);
  for(const a of tier.attacks.filter(a=>a.salvo.targetId===x.id&&a.salvo.missileType==='C'&&a.result.hits>0))t=recordChaffHit(t,a.salvo.sourceId,s.turn);
  for(const e of exposures.filter(e=>e.targetId===x.id))applyExposure(t,{...e,turn:s.turn});
  x.private_state.trial=projectTrial(t,s.turn);
 }
 for(const f of s.fighterFlights??[])if(states[f.id]){const updated=stampFighterDamage(f,states[f.id],s.turn);Object.assign(f,updated);for(const reserve of s.defences.flatMap(d=>d.fighterUpdates??[]).filter(x=>x.id===f.id)){mergeShadowPolarityHistory(f,reserve);if(reserve.lastWeaponTurn!=null)f.lastWeaponTurn=Math.max(f.lastWeaponTurn??0,reserve.lastWeaponTurn);for(const [key,value] of Object.entries(reserve.weaponHistory??{}))(f.weaponHistory??={})[key]=Math.max(f.weaponHistory?.[key]??0,value);}}
 for(const f of s.shuttles??[])if(states[f.id])applyShuttleDamageState(f,states[f.id],s.turn);
 for(const x of [...(s.fighterFlights??[]),...(s.shuttles??[])])for(const a of tier.attacks.filter(a=>a.salvo.targetId===x.id&&a.salvo.missileType==='C'&&a.result.hits>0))Object.assign(x,recordChaffHit(x,a.salvo.sourceId,s.turn));
 for(const a of s.ballisticSalvos)if(!a.proximity){a.resolved=true;if(isExplosiveMineSalvo(a)){const m=s.minefield?.mines.find(m=>m.id===a.mineId);if(m){m.destroyed=true;delete m.pending;}}}
 const presented=outcomes.map(o=>{
  const a=tier.attacks.find(x=>x.salvo.id===o.attackId);
  if(!a)return o;
  const profile=ballisticSalvoProfile(a.salvo);
  const photon=photonFlashResult(a);
  if(photon)return {...o,shipId:a.salvo.sourceId,weaponId:a.salvo.weaponId,flashDamage:photon,
   damageFormula:null,volleys:[{hitIndex:1,values:[],effectiveDice:null,damage:photon.damage}]};
  return {...o,shipId:a.salvo.sourceId,damageFormula:profile.damageDice??null,volleys:(a.volleys??[]).map(v=>({hitIndex:v.hitIndex,values:v.values??[],effectiveDice:v.effectiveDice??null,damage:v.damage}))};
 });
 commitFixedGateDamage(s,states);
 recordBallisticDispositions(s,units,tier.attacks);record(s,'ballistic_damage_resolved',{outcomes:presented});s.ballisticPending=null;s.ballisticTier=null;s.ballisticResolvedTurn=s.turn;
 filterAfterBallistics(s);return true;
}
// All launched salvos remain simultaneous. A private umpire resolves legal
// location choices in the restricted CSS workflow, never an extra public prompt.
function resolveCSSBallisticTier(s,units,die){
 if((s.ballisticSalvos??[]).some(a=>a.proximity&&!a.cancelled&&!a.resolved))fail('CSS proximity/area ballistic resolution is not enabled');
 const entries=incomingBallisticShips(s,units).flatMap(e=>{
  const host=podCollateralHost(e.source,e.target,units,{alreadyLaunched:true});
  if(host&&chameleonDisguised(cssOf(host)))fail('Attached pod host must be revealed');
  const d=s.defences.find(d=>d.playerId===e.target.owner_id)?.ballistic??{};
  const fighterModifier=s.defences.reduce((n,d)=>n+(d.ballisticFighterModifiers?.[e.salvo.id]?.total??0),0);
  const args={origin:e.origin,aspect:e.aspect,fighterModifier,salvo:e.salvo,source:e.source,target:e.target,units,turn:s.turn,firstOneRules:s.scenario?.firstOneRules??{},initial:s.ewSnapshot??units,disruptions:s.elintDisruptions??[],lastHexEntry:s.lastHexEntry??{},direction:d.directions?.[e.salvo.id],shieldId:d.shieldChoices?.[e.salvo.id],intercepts:ballisticIntercepts(s,d,e.salvo.id)};
  const primary={target:e.target,args};
  if(!host||['F','P','X','C'].includes(e.salvo.missileType))return [primary];
  const automatic=ballisticCollateralAttack(e,units,shieldForAttack({attacker:e.origin,target:host,turn:s.turn,range:0}));
  automatic.salvo.publicCSSId=cssImpactAlias(e.salvo)+'-collateral';
  return [primary,{target:host,args:{...args,target:host,salvo:automatic.salvo},preparedAttack:automatic}];
 });
 const targets=units.filter(u=>entries.some(e=>e.target.id===u.id));
 const args={kind:'ballistic',entries,targets,turn:s.turn};
 let r;
 if(s.cssInteractiveResearch===2){
  s.cssGroupedTier??=prepareCSSGroupedTier(args,die);
  r=replayCSSGroupedTier(s.cssGroupedTier,{interactivePrivate:true,die});
  if(r.pending){queueCSSGroupedDamage(s,r.pending);return false;}
  delete s.cssGroupedTier;
 }else r=resolveCSSGroupedTier(args,die);
 for(const ship of s.ships){
  const row=r.states[ship.id];if(!row)continue;
  const t=trial(ship);t.condition.damage=row.real;Object.assign(t,row.realMissileEffects??{});
  if(row.css)t.chameleon={...row.css,combatJournal:[...(row.css.combatJournal??[]),...r.privateResults.filter(a=>a.targetId===ship.id).map(a=>({...a,turn:s.turn,kind:'ballistic'}))].slice(-200)};
  for(const e of row.exposures??[])applyExposure(t,{...e,turn:s.turn});
  ship.private_state.trial=projectTrial(t,s.turn);
 }
 for(const f of s.fighterFlights??[])if(r.states[f.id]?.real){const updated=stampFighterDamage(f,r.states[f.id]?.real,s.turn);Object.assign(f,updated,r.states[f.id].realMissileEffects??{});for(const reserve of s.defences.flatMap(d=>d.fighterUpdates??[]).filter(x=>x.id===f.id)){mergeShadowPolarityHistory(f,reserve);if(reserve.lastWeaponTurn!=null)f.lastWeaponTurn=Math.max(f.lastWeaponTurn??0,reserve.lastWeaponTurn);for(const [key,value] of Object.entries(reserve.weaponHistory??{}))(f.weaponHistory??={})[key]=Math.max(f.weaponHistory?.[key]??0,value);}}
 for(const f of s.shuttles??[])if(r.states[f.id]?.real){applyShuttleDamageState(f,r.states[f.id].real,s.turn);Object.assign(f,r.states[f.id].realMissileEffects??{});}
 for(const a of s.ballisticSalvos)if(!a.proximity){a.resolved=true;if(a.missileType&&r.publicResults.some(x=>(x.salvoId===a.publicCSSId||x.salvoId?.startsWith(a.publicCSSId+'-spread-')||x.salvoId?.startsWith(a.publicCSSId+'-sub-')||x.salvoId===a.publicCSSId+'-collateral')&&(x.hits>0||x.collateralHit===true)))a.missileRevealed=true;}
 commitFixedGateDamage(s,Object.fromEntries(Object.entries(r.states).map(([id,row])=>[id,row.real])));
 recordBallisticDispositions(s,units,r.publicResults,true);record(s,'css_grouped_fire',{kind:'ballistic',attacks:r.publicResults});
 s.ballisticPending=null;s.ballisticTier=null;s.ballisticResolvedTurn=s.turn;
 refreshBattleChameleons(s,effectiveCondition);filterAfterBallistics(s);return true;
}
export function chooseBallisticDamage(s,playerId,command){
 const p=s.ballisticPending;if(!p||p.actorId!==playerId||command.attackId!==p.attackId||command.hitIndex!==p.hitIndex||!p.choices?.includes(command.value))fail('Select a legal ballistic damage choice');
 if(p.choiceType==='piercingRemainder'){const a=s.ballisticTier.attacks.find(a=>a.salvo.id===p.attackId);if(!a||a.piercingExtras.length!==p.hitIndex)fail('Piercing remainder choice changed');a.piercingExtras.push(command.value);s.ballisticPending=null;return;}
 if(p.choiceType==='missileFlash'){const a=s.ballisticTier.attacks.find(a=>a.salvo.id===p.attackId);if(!a||a.flashJournal.length!==p.hitIndex)fail('Flash missile choice changed');a.flashJournal.push({type:p.flashChoice,targetId:p.targetId,value:command.value});s.ballisticPending=null;return;}
 const all=s.ballisticTier.choices[p.attackId]??={};const hit=all[p.hitIndex]??={};
 if(p.choiceType==='hitChart')hit.sideChoice=command.value;else if(p.choiceType==='regenerative')hit.regenerativeFacing=command.value;else if(p.choiceType==='system')hit.systemChoice=command.value;else if(p.choiceType==='fighterSlot')hit.fighterSlot=command.value;else if(p.choiceType==='diffuser')(hit.diffuserJournal??=[]).push(command.value);else if(p.choiceType==='rocketDiffuser')(hit.rocketDiffusers??=[]).push(command.value);else fail('Unsupported ballistic damage choice');
 s.ballisticPending=null;
}

 // AI uses only legal reserved guns and observable salvo size, never concealed warheads.
function saturationDefenceEstimate(e,s,units){
 if(isBallisticCraft(e.target)||chameleonDisguised(cssOf(e.target)))return null;
 const profile=ballisticSalvoProfile(e.salvo),dice=profile.damageDice;
 try{
  const p=ballisticShipPreview({salvo:e.salvo,source:e.source,target:e.target,units,turn:s.turn,lastHexEntry:s.lastHexEntry??{},direction:e.aspect.choices?.[0],shieldId:e.shield.choices?.[0]?.id??e.shield.choices?.[0],firstOneRules:s.scenario?.firstOneRules??{}});
  if(p.automaticMiss)return {targetNumber:0,step:profile.saturationStep??4,damage:1};
  if(!p.ready||!Number.isSafeInteger(p.targetNumber))return null;
  return {targetNumber:p.targetNumber,step:profile.saturationStep??4,damage:dice?Math.max(1,dice.count*(dice.sides+1)/2+(dice.bonus??0)):1};
 }catch(e){if(e instanceof RangeError)return null;throw e;}
}
export function aiBallisticDefenceAssignments(s,units,playerId,ordinaryAssignments=[],coverage=new Map()){
 const used=new Set(ordinaryAssignments.map(gunKey)),out=[];
 const entries=incomingBallisticShips(s,units,playerId);
 const estimates=new Map(entries.map(e=>[e.salvo.id,saturationDefenceEstimate(e,s,units)]));
 const candidates=entries.flatMap(e=>reserves(s,playerId).flatMap(r=>{
  const base=rating(e,r,units,s.turn);if(base===null)return [];
  const defender=units.find(u=>u.id===r.shipId),h=hullProfile(trial(defender).libraryId),m=h.weaponMounts.find(m=>m.id===r.mountId),w=r.vorlon?modernShotCard(r,null):weaponForMode(h.weapons.find(w=>w.id===m.weaponId),r.mode);
  return [{e,r,base,group:nonStackingInterceptionGroup(w),automatic:automaticBallisticIntercept(e,r,units,s.scenario)}];
 }));
 while(true){
  const ranked=candidates.filter(c=>!used.has(gunKey(c.r))).map(c=>{
   const covered=coverage.get(c.e.salvo.id)??{automatic:0,modifier:0};
   const remaining=Math.max(0,c.e.salvo.count-covered.automatic),gain=Math.max(0,-c.base-(c.group?covered.groups?.[c.group]??0:0));
   const estimate=estimates.get(c.e.salvo.id);
   const score=ballisticInterceptionValue({...estimate,count:c.e.salvo.count},{modifier:covered.modifier,automatic:covered.automatic,gain:c.automatic?0:gain,automaticGain:Number(c.automatic)});
   return {...c,gain,score};
  }).filter(c=>c.score>0).sort((a,b)=>b.score-a.score||Number(b.automatic)-Number(a.automatic)||candidates.filter(x=>gunKey(x.r)===gunKey(a.r)&&!used.has(gunKey(x.r))).length-candidates.filter(x=>gunKey(x.r)===gunKey(b.r)&&!used.has(gunKey(x.r))).length||gunKey(a.r).localeCompare(gunKey(b.r))||a.e.salvo.id.localeCompare(b.e.salvo.id));
  const c=ranked[0];if(!c)break;
  const {r,e}=c,key=e.salvo.id,old=coverage.get(key)??{automatic:0,modifier:0};
  used.add(gunKey(r));coverage.set(key,{...old,automatic:old.automatic+Number(c.automatic),modifier:old.modifier+(c.automatic?0:c.gain),groups:{...old.groups,...(!c.automatic&&c.group?{[c.group]:-c.base}:{})}});
  out.push({shipId:r.shipId,mountId:r.mountId,gun:r.gun,...(r.slicerSegment!==undefined?{slicerSegment:r.slicerSegment}:{}),attackId:key});
 }
 return out;
}

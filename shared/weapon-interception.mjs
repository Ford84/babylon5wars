import {sensorProfile} from './advanced-defences.mjs';
import {isFullSlicer,slicerDefensiveRating} from './shadow-stage6-weapons.mjs';
import {segmentedAttackId} from './shadow-slicer.mjs';
import {modernShotCard,modernInterceptable} from './vorlon-modern-weapons.mjs';
import {weaponForMode} from './weapon-mode-profile.mjs';
import {defensiveInterceptRating} from './defensive-targeting-rules.mjs';
import {canProtectShot} from './pulse-target-interface.mjs';
import {weaponRecord} from './weapon-catalog.mjs';
import {weaponTypeForRecord} from './weapon-types.mjs';
import {hullProfile} from './vorchar.mjs';
import {guardianCanProtect,canProtectFriendly} from './guardian-array.mjs';
import {nonStackingInterceptionGroup,conventionalInterception} from './interception-policy.mjs';
import {PRIMUS} from './primus.mjs';
import {MOGRATTI} from './mogratti.mjs';
import {MOGRATH} from './mograth.mjs';
import {VORCHAR} from './vorchar.mjs';
import {improvedDefensiveFire} from './first-one-supplementary.mjs';
// B5W 2E Rules Compendium, Defensive Fire: a reserved gun may engage
// exactly one incoming shot. Additional guns degrade by one point each,
// never contributing a positive modifier. All decisions precede attack dice.
import {VORCHAN_LIBRARY_RECORD as LIB} from './vorchan-trial-library.mjs';
const attackId=segmentedAttackId;
const mounts=new Map([...LIB.weaponMounts,...VORCHAR.weaponMounts,...MOGRATH.weaponMounts,...MOGRATTI.weaponMounts,...PRIMUS.weaponMounts].map(m=>[m.id,m]));
export function interceptModifiers({declarations,defences,fighterAttacks=[],ships=[],fighterModifiers={},scenario={}}){
 if(!Array.isArray(declarations)||!Array.isArray(defences))throw new RangeError('Committed fire and defence required');
 const attacks=new Map(),reserves=new Map(),used=new Set(),byAttack=new Map();
 for(const d of declarations)for(const shot of d.fire.shots){
  const key=attackId(shot);
  if(shot.role==='offensive')attacks.set(key,{...shot,playerId:d.playerId});
  else if(shot.role==='defensive')reserves.set(key,{...shot,playerId:d.playerId});
 }
 for(const a of fighterAttacks){
  if(!Number.isInteger(a.flightSize)||a.flightSize<1||a.flightSize>6||!a.id||attacks.has(a.id)||!a.source||!a.target||a.source.owner_id===a.target.owner_id)throw new RangeError('Invalid fighter attack identity');
  attacks.set(a.id,{...a,playerId:a.source.owner_id,targetId:a.target.id,fighter:true});
 }
 const byId=new Map(ships.map(s=>[s.id,s]));
 for(const d of defences)for(const a of d.defence?.assignments||[]){
  const key=attackId(a),reserve=reserves.get(key),attack=attacks.get(a.attackId),hull=hullProfile(byId.get(a.shipId)?.public_state?.libraryId),mount=hull?.weaponMounts.find(m=>m.id===a.mountId)||mounts.get(a.mountId);
  if(used.has(key)||!reserve||reserve.playerId!==d.playerId||!attack||attack.playerId===d.playerId||attack.targetId!==a.shipId&&(!mount||reserve.vorlon||!canProtectFriendly((hull?.weapons.find(w=>w.id===mount.weaponId)??weaponRecord(mount.weaponId))))||!mount)throw new RangeError('Invalid or duplicated defensive interception');
  const sourceHull=hullProfile(byId.get(attack.shipId)?.public_state?.libraryId);
  const attackMount=sourceHull?.weaponMounts.find(m=>m.id===attack.mountId)||mounts.get(attack.mountId);
  if(!attack.fighter&&attackMount&&!modernInterceptable(attack,attack.vorlon?false:weaponTypeForRecord(sourceHull?.weapons.find(w=>w.id===attackMount.weaponId)??weaponRecord(attackMount.weaponId),attack.mode).interceptable))throw new RangeError('This weapon cannot be intercepted');
  if(!attack.fighter&&(attack.targetIds!==undefined||(!reserve.vorlon&&nonStackingInterceptionGroup((hull?.weapons.find(w=>w.id===mount.weaponId)??weaponRecord(mount.weaponId)))))&&!canProtectShot({defender:byId.get(a.shipId),source:byId.get(attack.shipId),shot:attack,units:ships,mount,directions:d.directions??{}}))throw new RangeError('Invalid stack interception geometry');
  if(attack.fighter){
   const defender=byId.get(a.shipId);
   if(!defender||defender.owner_id!==d.playerId||attack.interceptable!==true||!(reserve.vorlon?.mountIds??[mount.id]).every(id=>guardianCanProtect({defender,source:attack.source,target:attack.target,mount:hull?.weaponMounts.find(m=>m.id===id)??mount,direction:attack.direction})))throw new RangeError('Invalid fighter interception geometry or weapon');
  }
  const weapon=reserve.vorlon?modernShotCard(reserve,null):weaponForMode((hull?.weapons||[...LIB.weapons,...MOGRATH.weapons]).find(w=>w.id===mount.weaponId),reserve.mode);
  if(!Number.isInteger(weapon?.intercept)||weapon.intercept>=0)throw new RangeError('Weapon cannot intercept');
  const flak=weapon.id==='flak-cannon';
  const laser=String(attack.fighter?attack.weaponCategory:sourceHull?.weapons.find(w=>w.id===attackMount?.weaponId)?.class??(attackMount?weaponRecord(attackMount.weaponId).class:'')).toLowerCase()==='laser';
  if(flak&&laser&&attack.targetId!==a.shipId)throw new RangeError('Flak cannot protect friendly units against lasers');
  used.add(key);
  const group=byAttack.get(a.attackId)||[];
  const printedRating=isFullSlicer(weapon)?slicerDefensiveRating(reserve.slicerDice,reserve.slicerConstant):weapon.intercept;
  let base=defensiveInterceptRating(hull,mount.id,printedRating);
  if(scenario.terrainType==='nebula')base=Math.min(0,base+1);
  const defenderProfile=sensorProfile(byId.get(a.shipId))??hull;
  const attackerProfile=attack.fighter?sensorProfile(attack.source):sensorProfile(byId.get(attack.shipId))??sourceHull;
  const advancedTargeting=base!==printedRating;
  const incomingWeapon=attack.fighter?{category:attack.ballistic?'ballistic':attack.weaponCategory,technologyOrigin:attack.technologyOrigin??attack.weaponOrigin??attack.weapon?.technologyOrigin}:attack.vorlon?modernShotCard(attack,null):attackMount?{...(sourceHull?.weapons.find(w=>w.id===attackMount.weaponId)??weaponRecord(attackMount.weaponId)),...(attack.technologyOrigin?{technologyOrigin:attack.technologyOrigin}:{})}:null;
  const firstOne=improvedDefensiveFire({defenderProfile,incomingWeapon,defensiveWeapon:weapon,attackerProfile,options:scenario.firstOneRules??{}});
  if(firstOne.ratingMultiplier>1)base*=firstOne.ratingMultiplier;
  const nonStackingGroup=nonStackingInterceptionGroup(weapon);
  group.push({gunId:key,base,printedBase:printedRating,advancedTargeting,...(flak?{flak:true,protectedFriendly:attack.targetId!==a.shipId}:{}),...(firstOne.ratingMultiplier>1?{firstOneMultiplier:firstOne.ratingMultiplier}:{}),...(nonStackingGroup?{nonStackingGroup}:{}),...(attack.fighter?{flightReduction:attack.flightSize>1?1:0}:{})});
  byAttack.set(a.attackId,group);
  // Flak reserves cover the enemy unit's fire against the protected unit,
  // rather than spending another reserve for each incoming weapon.
  if(weapon.id==='flak-cannon'){
   const sourceId=x=>x.fighter?x.source.id:x.shipId;
   const contribution=group[group.length-1];
   for(const [otherId,other] of attacks){
    if(otherId===a.attackId||!!other.fighter!==!!attack.fighter||sourceId(other)!==sourceId(attack)||other.targetId!==attack.targetId)continue;
    if(other.fighter){if(other.interceptable!==true||contribution.protectedFriendly&&String(other.weaponCategory).toLowerCase()==='laser')continue;const otherGroup=byAttack.get(otherId)||[];otherGroup.push({...contribution});byAttack.set(otherId,otherGroup);continue;}
    const otherMount=sourceHull?.weaponMounts.find(m=>m.id===other.mountId)||mounts.get(other.mountId);
    if(!otherMount||!modernInterceptable(other,other.vorlon?false:weaponTypeForRecord(sourceHull?.weapons.find(w=>w.id===otherMount.weaponId)??weaponRecord(otherMount.weaponId),other.mode).interceptable))continue;
    const otherGroup=byAttack.get(otherId)||[];
    const otherWeapon=sourceHull?.weapons.find(w=>w.id===otherMount.weaponId)??weaponRecord(otherMount.weaponId);
    if(contribution.protectedFriendly&&String(otherWeapon.class).toLowerCase()==='laser')continue;
    otherGroup.push({...contribution});
    byAttack.set(otherId,otherGroup);
   }
  }
 }
 const out={};
 for(const [id,group] of byAttack){
  const attack=attacks.get(id),sourceHull=hullProfile(byId.get(attack?.shipId)?.public_state?.libraryId),mount=sourceHull?.weaponMounts.find(m=>m.id===attack?.mountId);
  const ordinary=group.filter(c=>!c.flak),flakGroup=group.filter(c=>c.flak).sort((a,b)=>a.gunId.localeCompare(b.gunId));
  const incoming=mount?(sourceHull?.weapons.find(w=>w.id===mount.weaponId)??weaponRecord(mount.weaponId)):null;
  const laser=String(incoming?.class??attack?.weaponCategory??'').toLowerCase()==='laser';
  const normal=conventionalInterception(ordinary,{noDegradation:!attack?.fighter&&mount?.weaponId==='mass-driver'});
  let cumulative=0,previous=0;
  const flakItems=flakGroup.map((c,i)=>{
   const raw=Math.min(0,c.base+Math.min(i,2)+(c.flightReduction??0));
   cumulative+=raw;
   const adjusted=laser?Math.ceil(cumulative/2):cumulative;
   const modifier=adjusted-previous;previous=adjusted;
   return {...c,stackingPenalty:Math.min(i,2),modifier};
  });
  out[id]={total:normal.total+previous,contributions:[...normal.contributions,...flakItems]};
 }
 for(const [id,m] of Object.entries(fighterModifiers)){if(!attacks.has(id)||!Number.isInteger(m.total)||m.total>0)throw new RangeError('Invalid fighter interception modifier');const previous=out[id]??{total:0,contributions:[]};out[id]={total:previous.total+m.total,contributions:[...previous.contributions,...m.contributions]};}
 return out;
}

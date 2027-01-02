import {advanceHex} from './movement-rules.mjs';
import ENERGY_MINE from './weapons/energy-mine.mjs';
import {campaignGunInactive,surpriseRestricted} from './campaign-readiness.mjs';
import {npcAttackAllowed} from './battle-ai-scenario.mjs';
import {terrainBlockingHexes} from './terrain-physical.mjs';
import {phaseRestrictions} from './shadow-phasing.mjs';
import {warpFiringBlocked} from './battle-warp.mjs';
import {baseBallisticLaunchRange,isStarbase} from './starbase-rules.mjs';
import {hullProfile as baseHullProfile} from './hull-registry.mjs';
import {fighterFlightStatus} from './centauri-combat-data.mjs';
import {missileCounts,missileType,missileTargetAllowed,missileProfileForType,missileRack,purchaseShipMissiles,publicShipMissileSalvo,shipMagazineRackIds,missileTransferBlocks} from './ship-missile-technology.mjs';
import {commitEnergyMine,energyMinePublicView} from './narn-mine-rules.mjs';
import {MAP_PRESETS,boardContains,boardHexes} from './battle-setup.mjs';
import {physicalMountArc} from './weapon-targeting.mjs';
import {fighterBallisticOptions} from './fighter-ballistic.mjs';
import {podCollateralHost} from './pod-collateral.mjs';
import {crewQuality} from './crew-rules.mjs';
import {isBallisticCraft} from './ballistic-craft-impact.mjs';
// Server-owned ballistic launch lifecycle; source: 2E Compendium pp. 9, 35, 102, 107–108.
// The hull registry owns mount identity and arcs; clients supply target IDs/counts only.
import {shipBallisticProfile} from './ballistic-profiles.mjs';
import {BALLISTIC_TORPEDO,newBallisticLauncher,updateBallisticPower,commitBallisticLaunch,ballisticDistance,ballisticLaunchLimit} from './ballistic-weapons.mjs';
import {hullProfile} from './hull-registry.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {checkMountArc,lineOfSight,enormousBlockingHexes} from './weapon-targeting.mjs';
import {jammerBlocksLink} from './advanced-defences.mjs';
import {hasBattleChameleon,revealForObservedBallistics} from './battle-chameleon.mjs';
import {cssBallisticPublicId,cssBallisticSalvoView} from './chameleon-ballistics.mjs';
const fail=m=>{throw new RangeError(m);};
const trial=s=>s.private_state.trial;
export const ballisticProfile=shipBallisticProfile;
export const ballisticMounts=hull=>(hull?.weaponMounts??[]).filter(m=>ballisticProfile(m.weaponId));
// The missile card says rate is per launcher and supplies no magazine size.
// A reviewed mount must supply its own stock and firing rate before use.
export function ballisticMountProfile(mount){
 const profile=ballisticProfile(mount.weaponId);
 if(!profile?.impactOnly)return profile;
 const config=mount.emMissileLauncher;
 if(config?.verified!==true||!Number.isSafeInteger(config.capacity)||config.capacity<1||!Number.isSafeInteger(config.maximumShotsPerTurn)||config.maximumShotsPerTurn<1||config.maximumShotsPerTurn>config.capacity)return profile;
 return {...profile,impactOnly:false,finiteAmmo:true,capacity:config.capacity,maximumShotsPerTurn:config.maximumShotsPerTurn};
}
export function launcherProfile(mount,t,code=null,terrain='clear-space'){
 const original=ballisticMountProfile(mount),base=code&&original?.magazine?missileProfileForType(original,code):original;
 if(!base)fail('Unknown ballistic weapon');
 // Compendium basic weapon criticals: reduce maximum range by 20% per range critical, rounding half up.
 const loss=t.condition?.effects?.weapons?.[mount.id]?.rangeLoss??0;
 const reduce=n=>{for(let i=0;i<loss;i++)n=Math.round(n*.8);return n;};
 const hull=baseHullProfile(t.libraryId),nebula=n=>terrain==='nebula'?Math.floor(n/2):n;return {...base,maximumLaunchRange:nebula(reduce(isStarbase(hull)?baseBallisticLaunchRange(hull,t,base):base.maximumLaunchRange)),maximumTravelRange:nebula(reduce(base.maximumTravelRange)),...(terrain==='nebula'?{terrain}:{}),...(base.magazine?{rangeLoss:loss}:{})};
}
export function initialiseBallisticLaunchers(hull,loadouts={}){
 const {magazines}=purchaseShipMissiles(hull,loadouts);
 const states=Object.fromEntries(ballisticMounts(hull).map(m=>[m.id,newBallisticLauncher({profile:ballisticMountProfile(m),loadout:hull?.faction==='Earth Alliance'?(magazines[m.id]??null):null})]));
 if(hull?.faction!=='Earth Alliance')for(const m of ballisticMounts(hull))if(m.weaponId==='class-s-missile-rack')delete states[m.id].missileCounts;
 for(const [id,kind] of Object.entries(shipMagazineRackIds(hull)))if(kind==='reload-rack')states[id]=newBallisticLauncher({profile:{id:kind,magazine:true,capacity:80,armingTurns:0},loadout:magazines[id]??null});
 return states;
}
export function powerBallisticLaunchers(t,hull,turn,allocation,destroyedSystems=[]){
 const mounts=[...ballisticMounts(hull),...Object.entries(shipMagazineRackIds(hull)).filter(([,id])=>id==='reload-rack').map(([id,weaponId])=>({id,weaponId}))];if(!mounts.length)return t;
 if(!t.ballisticLaunchers)fail('Ballistic launcher history missing');
 const launchers={};
 for(const m of mounts){
  if(!t.ballisticLaunchers[m.id])fail('Missing launcher '+m.id);
  launchers[m.id]=updateBallisticPower(t.ballisticLaunchers[m.id],{turn,powered:!allocation.reactorShutdown&&!allocation.deactivated.includes(m.id)&&!campaignGunInactive(t,m.id)&&!surpriseRestricted(t,turn),destroyed:destroyedSystems.includes(m.id),profile:m.weaponId==='reload-rack'?{id:'reload-rack',magazine:true,capacity:80,armingTurns:0}:ballisticMountProfile(m)});
 }
 return {...t,ballisticLaunchers:launchers};
}
const launchGeometry=(s,target,m,turn,blockingHexes)=>({
 arcAllowed:checkMountArc({shooter:s,target,arc:m.arc,sameHexPrevious:s.sameHexPrevious?.[target.id]??null}).allowed,
 losClear:lineOfSight({shooter:s,target,blockingHexes}).clear,
 jammed:jammerBlocksLink(s,target,turn)
});
function alive(u,turn){
 if(u.withdrawn||u.destroyed||u.status==='destroyed'||u.status==='escaped')return false;
 if(isBallisticCraft(u))return u.status==='deployed';
 if(u.private_state?.trial)return !effectiveCondition(trial(u),turn).shipDestroyed;
 return true;
}
export function launchOptions(ship,units,turn,{hull=hullProfile(trial(ship).libraryId),blockingHexes=[],map=null,terrain='clear-space'}={}){
 blockingHexes=[...blockingHexes,...enormousBlockingHexes(units)];
 ship=units.find(u=>u.id===ship.id)??ship;
 const t=trial(ship),c=effectiveCondition(t,turn);
 if(!alive(ship,turn)||c.powerOff||c.commandDisabled||c.satelliteWeaponsLocked||trial(ship).capturedWeaponsLocked||phaseRestrictions(t.condition.damage,turn).fireBlocked||warpFiringBlocked(t.condition.damage,turn))return [];
 return ballisticMounts(hull).flatMap(m=>{
  const l=t.ballisticLaunchers?.[m.id];
  if(campaignGunInactive(t,m.id)||surpriseRestricted(t,turn)||missileTransferBlocks(t,m.id,turn)||!m.arc?.verified||!l?.online||!l.stored||l.turn!==turn||l.committedTurn===turn||c.destroyedSystems.includes(m.id)||t.powerAllocation?.deactivated?.includes(m.id))return [];
  const p=launcherProfile(m,t,null,terrain);
  if(p.magazine&&l.chargedTurns!==p.armingTurns)return [];
  if(p.proximity){const allowed=hex=>{const distance=ballisticDistance(ship,hex);return distance>=p.minimumRange&&distance<=p.maximumLaunchRange&&physicalMountArc({shooter:ship,target:hex,arc:m.arc}).allowed&&lineOfSight({shooter:ship,target:hex,blockingHexes}).clear;};const hexTargets=map?[...boardHexes(map)].filter(allowed):undefined;return hexTargets&&!hexTargets.length?[]:[{mountId:m.id,name:p.name,stored:1,capacity:1,proximity:true,minimumRange:p.minimumRange,maximumRange:p.maximumLaunchRange,origin:{q:ship.q,r:ship.r},targets:[],...(hexTargets?{hexTargets}:{})}];}
  const warheads=p.magazine?Object.keys(missileCounts(l,p.id)).filter(code=>!missileType(code).pendingImpact&&missileCounts(l,p.id)[code]>0):[];
  const targets=units.filter(u=>u.id!==ship.id&&u.owner_id!==ship.owner_id&&(u.private_state?.trial||isBallisticCraft(u)&&u.status==='deployed')&&alive(u,turn)).flatMap(target=>{
   const g=launchGeometry(ship,target,m,turn,blockingHexes),distance=ballisticDistance(ship,target),limit=ballisticLaunchLimit(p,g.jammed);
   const choices=warheads.flatMap(code=>{const range=ballisticLaunchLimit(launcherProfile(m,t,code,terrain),g.jammed);return missileTargetAllowed(code,target.kind??'ship')&&distance<=range?[{code,name:missileType(code).name,limit:range}]:[];});
   return g.arcAllowed&&g.losClear&&(p.magazine?choices.length:distance<=limit)?[{id:target.id,label:target.label??target.id,kind:target.kind??'ship',distance,limit:p.magazine?Math.max(...choices.map(x=>x.limit)):limit,...(p.magazine?{missileChoices:choices}:{})}]:[];
  });
  return targets.length?[{mountId:m.id,name:p.name,...(p.confederationGenerated?{independent:true,reloadPerTurn:p.chargePerPoweredTurn}:{}),stored:p.magazine?Math.min(l.stored,1):l.stored,capacity:p.magazine?1:p.capacity,aiSalvoLimit:Math.min(p.capacity,p.maximumShotsPerTurn??p.capacity),aiSaturationAllowed:!p.generated&&!p.magazine&&!p.confederationGenerated,aiFiniteAmmo:!!(p.finiteAmmo||p.magazine),...(p.magazine?{magazineRemaining:l.stored,magazineCapacity:p.capacity}:{}),targets}]:[];
 });
}
// Secret per-ship atomic commitment. Reveal only when every eligible ship has locked.
export function commitShipBallistics(ship,units,turn,orders,{hull=hullProfile(trial(ship).libraryId),blockingHexes=[],map=null,terrain='clear-space'}={}){
 if(!Array.isArray(orders))fail('Ballistic orders must be an array');
 ship=units.find(u=>u.id===ship.id)??ship;
 const available=launchOptions(ship,units,turn,{hull,blockingHexes,map,terrain});
 blockingHexes=[...blockingHexes,...enormousBlockingHexes(units)];const seen=new Set();
 for(const o of orders)if(!o||!available.some(m=>m.mountId===o.mountId)||seen.has(o.mountId)||!Array.isArray(o.salvos))fail('Invalid or repeated launcher order');else seen.add(o.mountId);
 const launchers=structuredClone(trial(ship).ballisticLaunchers??{}),salvos=[];
 for(const o of available){
  const m=ballisticMounts(hull).find(x=>x.id===o.mountId),profile=launcherProfile(m,trial(ship),null,terrain);
  const declared=orders.find(x=>x.mountId===o.mountId);
  if(profile.proximity){
   if(declared?.salvos?.length)fail('Proximity weapons target a hex, not a unit');
   const hex=declared?.targetHex;
   if(hex!=null){const l=launchers[m.id];const mine=commitEnergyMine({source:ship,mountId:m.id,turn,target:hex,ready:l.online&&l.stored===1&&l.turn===turn&&l.committedTurn!==turn,maximumRange:profile.maximumLaunchRange,damageLoss:trial(ship).condition?.effects?.weapons?.[m.id]?.damageLoss??0,geometry:{onBoard:boardContains(map,hex),arcAllowed:physicalMountArc({shooter:ship,target:hex,arc:m.arc}).allowed,losClear:lineOfSight({shooter:ship,target:hex,blockingHexes}).clear}});launchers[m.id]={...l,stored:0,chargedTurns:0,committedTurn:turn};salvos.push(mine);}
   continue;
  }
  if(declared?.targetHex!=null)fail('Only proximity weapons may target a hex');
  const targetIds=new Set(o.targets.map(t=>t.id));
  const r=commitBallisticLaunch({state:launchers[m.id],profile,turn,source:ship,mountId:m.id,orders:orders.find(x=>x.mountId===m.id)?.salvos??[],targets:units.filter(u=>targetIds.has(u.id)),geometry:(s,t)=>launchGeometry(s,t,m,turn,blockingHexes)});
  launchers[m.id]=r.state;salvos.push(...r.salvos.map(s=>({...s,...(s.missileType==='M'?{submunitionCount:Math.min(6,fighterFlightStatus(units.find(u=>u.id===s.targetId)).activeCount)}:{}),maximumTravelRange:s.maximumTravelRange??profile.maximumTravelRange,...(crewQuality(hull)==='standard'?{}:{crewQuality:crewQuality(hull)}),damageLoss:trial(ship).condition?.effects?.weapons?.[m.id]?.damageLoss??0,...(trial(ship).condition?.effects?.weapons?.[m.id]?.antimatterDamageReduced?{antimatterDamageReduced:true}:{}),launchFacing:ship.facing,targetAtLaunch:{q:units.find(u=>u.id===s.targetId).q,r:units.find(u=>u.id===s.targetId).r},launchApproach:ship.sameHexPrevious?.[s.targetId]??null})));
 }
 return {trial:{...trial(ship),ballisticLaunchers:launchers},salvos};
}
export const ballisticLaunchUnits=s=>[...s.ships,...(s.fighterFlights??[]).filter(f=>f.status==='deployed')];
export const unitLaunchOptions=(unit,units,turn,options={})=>unit.kind==='fighter-flight'?fighterBallisticOptions(units.find(x=>x.id===unit.id)??unit,units,turn,options):launchOptions(unit,units,turn,options);
export function ballisticLaunchActors(s,units){
 return [...new Set(ballisticLaunchUnits(s).filter(ship=>!s.unitPhaseLocks?.[ship.id]&&unitLaunchOptions(ship,units,s.turn,{map:MAP_PRESETS[s.mapPreset]??MAP_PRESETS.standard,terrain:s.scenario?.terrainType,blockingHexes:terrainBlockingHexes(s.scenario)}).length).map(ship=>ship.owner_id))];
}
export function launchPhaseRequired(s,units){return ballisticLaunchUnits(s).some(ship=>unitLaunchOptions(ship,units,s.turn,{map:MAP_PRESETS[s.mapPreset]??MAP_PRESETS.standard,terrain:s.scenario?.terrainType,blockingHexes:terrainBlockingHexes(s.scenario)}).length);}
export function revealBallisticLaunches(s){
 s.ballisticSalvos=(s.ballisticOrders??[]).flatMap(x=>x.salvos);
 s.ballisticOrders=[];
 if(s.cssInteractiveResearch===2&&hasBattleChameleon(s)){
  s.ballisticSalvos.forEach((a,i)=>{a.publicCSSId=cssBallisticPublicId(a,i);});
  for(const u of s.ships)revealForObservedBallistics(s,u,s.ballisticSalvos.filter(a=>a.sourceId===u.id),hullProfile);
  return s.ballisticSalvos.map((a,i)=>cssBallisticSalvoView(a,i));
 }
 return s.ballisticSalvos.map(x=>x.proximity?energyMinePublicView(x):publicShipMissileSalvo(x));
}
export function ballisticBattleView(s,playerId,units){
 return {ballisticOptions:s.phase==='ballistic_launch'?ballisticLaunchUnits(s).filter(x=>x.owner_id===playerId&&!s.unitPhaseLocks?.[x.id]).flatMap(x=>unitLaunchOptions(x,units,s.turn,{map:MAP_PRESETS[s.mapPreset]??MAP_PRESETS.standard,terrain:s.scenario?.terrainType,blockingHexes:terrainBlockingHexes(s.scenario)}).map(o=>({...o,targets:o.targets.filter(t=>npcAttackAllowed(s,playerId,units.find(u=>u.id===t.id)?.owner_id)),shipId:x.id,shipLabel:x.label}))):[],
 ballisticSalvos:(s.ballisticSalvos??[]).filter(x=>x.turn===s.turn).map(x=>{if(x.proximity)return energyMinePublicView(x);const host=podCollateralHost(units.find(u=>u.id===x.sourceId),units.find(u=>u.id===x.targetId),units,{alreadyLaunched:true});const visible=publicShipMissileSalvo(x,{owner:x.ownerId===playerId,scenarioOver:s.status==='finished'});return host?{...visible,collateralHostId:host.id,collateralHostLabel:host.label}:visible;}),ballisticMarkers:(s.ballisticSalvos??[]).filter(x=>x.turn===s.turn&&!x.resolved&&!x.cancelled).map(x=>({id:x.id,kind:'ballistic-marker',label:x.missileType?'Missile':x.name??(ballisticProfile(x.weaponId)?.magazine?'Missile':'Torpedo')+' ×'+x.count,q:x.origin.q,r:x.origin.r,facing:x.launchFacing??0,owner_id:x.ownerId,targetId:x.targetId}))};
}

 // AI readiness uses the same launch options as human declarations; no inventory is spent here.
export function aiBallisticReadiness(s,playerId,units){
 const geometry={map:MAP_PRESETS[s.mapPreset]??MAP_PRESETS.standard,terrain:s.scenario?.terrainType,blockingHexes:terrainBlockingHexes(s.scenario)};
 return ballisticLaunchUnits(s).filter(u=>u.owner_id===playerId&&!s.unitPhaseLocks?.[u.id]).flatMap(u=>{
  const options=unitLaunchOptions(u,units,s.turn,geometry);
  if(!options.length)return [];
  return [{unitId:u.id,kind:u.kind??'ship',mounts:options.map(o=>({...o,targets:o.targets.filter(t=>npcAttackAllowed(s,playerId,units.find(x=>x.id===t.id)?.owner_id))}))}];
 });
}

// Rank only server-authorised warheads. No enemy private condition or orders.
export function aiMissileChoice(target){
 const fighter=target.kind==='fighter-flight',craft=fighter||['shuttle','combat-flyer','fighter'].includes(target.kind);
 const score={B:20,F:craft?18:23,H:craft?12:27,A:craft?26:12,L:15,P:craft?0:24,X:craft?0:8,M:fighter?35:0,C:9};
 return [...(target.missileChoices??[])].filter(c=>Object.hasOwn(score,c.code)&&missileTargetAllowed(c.code,target.kind??'ship')&&!missileType(c.code).pendingImpact).sort((a,b)=>(score[b.code]-missileType(b.code).points*.4)-(score[a.code]-missileType(a.code).points*.4)||a.code.localeCompare(b.code))[0]??null;
}
// Estimate direct blast value from visible positions and a short straight-line projection.
export function aiEnergyMineHex(s,playerId,units,hexTargets,origin=null){
 const contacts=units.filter(u=>Number.isSafeInteger(u.q)&&Number.isSafeInteger(u.r)&&!u.withdrawn&&!u.destroyed&&!u.public_state?.condition?.shipDestroyed&&!['destroyed','escaped','aboard','lost'].includes(u.status)).map(u=>{
  const hostile=u.owner_id!==playerId&&npcAttackAllowed(s,playerId,u.owner_id);
  let projected={q:u.q,r:u.r};
  if(Number.isInteger(u.facing)&&Number.isFinite(u.speed))for(let i=0;i<Math.min(3,Math.abs(u.speed));i++)projected=advanceHex(projected,(u.facing+(u.speed<0?3:0))%6);
  return {u,hostile,projected};
 });
 const damage=(h,p)=>{const d=ballisticDistance(h,p);return d===0?ENERGY_MINE.centreDamage:d===1?ENERGY_MINE.adjacentDamage:0;};
 const ranked=(hexTargets??[]).map(h=>{
  let score=0,risk=0;
  const scatter=[];
  const maxScatter=origin?Math.min(5,ballisticDistance(origin,h)):5;
  for(let facing=0;facing<6;facing++){let pos=h;for(let step=1;step<=5;step++){if(step<=maxScatter)pos=advanceHex(pos,facing);scatter.push(pos);}}
  for(const {u,hostile,projected} of contacts){
   const now=damage(h,u),future=damage(h,projected);
   // A failed D20 (25%) followed by a particular D10 direction and D5 distance.
   const scatterRisk=scatter.reduce((n,p)=>n+(damage(p,u)+damage(p,projected))/2,0)*(1-ENERGY_MINE.baseHitNumber/20)/50;
   if(hostile)score+=(now+future)*ENERGY_MINE.baseHitNumber/40+scatterRisk;
   else {risk+=Math.max(now,future);score-=3*scatterRisk;}
  }
  return {h,score,risk};
 }).filter(x=>x.score>0&&x.risk===0).sort((a,b)=>b.score-a.score||a.h.q-b.h.q||a.h.r-b.h.r);
 return ranked.length?{q:ranked[0].h.q,r:ranked[0].h.r}:null;
}
// Policy only: reserve scarce ammunition at marginal launch ranges.
export function aiBallisticSalvoPlan(m,target,kind){
 const available=Math.min(m.stored,m.capacity,m.aiSalvoLimit??m.capacity);
 if(!Number.isSafeInteger(available)||available<1)return null;
 const choice=target.missileChoices?aiMissileChoice(target):null;
 const limit=choice?.limit??target.limit;
 const marginal=limit>0&&target.distance/limit>.8;
 const scarce=m.aiFiniteAmmo||kind==='fighter-flight';
 if(scarce&&marginal&&(m.magazineRemaining??available)===1&&target.kind!=='fighter-flight')return null;
 if(m.magazineRemaining!==undefined)return {count:1,mode:'normal'};
 if(kind==='fighter-flight')return {count:marginal?1:Math.min(available,Math.max(1,Math.ceil(available/2))),mode:'normal'};
 if(m.independent)return {count:marginal?1:Math.min(available,2),mode:'normal'};
 if(m.aiSaturationAllowed&&available>1&&!marginal&&target.kind!=='fighter-flight'){
  const count=Math.min(available,scarce?2:3);
  return {count,mode:target.kind==='fighter-flight'?'normal':'saturation'};
 }
 return {count:1,mode:'normal'};
}
// One legal target per mount, or one legal mine target hex.
export function aiBallisticLaunchCommand(s,playerId,units,{targetPolicy=null}={}){
 const ready=aiBallisticReadiness(s,playerId,units)[0];
 if(!ready)return null;
 const policy=targetPolicy?.(ready.unitId)??null;
 const scores=new Map((policy?.ranked??[]).map(x=>[x.targetId,x.score]));
 const visible=policy?.visibleIds?new Set(policy.visibleIds):null;
 const orders=ready.mounts.flatMap(m=>{
  if(m.proximity){const targetHex=aiEnergyMineHex(s,playerId,units.filter(u=>u.owner_id===playerId||!npcAttackAllowed(s,playerId,u.owner_id)||!visible||visible.has(u.id)),m.hexTargets,m.origin);return targetHex?[{mountId:m.mountId,salvos:[],targetHex}]:[];}
  const targets=m.targets.filter(t=>(!visible||visible.has(t.id))&&(!t.missileChoices||aiMissileChoice(t))&&aiBallisticSalvoPlan(m,t,ready.kind)).sort((a,b)=>Number(b.id===policy?.preferredId)-Number(a.id===policy?.preferredId)||(scores.get(b.id)??-Infinity)-(scores.get(a.id)??-Infinity)||a.distance-b.distance||String(a.id).localeCompare(String(b.id)));
  const target=targets[0];if(!target)return [];
  const plan=aiBallisticSalvoPlan(m,target,ready.kind);
  if(!plan)return [];
  return [{mountId:m.mountId,salvos:[{targetId:target.id,...plan,...(target.missileChoices?{missileType:aiMissileChoice(target).code}:{})}],...(ready.kind==='fighter-flight'&&m.navigatorAvailable?{navigatorTargetId:target.id}:{})}];
 });
 return {type:'ballistic-launch',shipId:ready.unitId,orders};
}

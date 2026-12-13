import {segmentedAttackId} from './shadow-slicer.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {fighterFlightStatus} from './centauri-combat-data.mjs';
import {interceptModifiers} from './weapon-interception.mjs';
import {fighterWeaponReadiness} from './fighter-weapons.mjs';
import {fighterFlightData} from './fighter-catalog.mjs';
import {isShadowFighter} from './shadow-fighter-bombs.mjs';

const small=u=>['fighter-flight','shuttle','combat-flyer'].includes(u.kind);

// Compendium pp. 35–36, 48, 60: assignments are locked before any dice,
// but a weapon lost to an earlier firing tier cannot intercept a later one.
// Never mutate the committed declarations or reuse the earlier damage snapshot.
// Do not recheck arming history: committed defensive guns are already reserved.
export function laterTierDefenceInputs({turn,units,declarations,defences,shipTargets,condition=effectiveCondition,flightStatus=fighterFlightStatus,readyCount=()=>null}){
 const byId=new Map(units.map(u=>[u.id,u]));
 const conditions=new Map();
 const live=u=>{
  if(!u||u.withdrawn)return false;
  if(small(u))return u.status==='deployed'&&(u.kind!=='fighter-flight'||flightStatus(u).activeCount>0);
  const trial=u.private_state?.trial;
  if(!trial)return false;
  if(!conditions.has(u.id))conditions.set(u.id,condition(trial,turn));
  return !conditions.get(u.id).shipDestroyed;
 };
 const available=shot=>{
  const u=byId.get(shot.shipId);if(!live(u)||small(u))return false;
  const c=conditions.get(u.id),t=u.private_state.trial;
  if(c.powerOff||c.commandDisabled||c.satelliteWeaponsLocked||c.capturedWeaponsLocked||c.shadowPhase?.fireBlocked)return false;
  const ids=shot.vorlon?.mountIds??[shot.mountId];
  if(ids.some(id=>c.destroyedSystems?.includes(id)||t.powerAllocation?.deactivated?.includes(id)||c.burstPower?.forced?.includes(id)))return false;
  return !!shot.vorlon||!c.weapons?.[shot.mountId]?.destroyedGuns?.includes(shot.gun);
 };
 const committed=[...new Map(defences.flatMap(d=>d.fighterAttacks??[]).map(a=>[a.id,a])).values()];
 const directions=Object.assign({},...defences.map(d=>d.directions??{}));
 const fighterAttacks=committed.flatMap(a=>{
  const source=byId.get(a.source.id),target=byId.get(a.target.id);
  if(!live(source)||!live(target)||(!small(target))!==shipTargets)return [];
  const flightSize=source.kind!=='fighter-flight'||a.individual?1:Math.min(a.flightSize,readyCount(source,a)??flightStatus(source).activeCount);
  return flightSize>0?[{...a,source,target,flightSize,direction:directions[source.id+':'+target.id]??a.direction}]:[];
 });
 const ids=new Set(fighterAttacks.map(a=>a.id));
 const reserved=declarations.map(d=>({...d,fire:{...d.fire,shots:d.fire.shots.filter(x=>x.role==='defensive'&&available(x))}}));
 const keys=new Set(reserved.flatMap(d=>d.fire.shots.map(segmentedAttackId)));
 const filtered=defences.map(d=>({...d,defence:{...d.defence,assignments:(d.defence?.assignments??[]).filter(a=>ids.has(a.attackId)&&keys.has(segmentedAttackId(a)))}}));
 const fighterModifiers={};
 for(const d of defences)for(const [id,m] of Object.entries(d.fighterModifiers??{})){
  if(!ids.has(id))continue;
  const contributions=m.contributions.filter(c=>{
   // The canonical group identity includes its flight and individual slot.
   // Legacy contributions without a recognised group identity are retained.
   let key;try{key=JSON.parse(c.groupId);}catch{return true;}
   if(!Array.isArray(key)||key[0]!=='fighter-defence')return true;
   const f=byId.get(key[1]);return live(f)&&f.kind==='fighter-flight'&&flightStatus(f).activeSlots.includes(key[3]);
  });
  const v=fighterModifiers[id]??={total:0,contributions:[]};v.total+=contributions.reduce((n,c)=>n+c.modifier,0);v.contributions.push(...contributions);
 }
 return {declarations:reserved,defences:filtered,ships:units,fighterAttacks,fighterModifiers};
}
export function laterFighterInterception(s,units,shipTargets){
 const inputs=laterTierDefenceInputs({turn:s.turn,units,declarations:s.declarations,defences:s.defences,shipTargets,readyCount:(f,a)=>{
  if(!isShadowFighter(f))return null;
  const w=fighterWeaponReadiness(fighterFlightData(f.flightType),f,s.turn).find(w=>w.id===JSON.parse(a.id).at(-1));return w?.readySlots?.length??null;
 }});
 return interceptModifiers({...inputs,scenario:s.scenario});
}

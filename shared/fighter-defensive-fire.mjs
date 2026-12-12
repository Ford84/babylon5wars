import {isShadowFighter} from './shadow-fighter-bombs.mjs';
import {fighterFlightData,fighterFlightStatus} from './centauri-combat-data.mjs';
import {selectFighterWeapon,recordFighterWeaponFire,fighterWeaponOrderSlots} from './fighter-weapons.mjs';
import {bearingDegrees} from './weapon-targeting.mjs';
import {fighterWeaponArc} from './fighter-targeting.mjs';
import {improvedDefensiveFire} from './first-one-supplementary.mjs';
import {sensorProfile} from './advanced-defences.mjs';

// Compendium: Flight Level Defensive Fire; Defensive Intercept mission.
export function fighterDefensiveReserve(flight,turn,weaponId='primary'){
 if(flight.kind!=='fighter-flight'||flight.status!=='deployed')throw new RangeError('Flight not deployed');
 const data=fighterFlightData(flight.flightType),weapon=selectFighterWeapon(data,flight,turn,weaponId);
 const rating=Object.hasOwn(weapon,'interceptRating')?weapon.interceptRating:-1;
 if(!Number.isInteger(rating)||rating>=0||weapon.weaponClass==='laser')throw new RangeError('Weapon cannot intercept');
 const groups=(weapon.readySlots??fighterFlightStatus(flight).activeSlots).flatMap(slot=>Array.from({length:weapon.linked?1:weapon.guns},(_,i)=>({id:JSON.stringify(['fighter-defence',flight.id,turn,slot,i+1,...(weapon.id==='tail'||weapon.id==='secondary'||isShadowFighter(data)&&weapon.id==='tertiary'?[weapon.id]:[])]),slot,rating:rating*(weapon.linked?weapon.guns:1)})));
 if(!groups.length)throw new RangeError('No surviving fighters');
 return {flightId:flight.id,turn,weaponId,groups,total:groups.reduce((n,g)=>n+g.rating,0)};
}
export function resolveFighterDefensiveFire({flight,turn,weaponId='primary',assignments,attacks,offensiveOrders=[],defensiveInterceptMission=false,firstOneRules={}}){
 const reserve=fighterDefensiveReserve(flight,turn,weaponId),data=fighterFlightData(flight.flightType),weapon=selectFighterWeapon(data,flight,turn,weaponId);
 if(offensiveOrders.some(o=>o.attackerId===flight.id&&fighterWeaponOrderSlots(data,o.weaponId??'primary').some(k=>fighterWeaponOrderSlots(data,weaponId).includes(k))))throw new RangeError('Flight cannot fire offensively and defensively');
 if(!Array.isArray(assignments)||!Array.isArray(attacks))throw new RangeError('Invalid defensive orders');
 const used=new Set(),modifiers=Object.create(null);
 for(const a of assignments){
  const group=reserve.groups.find(g=>g.id===a.groupId),attack=attacks.find(x=>x.id===a.attackId);
  if(!group||used.has(group.id)||!attack||attack.interceptable!==true||attack.source?.owner_id===flight.owner_id)throw new RangeError('Invalid defensive assignment');
  if(defensiveInterceptMission&&!attack.ballistic)throw new RangeError('Defensive Intercept mission only engages ballistic weapons');
  const own=(attack.targets??[attack.target]).some(x=>x?.id===flight.id&&x.owner_id===flight.owner_id);
  const escort=defensiveInterceptMission&&attack.ballistic===true&&!['fighter-flight','shuttle','combat-flyer'].includes(attack.target?.kind)&&attack.target?.owner_id===flight.owner_id&&attack.target.q===flight.q&&attack.target.r===flight.r;
  if(!own&&!escort)throw new RangeError('Flight cannot protect this target');
  const source=attack.ballistic?attack.launchHex:attack.source;
  if(!source||!fighterWeaponArc(flight,source,bearingDegrees(flight,source,{sameHexPrevious:flight.sameHexPrevious?.[source.id]??attack.sameHexPrevious??null}),weapon))throw new RangeError('Incoming attack outside fighter arc');
  used.add(group.id);
  const m=modifiers[attack.id]??={total:0,contributions:[]};
  const policy=improvedDefensiveFire({defenderProfile:data,defensiveWeapon:weapon,incomingWeapon:{category:attack.ballistic?'ballistic':attack.weaponCategory,technologyOrigin:attack.technologyOrigin??attack.weaponOrigin??attack.weapon?.technologyOrigin},attackerProfile:sensorProfile(attack.source),options:firstOneRules});
  const automatic=attack.ballistic===true&&policy.automaticIntercept,multiplier=attack.ballistic?1:policy.ratingMultiplier,modifier=automatic?0:group.rating*multiplier;
  m.total+=modifier;m.contributions.push({groupId:group.id,modifier,...(automatic?{automaticIntercept:true}:{}),...(multiplier>1?{firstOneMultiplier:multiplier}:{})});
 }
 return {reserve,modifiers,flight:used.size?recordFighterWeaponFire(fighterFlightData(flight.flightType),flight,turn,weaponId,[...new Set(reserve.groups.filter(g=>used.has(g.id)).map(g=>g.slot))]):structuredClone(flight)};
}

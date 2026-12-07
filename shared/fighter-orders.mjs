import {fighterDefensiveReserve} from './fighter-defensive-fire.mjs';
import {selectFighterWeapon,fighterOrderKey} from './fighter-weapons.mjs';
import {fighterFlightData,fighterFlightStatus} from './centauri-combat-data.mjs';
export function commitFighterOrders(flights,commitments,playerId,orders,geometry,turn=1,shipTargets=[]){
 if(Object.hasOwn(commitments,playerId)||!Array.isArray(orders))throw new RangeError('Invalid or already committed fighter orders');
 const active=flights.filter(f=>f.status==='deployed'&&fighterFlightStatus(f).activeCount>0),own=active.filter(f=>f.owner_id===playerId),seen=new Set();
 const validated=orders.map(o=>{
  const a=own.find(f=>f.id===o.attackerId),b=[...active,...shipTargets].find(f=>f.id===o.targetId&&f.owner_id!==playerId);
  const key=a?fighterOrderKey(a,fighterFlightData(a.flightType),o.weaponId??'primary'):null;
  if(o.role==='defensive'){if(!a||seen.has(key))throw new RangeError('Invalid defensive flight');fighterDefensiveReserve(a,turn,o.weaponId??'primary');seen.add(key);return {attackerId:a.id,role:'defensive',weaponId:o.weaponId??'primary',...(o.defensiveInterceptMission===true?{defensiveInterceptMission:true}:{})};}
  if(!a||!b||seen.has(key)||!geometry(a,b,o).allowed)throw new RangeError('Illegal fighter attack');
  const weapon=selectFighterWeapon(fighterFlightData(a.flightType),a,turn,o.weaponId??'primary');
  seen.add(key);return {attackerId:a.id,targetId:b.id,...(o.weaponId!==undefined?{weaponId:weapon.id}:{})};
 });
 return {...commitments,[playerId]:validated};
}
export function fighterOrdersReady(flights,commitments){
 return flights.filter(f=>f.status==='deployed'&&fighterFlightStatus(f).activeCount>0).every(f=>Object.hasOwn(commitments,f.owner_id));
}
export function fighterOrdersView(flights,commitments,playerId){
 const ready=fighterOrdersReady(flights,commitments);
 return {ready,committed:Object.hasOwn(commitments,playerId),orders:ready?Object.values(commitments).flat():commitments[playerId]||[]};
}

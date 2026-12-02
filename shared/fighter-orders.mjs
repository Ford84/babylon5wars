import {selectFighterWeapon} from './fighter-weapons.mjs';
import {fighterFlightData,fighterFlightStatus} from './centauri-combat-data.mjs';
export function commitFighterOrders(flights,commitments,playerId,orders,geometry,turn=1){
 if(Object.hasOwn(commitments,playerId)||!Array.isArray(orders))throw new RangeError('Invalid or already committed fighter orders');
 const active=flights.filter(f=>f.status==='deployed'&&fighterFlightStatus(f).activeCount>0),own=active.filter(f=>f.owner_id===playerId),seen=new Set();
 const validated=orders.map(o=>{
  const a=own.find(f=>f.id===o.attackerId),b=active.find(f=>f.id===o.targetId&&f.owner_id!==playerId);
  if(!a||!b||seen.has(a.id)||!geometry(a,b).allowed)throw new RangeError('Illegal fighter attack');
  const weapon=selectFighterWeapon(fighterFlightData(a.flightType),a,turn,o.weaponId??'primary');
  if(weapon.weaponClass==='ionic')throw new RangeError('Ionic combat not enabled');
  seen.add(a.id);return {attackerId:a.id,targetId:b.id,...(o.weaponId!==undefined?{weaponId:weapon.id}:{})};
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

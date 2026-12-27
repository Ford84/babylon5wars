import React from 'react';
import {SHIP_MISSILE_RACKS,SHIP_MISSILE_TYPES,purchaseMissileMagazine,magazineSpaces} from '../shared/ship-missile-technology.mjs';
export default function MissileLoadoutPurchases({ship,loadout={},onChange}){
 const tfs=ship?.faction==='Tirrith Free State'||ship?.faction==='tirrith-free-state'||['civilian-freedom-station','civilian-freedom-station-2258'].includes(ship?.id);
 if(ship?.faction!=='Earth Alliance'&&!tfs)return null;
 const mounts=[...ship.weaponMounts.filter(m=>['class-s-missile-rack','class-l-missile-rack','class-a-missile-rack','class-b-missile-rack','class-r-missile-rack','class-so-missile-rack'].includes(m.weaponId)),...(ship.scs?.systems??ship.systems??[]).filter(s=>s.kind==='reload-rack').map(s=>({id:s.id,weaponId:'reload-rack'}))];
 if(!mounts.length)return null;
 return <details><summary>Ship Missile Loadouts</summary><p>Basic rounds are included. Special types replace magazine space and add combat points. {tfs?'TFS equipment is restricted to basic, heavy and anti-fighter missiles.':'Piercing missiles require four offensive EW against their target at impact.'}</p>{mounts.map(m=>{
 const rack=SHIP_MISSILE_RACKS[m.weaponId],current=loadout[m.id]??{[rack.defaultType]:rack.capacity};
 const codes=(rack.onlyType?[rack.onlyType]:['B','F','H','A','L','P','X','M','C']).filter(code=>!tfs||['B','H','A'].includes(code));
 const change=(code,count)=>{
 const next={...current,[code]:count};
 if(code!==rack.defaultType){const excess=Math.max(0,magazineSpaces(next)-rack.capacity);next[rack.defaultType]=Math.max(0,(next[rack.defaultType]??0)-excess);}
 onChange({...loadout,[m.id]:next});
 };
 return <fieldset key={m.id}><legend>{m.weaponId==='reload-rack'?'Reload Rack '+m.id:'Rack '+(m.mountNumber??m.id)} · {magazineSpaces(current)}/{rack.capacity} spaces · +{purchaseMissileMagazine(m.weaponId,current).points} CP</legend>{codes.map(code=>{
 const type=SHIP_MISSILE_TYPES[code],occupied=Object.entries(current).reduce((n,[id,qty])=>n+(id===code||code!==rack.defaultType&&id===rack.defaultType?0:qty*SHIP_MISSILE_TYPES[id].spaces),0),max=Math.floor((rack.capacity-occupied)/type.spaces);
 return <label key={code}>{type.name} · {code===rack.includedType?0:type.points} CP Each<select value={current[code]??0} onChange={e=>change(code,Number(e.target.value))}>{Array.from({length:max+1},(_,n)=><option key={n} value={n}>{n}</option>)}</select></label>;
 })}<button type="button" className="secondary" onClick={()=>{const next={...loadout};delete next[m.id];onChange(next);}}>Reset Rack To Standard Load</button></fieldset>;
 })}</details>;
}

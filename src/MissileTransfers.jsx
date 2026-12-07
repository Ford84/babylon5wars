import React,{useEffect} from 'react';
import {missileTransferChoices,shipMagazineRackIds,SHIP_MISSILE_TYPES} from '../shared/ship-missile-technology.mjs';
export default function MissileTransfers({hull,trial,turn,destroyed,deactivated,disabled,orders,onChange}){
 const ids=shipMagazineRackIds(hull),racks=Object.keys(ids).filter(id=>ids[id]==='reload-rack');
 const choices=disabled?[]:missileTransferChoices(hull,trial,turn,{destroyed,deactivated});
 const key=o=>JSON.stringify([o.reloadId,o.launcherId,o.code,o.direction]);
 const legal=orders.filter(o=>choices.some(c=>key(c)===key(o)));
 const oldKey=JSON.stringify(orders),newKey=JSON.stringify(legal);
 useEffect(()=>{if(oldKey!==newKey)onChange(legal);},[oldKey,newKey,onChange]);
 if(!racks.length)return null;
 return <fieldset><legend>Missile Reload Transfers</legend><p>One Missile Per Reload Rack. The Selected Launcher Cannot Fire This Turn; Transfer Completes During Adjustment.</p>{racks.map(id=>{
 const current=legal.find(o=>o.reloadId===id),used=new Set(legal.filter(o=>o.reloadId!==id).map(o=>o.launcherId));
 const available=choices.filter(o=>o.reloadId===id&&!used.has(o.launcherId));
 return <label key={id}>{hull.scs.systems.find(s=>s.id===id)?.displayName??id}<select value={current?key(current):''} disabled={disabled||!available.length} onChange={e=>{const selected=available.find(o=>key(o)===e.target.value);onChange([...legal.filter(o=>o.reloadId!==id),...(selected?[selected]:[])]);}}><option value="">No Transfer</option>{available.map(o=><option key={key(o)} value={key(o)}>{o.direction==='load'?'Load':'Unload'} {SHIP_MISSILE_TYPES[o.code].name} · {hull.scs.systems.find(s=>s.id===o.launcherId)?.displayName??o.launcherId}</option>)}</select></label>;
 })}</fieldset>;
}

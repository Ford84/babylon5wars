import React from 'react';
import {independentGunCount} from '../shared/independent-guns.mjs';
import {isMultiphasedCutter} from '../shared/shadow-phased-weapons.mjs';
import {variableRate,weaponChargeOverview} from '../shared/weapon-rate-of-fire.mjs';
import {weaponReadiness} from '../shared/weapon-readiness.mjs';
import {chargeDisplay} from './weapon-charge-display.mjs';

export default function WeaponChargeStatus({weapon,mount,trial,turn,mode,condition,weaponEffect}){
 const count=independentGunCount(weapon);
 const expanded=variableRate(weapon)||(weapon.firingOptions??[]).some(o=>o.turns>1);
 const content=<div className="weapon-charge-status">
 {Array.from({length:count},(_,i)=>{
  const gun=i+1,history=trial.weaponReadiness?.[mount.id]?.[gun];
  const powered=!condition.powerOff&&!condition.destroyedSystems.includes(mount.id)&&!trial.powerAllocation?.deactivated?.includes(mount.id)&&!weaponEffect.destroyedGuns?.includes(gun);
  const overview=weaponChargeOverview(weapon,history,turn,{powered});
  const display=chargeDisplay(overview,o=>weaponReadiness({trial,mountId:mount.id,turn,gun,rateOfFireTurns:variableRate(weapon)?o.turns:null,mode}));
  return <div className="weapon-charge-gun" key={gun}>
   {count>1&&<h4>{isMultiphasedCutter(weapon)?'Shot':'Gun'} {gun}</h4>}
   {!overview.known?<p>Arming History Unavailable</p>:<>
    <p className="weapon-charge-history">Turn {turn} · Last Fired: {history.lastFiredTurn>0?'Turn '+history.lastFiredTurn:'Not Yet Fired'} · {history.lastActivatedTurn<1?'Powered Before Battle':'Powered Since Turn '+history.lastActivatedTurn}</p>
    {display.maximum>0&&<><strong>{powered?'Charge Level: '+display.charged+' / '+display.maximum:'Offline · Charge Not Available'}</strong><progress className="weapon-charge-progress" aria-label={'Gun '+gun+' Charge Level'} max={display.maximum} value={powered?display.charged:0}/></>}
    <div className="weapon-charge-options">{display.rows.map(o=><div className="weapon-charge-option" key={o.turns}><span>{o.turns}-Turn Option · {o.damage}</span><strong className={o.ready?'weapon-charge-ready':'weapon-charge-unavailable'}>{o.status}</strong></div>)}</div>
   </>}
  </div>;
 })}
 {expanded&&<p className="hint">Future Availability Assumes Continuous Power And No Further Firing. Arcs, Targets And Other Restrictions Still Apply.</p>}
 </div>;
 return expanded?<section className="weapon-charge-summary" aria-label="Weapon Charging And Readiness">{content}</section>:<details><summary>Weapon Charging And Readiness</summary>{content}</details>;
}

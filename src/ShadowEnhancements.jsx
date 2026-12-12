import React from 'react';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {shadowEnhancementPairs,shadowEnhancementSelection,shadowEnhancementCapacities,shadowEnhancementId,shadowEnhancementSheet} from '../shared/shadow-enhancement-runtime.mjs';
export function ShadowEnhancementPurchases({hull,onChange}){
 const base=getBuiltinShip(hull?.shadowEnhancementBaseId??hull?.id),pairs=shadowEnhancementPairs(base);
 if(!pairs.length)return null;
 const selected=shadowEnhancementSelection(hull,base),caps=shadowEnhancementCapacities(base);
 const apply=next=>onChange(shadowEnhancementId(base,next));
 return <details><summary>Shadow Enhancements · +{hull.shadowEnhancements?.points??0} CP</summary>
  <p>Optional purchases apply to this ship only. Each symmetric diffuser pair may gain up to five discharge points.</p>
  {pairs.map((p,i)=><label key={p.portId}>{p.label} Port / Starboard Discharge<select aria-label={p.label+' Diffuser Discharge Increase'} value={selected.rates[i]} onChange={e=>apply({...selected,rates:selected.rates.map((n,j)=>j===i?Number(e.target.value):n)})}>{Array.from({length:6},(_,n)=><option key={n} value={n}>{p.rate+n} per diffuser · +{5*n*(2*p.rate+n+1)/2} CP</option>)}</select></label>)}
  <label>Additional Tendril Pair<select aria-label="Additional Shadow Tendril Pair" value={selected.pair+':'+selected.capacity} onChange={e=>{const [pair,capacity]=e.target.value.split(':').map(Number);apply({...selected,pair,capacity});}}><option value="0:0">None</option>{pairs.flatMap((p,i)=>caps.map(capacity=><option key={i+':'+capacity} value={(i+1)+':'+capacity}>{p.label} · {capacity} Each · +{capacity*(p.rate+selected.rates[i])} CP</option>))}</select></label>
  <p>Only one extra pair per ship. Maximum capacity follows the smallest printed tendril. Total ship cost: {hull.combatPoints} CP.</p>
 </details>;
}
export function ShadowEnhancementSheet({hull,damage}){
 const e=shadowEnhancementSheet(hull,damage);if(!e)return null;
 return <section className="panel" data-shadow-enhancement-sheet="true"><h3>Ship Control Sheet — Shadow Enhancement Supplement</h3><p>Purchased enhancements +{e.points} CP · Hull {e.totalPoints} CP. These ratings supersede the printed diffuser ratings; the original physical SCS is unchanged.</p>
 {e.ratings.map(d=><p key={d.systemId} data-diffuser-rating={d.systemId}>{d.systemId.replaceAll('_',' ')} · {d.online?'Discharge '+d.currentRate+'/'+d.rating+' per turn':'Offline · rated '+d.rating+' per turn'}</p>)}
 {e.tendrils.map(t=><div key={t.id} data-shadow-extra-tendril={t.id} data-destroyed={String(t.destroyed)}><p>{t.side} Extra Tendril · {t.systemId.replaceAll('_',' ')} · {t.destroyed?'Destroyed':t.stored+'/'+t.capacity+' energy stored'}</p><svg role="img" aria-label={t.side+' extra tendril '+(t.destroyed?'destroyed':t.stored+' of '+t.capacity+' stored')} viewBox="0 0 180 16" style={{width:'180px',maxWidth:'100%',height:'auto'}}>{Array.from({length:Math.max(t.capacity,t.stored)},(_,i)=><rect key={i} x={i*11+1} y="1" width="10" height="12" fill={t.destroyed?'#b91c38':i<t.stored?'#704aaa':'white'} stroke="#333" strokeWidth=".7"/>)}</svg></div>)}
 </section>;
}

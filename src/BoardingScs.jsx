import React from 'react';
import {breachingPodProfileById,shuttleEffectiveThrust} from '../shared/breaching-pod-catalog.mjs';
import {boardingScsCards} from '../shared/boarding-scs.mjs';
const slotLabel={shuttles:'Ordinary Shuttle',fighters:'Fighter',assault:'Assault Shuttle'};
export default function BoardingScs({ship,pods,reserve}){
 const cards=boardingScsCards(pods),height=Math.max(132,110+Math.ceil(cards.length/2)*128);
 return <svg viewBox={'0 0 612 '+height} className="live-scs-page boarding-scs-supplement" role="img" aria-label={ship.label+' Boarding Supplement'} fontFamily="City, Arial, sans-serif" fill="#231f20" fontWeight="500">
 <rect width="612" height={height} fill="white"/><rect x="14" y="14" width="584" height={height-28} fill="none" stroke="#231f20" strokeWidth="1.3"/>
 <text x="30" y="36" fontFamily="Babylon5, City, sans-serif" fontSize="18">BOARDING COMPLEMENT</text>
 <text x="30" y="53" fontSize="11">{ship.label} · Supplement To Ship Control Sheet</text>
 <text x="30" y="69" fontSize="9">Simulator Supplement · {pods.some(p=>p.stats?.provisional===true||breachingPodProfileById(p.craftType)?.provisional===true)?'Includes Legacy Provisional Equipment':'Source-Verified Equipment Profiles'}</text>
 <text x="30" y="85" fontSize="10">Pods: {cards.length} · Marines In Reserve: {reserve??'Not Disclosed'} · Red Cross = Destroyed Box</text>
 {cards.map(({craft:c,x,y,boxes,damage,rects},i)=><g key={c.id} data-pod-card={c.id} aria-label={c.label}>
  <rect x={x} y={y} width="270" height="118" fill="none" stroke="#231f20" strokeWidth="1"/>
  <rect x={x} y={y} width="270" height="20" fill="#d2d3d4" stroke="#231f20"/>
  <text x={x+8} y={y+14} fontSize="10">{(breachingPodProfileById(c.craftType)?.provisional?'Legacy Breaching Pod':c.stats.name??'Breaching Pod').toUpperCase()} {i+1}</text>
  <text x={x+8} y={y+34} fontSize="9">{c.podSlot==='dedicated'?'Dedicated Breaching Pod Slot':'Replaces '+(slotLabel[c.podSlot]??'Hangar')+' Slot'} {c.podSlotNumber??'?'}</text>
  <text x={x+8} y={y+47} fontSize="9">Thrust {shuttleEffectiveThrust(c)} · Armour {c.stats.armour} · Defence {c.stats.defence.forward}/{c.stats.defence.port}</text>
  <text x={x+8} y={y+60} fontSize="9">Initiative +{c.stats.initiativeBonus} · {c.stats.weapon?'Armed +'+c.stats.offensiveBonus:'Unarmed'} · {c.stats.cost} CP{c.stats.provisional===true||breachingPodProfileById(c.craftType)?.provisional===true?' (Provisional)':''}</text>
  <text x={x+8} y={y+73} fontSize="9">{c.podAttachment?'Attached · '+c.podAttachment.section:c.status} · {c.marineLoaded?'Marine Aboard':'Empty'}</text>
  <text x={x+8} y={y+87} fontSize="9">Damage {damage}/{boxes}{c.stats.weapon?' · 2 Linked 1D6+5 · −2/hex':''}</text>
  {rects.map(([bx,by,bw,bh],j)=><g key={j} data-pod-box={j+1} data-marked={j<damage?'true':'false'}><title>{c.label} · Damage Box {j+1}{j<damage?' · Destroyed':''}</title><rect x={bx} y={by} width={bw} height={bh} fill={j<damage?'#f18c9d':'white'} stroke="#231f20" strokeWidth=".7"/>{j<damage&&<path d={`M${bx+.6},${by+.6} L${bx+bw-.6},${by+bh-.6} M${bx+bw-.6},${by+.6} L${bx+.6},${by+bh-.6}`} stroke="#ab0724" strokeWidth="1.3"/>}</g>)}
 </g>)}
 </svg>;
}

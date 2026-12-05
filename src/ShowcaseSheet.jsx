import React,{useState} from 'react';
import ScsArtwork from './ScsArtwork.jsx';

// Preview only. Never use a ship damage renderer for a fighter or a carrier-printed small craft.
function FighterReference({fighter:f,hasOriginal=false}){
 const stats=[['Combat Points',f.combatPoints],['Flight Combat Points',f.fullFlightCombatPoints],['Free Thrust',f.freeThrust],['Initiative Bonus',f.initiativeBonus],['Offensive Bonus',f.offensiveBonus],['Jinking Limit',f.jinkingLimit],['Structure Boxes',f.structureBoxes],['Ramming Factor',f.rammingFactor],['Turn Cost Divisor',f.turnCostDivisor],['Turn Delay',f.turnDelay],['Acceleration Cost',f.accelerationCost],['Deceleration Cost',f.decelerationCost],['Pivot Cost',f.pivotCost],['Roll Cost',f.rollCost]];
 const weapons=[f.weapon,f.alternateWeapon,f.ammunitionWeapon].filter(Boolean);
 return <svg viewBox="0 0 612 792" className="live-scs-page" role="img" aria-label={f.name+' generated reference sheet'}>
  <rect width="612" height="792" fill="white"/><g fill="#151515" fontFamily="City, Arial, sans-serif" fontSize="15">
  <text x="28" y="40" fontSize="23" fontWeight="bold">{f.name}</text>
  <text x="28" y="65" fontSize="12">Game catalogue reference · not the original printed SCS</text>
  <text x="28" y="91">{f.faction} · {f.class} · Service year {f.serviceYear}</text>
  {stats.map(([label,value],i)=><g key={label}><text x={28+(i%2)*282} y={125+Math.floor(i/2)*25}>{label}</text><text x={288+(i%2)*282} y={125+Math.floor(i/2)*25} textAnchor="end">{String(value??'—')}</text></g>)}
  <line x1="28" x2="584" y1="302" y2="302" stroke="#888"/>
  <text x="28" y="326" fontWeight="bold">Facing</text><text x="280" y="326" fontWeight="bold">Defence</text><text x="470" y="326" fontWeight="bold">Armour</text>
  {['forward','port','starboard','aft'].map((side,i)=><g key={side}><text x="28" y={352+i*23}>{side[0].toUpperCase()+side.slice(1)}</text><text x="300" y={352+i*23}>{f.defence[side]}</text><text x="490" y={352+i*23}>{f.armour[side]}</text></g>)}
  <text x="28" y="452" fontWeight="bold">Weapons</text>
  {weapons.map((w,i)=><text key={i} x="28" y={476+i*22}>{w.name??w.label??w.id}</text>)}
  <text x="28" y="557" fontWeight="bold">One Flight — {f.fighterCount} Fighters</text>
  {Array.from({length:f.fighterCount},(_,i)=><g key={i} transform={`translate(${30+(i%3)*190} ${582+Math.floor(i/3)*85})`}><text y="0">Fighter {i+1}</text>{Array.from({length:f.structureBoxes},(_,j)=><rect key={j} x={(j%6)*20} y={12+Math.floor(j/6)*20} width="17" height="17" fill="none" stroke="#151515"/>)}</g>)}
  <text x="28" y="774" fontSize="11">{hasOriginal?'Read-only game data · original FCS available separately':'Read-only game data · printed flight sheet not yet imported'}</text></g>
 </svg>;
}
export default function ShowcaseSheet({sheet,onClose}){
 const [original,setOriginal]=useState(!sheet.catalogueFirst);
 return <div className="scs-diagram-overlay" role="dialog" aria-modal="true" aria-label={sheet.label+' Ship Systems'} onClick={e=>{if(e.target===e.currentTarget)onClose();}}>
  <section className="scs-diagram-dialog live-scs"><div className="sectionhead"><h2>{sheet.label} — {sheet.kind==='fighter-reference'?'Reference Sheet':'Control Sheet'}</h2><div className="scs-header-actions">{sheet.catalogueFirst&&<button type="button" onClick={()=>setOriginal(v=>!v)}>{original?'View Fighter Data':'View Original FCS'}</button>}{sheet.url&&<a href={sheet.url} target="_blank" rel="noopener noreferrer">Open SVG</a>}<button onClick={onClose}>Close</button></div></div>
   <p>{sheet.note??(sheet.kind==='fighter-reference'?'Read-only game catalogue reference. Original printed SVG has not yet been imported.':'Read-only Control Sheet Preview')}</p>
   {sheet.url&&original?<svg key={sheet.url} viewBox="0 0 612 792" className="live-scs-page" role="img" aria-label={sheet.label+' Control Sheet'}><ScsArtwork source={sheet.url}/></svg>:<FighterReference fighter={sheet.fighter} hasOriginal={!!sheet.url}/>}
  </section>
 </div>;
}

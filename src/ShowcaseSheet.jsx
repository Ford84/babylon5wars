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
// Individual small craft card: no carrier sheet, no fighter-flight assumptions.
function CraftReference({craft,arcs}){
 const stats=[['Combat Points',craft.cost],['Free Thrust',craft.thrust],['Initiative Bonus','+'+craft.initiativeBonus],['Offensive Bonus','+'+craft.offensiveBonus],['Structure Boxes',craft.boxes],['Armour',craft.armour],['Forward / Aft Defence',craft.defence.forward],['Port / Starboard Defence',craft.defence.port]];
 const point=(deg,r)=>[r*Math.sin(deg*Math.PI/180),-r*Math.cos(deg*Math.PI/180)];
 return <svg viewBox="0 0 612 792" className="live-scs-page" role="img" aria-label="Minbari Combat Flyer control card">
  <rect width="612" height="792" fill="white"/>
  <g fontFamily="City, Arial, sans-serif" fill="#151515" fontSize="15">
   <rect x="25" y="24" width="562" height="46" fill="#231f20"/>
   <text x="38" y="56" fontFamily="Badloc ICG, City, sans-serif" fontSize="28" fill="white">Minbari Combat Flyer</text>
   <text x="28" y="98" fontSize="13">Individual Armed Shuttle · Read-only Catalogue Reference</text>
   <text x="28" y="139" fontWeight="500" fontSize="18">Combat Statistics</text>
   {stats.map(([label,value],i)=><g key={label}><text x="28" y={170+i*25}>{label}</text><text x="580" y={170+i*25} textAnchor="end">{value}</text><line x1="28" y1={177+i*25} x2="584" y2={177+i*25} stroke="#d5d5d5"/></g>)}
   <text x="28" y="397" fontSize="18">Weapons · {craft.weapon.gunIds.length} Light Fusion Cannons</text>
   <text x="28" y="425">Damage per gun: {craft.weapon.damage}</text>
   <text x="28" y="450">Range penalty: {craft.weapon.rangePenaltyPerHex} per hex</text>
   <text x="28" y="475">Rate of fire: Once per turn</text>
   {Object.entries(arcs).map(([id,arc],i)=>{const [x1,y1]=point(arc.start,40),[x2,y2]=point(arc.end,40);return <g key={id} transform={`translate(${390+i*120} 451)`}><circle r="40" fill="none" stroke="#222"/><path d={`M0 0 L${x1} ${y1} A40 40 0 0 1 ${x2} ${y2} Z`} fill="#777"/><path d="M0 -12 L7 10 L0 6 L-7 10 Z" fill="#151515"/><text y="60" textAnchor="middle" fontSize="12">Gun {id}</text></g>})}
   <text x="28" y="557" fontSize="18">Individual Structure Track</text>
   {Array.from({length:craft.boxes},(_,i)=><rect data-craft-damage-box={i+1} key={i} x={28+(i%4)*28} y={576+Math.floor(i/4)*28} width="28" height="28" fill="none" stroke="#222" strokeWidth="1.5"/>)}
   <text x="28" y="748" fontSize="12">Source: Ships of the Fleet · Sharlin / Tinashi Combat Flyers datacard</text>
   <text x="28" y="770" fontSize="11">Carrier complement and current damage are tracked in battle.</text>
  </g>
 </svg>;
}
export default function ShowcaseSheet({sheet,onClose}){
 const [original,setOriginal]=useState(!sheet.catalogueFirst);
 return <div className="scs-diagram-overlay" role="dialog" aria-modal="true" aria-label={sheet.label+' Ship Systems'} onClick={e=>{if(e.target===e.currentTarget)onClose();}}>
  <section className="scs-diagram-dialog live-scs"><div className="sectionhead"><h2>{sheet.label} — {sheet.kind==='fighter-reference'?'Reference Sheet':'Control Sheet'}</h2><div className="scs-header-actions">{sheet.catalogueFirst&&<button type="button" onClick={()=>setOriginal(v=>!v)}>{original?'View Fighter Data':'View Original FCS'}</button>}{sheet.url&&<a href={sheet.url} target="_blank" rel="noopener noreferrer">Open SVG</a>}<button onClick={onClose}>Close</button></div></div>
   <p>{sheet.note??(sheet.kind==='fighter-reference'?'Read-only game catalogue reference. Original printed SVG has not yet been imported.':'Read-only Control Sheet Preview')}</p>
   {sheet.url&&original?<svg key={sheet.url} viewBox="0 0 612 792" className="live-scs-page" role="img" aria-label={sheet.label+' Control Sheet'}><ScsArtwork source={sheet.url}/></svg>:sheet.kind==='craft-reference'?<CraftReference craft={sheet.craft} arcs={sheet.arcs}/>:<FighterReference fighter={sheet.fighter} hasOriginal={!!sheet.url}/>}
  </section>
 </div>;
}

import React,{useState,useLayoutEffect,useRef} from 'react';
import {createPortal} from 'react-dom';
import ScsArtwork from './ScsArtwork.jsx';
import FederationSourceSheet from './FederationSourceSheet.jsx';
import {fighterCardStats,craftCardStats,weaponCardRows,fighterSpecialRules,fighterDamageLayout} from '../shared/small-craft-card.mjs';

// Cards are generated from the same immutable catalogue records used by the game.
// The original FCS remains separately available; never depict a carrier as a craft.
function Stats({rows}){return <dl className="craft-card-stats">{rows.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{String(v)}</dd></div>)}</dl>;}
function Defences({data,armour,shielded}){return <table className="craft-card-table"><thead><tr><th>Facing</th><th>Defence</th><th>Armour</th></tr></thead><tbody>{['forward','port','starboard','aft'].map(k=><tr key={k}><td>{k[0].toUpperCase()+k.slice(1)}</td><td>{data?.[k]??'—'}{shielded?.[k]!=null?' ('+shielded[k]+')':''}</td><td>{typeof armour==='number'?armour:armour?.[k]??'—'}</td></tr>)}</tbody></table>;}
function WeaponCard({weapon,arcs}){if(!weapon)return <p>Unarmed</p>;return <section className="craft-weapon-card"><h4>{weapon.name??weapon.label??weapon.id}</h4><Stats rows={weaponCardRows(weapon)}/>{arcs&&Object.keys(arcs).length>0&&<p>Firing Arcs (relative to forward): {Object.entries(arcs).map(([id,a])=>'Gun '+id+': '+a.start+'°–'+a.end+'° ('+a.coverageDegrees+'°)').join(' · ')}</p>}</section>;}
export function FighterReference({fighter:f,hasOriginal=false}){
 const layout=fighterDamageLayout(f),width=Math.max(1,...layout.map(p=>p[0]+1)),height=Math.max(1,...layout.map(p=>p[1]+1)),rules=fighterSpecialRules(f);
 return <section className="small-craft-card" role="img" aria-label={f.name+' generated reference sheet'} data-fighter-card={f.id}>
 <h3>{f.name}</h3><p>{f.faction} · {f.class} · Service {f.serviceEra??f.serviceYear}</p>
 <Stats rows={fighterCardStats(f)}/><Defences data={f.defence} armour={f.armour} shielded={f.shieldedDefence}/>
 <h4>Weapons</h4>{[f.weapon,f.alternateWeapon,f.ammunitionWeapon].filter(Boolean).map((w,i)=><WeaponCard key={i} weapon={w}/>)}
 {rules.length>0&&<><h4>Special Rules</h4><Stats rows={rules}/></>}
 {f.flightLevelCombat?.length>0&&<><h4>Relative Flight Level Combat</h4><Stats rows={f.flightLevelCombat.map(x=>[x.relative,x.fraction])}/></>}
 <h4>{f.fighterCount===1?'Individual Fighter':'One Flight — '+f.fighterCount+' Fighters'}</h4><div className="fighter-card-tracks">{Array.from({length:f.fighterCount},(_,i)=><div key={i}><span>Fighter {i+1}</span><svg viewBox={'0 0 '+(width*14+2)+' '+(height*14+2)} role="img" aria-label={'Fighter '+(i+1)+' structure track'}>{layout.map(([x,y],j)=><rect data-fighter-damage-box={j+1} key={j} x={x*14+1} y={y*14+1} width="13" height="13" fill="none" stroke="currentColor"/>)}</svg></div>)}</div>
 <p className="hint">Read-only game data · {hasOriginal?'original FCS available separately':'printed flight sheet not yet imported'} · {f.flightTracks||f.individualTracks?'printed structure arrangement':'schematic structure track'}</p></section>;
}
export function CraftReference({craft,arcs,label,sourceLabel}){
 return <section className="small-craft-card" role="img" aria-label={label+' control card'} data-individual-craft-card={craft.id}><h3>{label}</h3><p>Individual Craft · Read-only Catalogue Reference</p><Stats rows={craftCardStats(craft)}/><Defences data={craft.defence} armour={craft.armour}/><h4>Weapons</h4><WeaponCard weapon={craft.weapon} arcs={arcs}/><h4>Individual Structure Track</h4><div className="craft-reference-damage-track">{Array.from({length:craft.boxes},(_,i)=><span data-craft-damage-box={i+1} key={i}/>)}</div><p className="hint">{sourceLabel}</p></section>;
}
export default function ShowcaseSheet({sheet,onClose,openerRef}){
 const [original,setOriginal]=useState(!sheet.catalogueFirst),dialogRef=useRef(null),closeRef=useRef(null),closeCallback=useRef(onClose);
 useLayoutEffect(()=>{closeCallback.current=onClose;},[onClose]);
 useLayoutEffect(()=>{
  const dialog=dialogRef.current,button=closeRef.current,doc=dialog.ownerDocument,win=doc.defaultView;
  const opener=openerRef?.current??doc.activeElement;
  let dismissed=false,backdropPress=false;
  // Close the native top layer synchronously and synchronise owner state once.
  const dismiss=()=>{
   if(dismissed)return;
   dismissed=true;
   if(dialog.open)dialog.close();
   closeCallback.current();
  };
  const closeClick=e=>{e.preventDefault();e.stopPropagation();dismiss();};
  const cancel=e=>{e.preventDefault();e.stopPropagation();dismiss();};
  const escape=e=>{
   if(e.key!=='Escape'||!dialog.open||!dialog.matches(':modal'))return;
   e.preventDefault();e.stopImmediatePropagation();dismiss();
  };
  const pointerDown=e=>{backdropPress=e.target===dialog;};
  const pointerCancel=()=>{backdropPress=false;};
  const backdropClick=e=>{
   const outside=e.target===dialog&&backdropPress;
   backdropPress=false;
   if(outside){e.stopPropagation();dismiss();}
  };
  button.addEventListener('click',closeClick);
  dialog.addEventListener('cancel',cancel);
  dialog.addEventListener('close',dismiss);
  dialog.addEventListener('pointerdown',pointerDown);
  dialog.addEventListener('pointercancel',pointerCancel);
  dialog.addEventListener('click',backdropClick);
  win.addEventListener('keydown',escape,true);
  dialog.showModal();
  button.focus({preventScroll:true});
  return ()=>{
   button.removeEventListener('click',closeClick);
   dialog.removeEventListener('cancel',cancel);
   dialog.removeEventListener('close',dismiss);
   dialog.removeEventListener('pointerdown',pointerDown);
   dialog.removeEventListener('pointercancel',pointerCancel);
   dialog.removeEventListener('click',backdropClick);
   win.removeEventListener('keydown',escape,true);
   if(dialog.open)dialog.close();
   if(opener?.isConnected)opener.focus({preventScroll:true});
  };
 },[openerRef]);
 return createPortal(<dialog ref={dialogRef} className="showcase-scs-modal" aria-modal="true" aria-label={sheet.label+' Ship Systems'}>
  <section className="scs-diagram-dialog live-scs"><div className="sectionhead showcase-scs-toolbar"><h2>{sheet.label} — {sheet.fighter||sheet.craft?'Data Card':'Control Sheet'}</h2><div className="scs-header-actions">{sheet.catalogueFirst&&<button type="button" onClick={()=>setOriginal(v=>!v)}>{original?'View Fighter Data':'View Original FCS'}</button>}{sheet.url&&<a href={sheet.url} target="_blank" rel="noopener noreferrer">Open SVG</a>}{sheet.originalCarrierUrl&&<a href={sheet.originalCarrierUrl} target="_blank" rel="noopener noreferrer">View Source Carrier SCS</a>}<form method="dialog" style={{display:'flex',margin:0}}><button ref={closeRef} type="submit" value="close">Close</button></form></div></div>
   <div className="showcase-scs-content">
   <p>{sheet.note??(sheet.kind==='fighter-reference'?'Read-only game catalogue reference. Original printed SVG has not yet been imported.':'Read-only Control Sheet Preview')}</p>
   {sheet.url&&original?<svg key={sheet.url} viewBox="0 0 612 792" className="live-scs-page" role="img" aria-label={sheet.label+' Control Sheet'}>{sheet.id==='federation-constellation-v4-2e-st'?<FederationSourceSheet/>:<ScsArtwork source={sheet.url}/>}</svg>:sheet.kind==='craft-reference'?<CraftReference craft={sheet.craft} arcs={sheet.arcs} label={sheet.label} sourceLabel={sheet.sourceLabel}/>:<FighterReference fighter={sheet.fighter} hasOriginal={!!sheet.url}/>}
   </div>
  </section>
 </dialog>,document.body);
}

import React from 'react';
import {SCENARIO_CELL_COLOURS} from '../shared/planet-cracker-scenario-ui.mjs';
import {planetCrackerObjectCategory} from '../shared/planet-cracker-beam.mjs';
export function ScenarioHexOverlay({cells,xy,size}){
 const points=(p,r)=>Array.from({length:6},(_,i)=>{const a=(60*i-30)*Math.PI/180;return (p.x+r*Math.cos(a))+','+(p.y+r*Math.sin(a));}).join(' ');
 return <g pointerEvents="none" aria-label="Scenario Objects And Beam Preview">{cells.map(c=>{const p=xy(c.q,c.r);return <g key={c.q+','+c.r} data-scenario-hex={c.q+','+c.r} data-scenario-category={c.category||undefined} data-beam-preview={c.beam?'true':undefined}>
 {c.category&&<polygon points={points(p,size*.87)} fill={SCENARIO_CELL_COLOURS[c.terrainKind??c.category]} fillOpacity=".32" stroke={SCENARIO_CELL_COLOURS[c.terrainKind??c.category]} strokeWidth="1.4"/>}
 {c.beam&&<polygon points={points(p,size*.95)} fill={SCENARIO_CELL_COLOURS.beam} fillOpacity=".25" stroke={SCENARIO_CELL_COLOURS.beam} strokeWidth="2"/>}
 <title>{[...c.objects.map(o=>o.label),...(c.beam?['Beam Preview']:[])].join(' · ')}</title>
 </g>;})}</g>;
}
export function ScenarioMapLegend({objects=[],cells=[]}){
 if(!objects.length&&!cells.some(c=>c.beam))return null;
 return <div className="hint" aria-label="Scenario Map Legend">{objects.length>0&&<p>{objects.map(o=><span key={o.id} style={{display:'inline-block',marginRight:'1em'}}><span style={{color:SCENARIO_CELL_COLOURS[o.terrainKind??planetCrackerObjectCategory(o.kind)]}}>■ </span>{o.label} · {o.hexes.length} Hex{o.hexes.length===1?'':'es'}</span>)}</p>}{cells.some(c=>c.beam)&&<p><span style={{color:SCENARIO_CELL_COLOURS.beam}}>■ </span>Projected Beam Row · not a committed shot</p>}</div>;
}

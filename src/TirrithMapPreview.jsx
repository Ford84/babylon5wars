import React from 'react';
import {MAP_PRESETS} from '../shared/battle-setup.mjs';
import {hexWorld,landscapePoint,landscapeBoardFrame} from '../shared/map-camera.mjs';
import {tirrithCelestialPlacement} from '../shared/terrain-models.mjs';
import {tirrithInstallations} from '../shared/tirrith-system.mjs';

// A read-only overview is available as soon as the scenario is selected.
export default function TirrithMapPreview({preset}){
 if(preset!=='tirrith_system')return null;
 const map=MAP_PRESETS[preset],frame=landscapeBoardFrame(map);
 const project=(x,z)=>landscapePoint(x,z);
 const moon=tirrithCelestialPlacement(map).find(p=>p.id==='tirrith-fixed-moon');
 const m=project(moon.x,moon.z),radius=moon.radius*1.25;
 const left=Math.min(frame.minX,m.x-radius)-50,right=Math.max(frame.maxX,m.x+radius)+50;
 const top=Math.min(frame.minZ,m.z-radius)-50,bottom=Math.max(frame.maxZ,m.z+radius)+50;
 const width=right-left,height=bottom-top;
 return <section aria-label="Tirrith fixed installations" className="panel">
  <h3>Tirrith System · Fixed installations</h3>
  <p>Freedom Station orbits beside the moon. The jump gate is approximately 700 miles from the station.</p>
  <svg role="img" aria-label="Tirrith map showing Freedom Station beside the moon and the fixed jump gate" viewBox={`${left} ${top} ${width} ${height}`} style={{width:'100%',maxHeight:320,background:'#091422',borderRadius:6}}>
   <circle cx={m.x} cy={m.z} r={radius} fill="#46556a" stroke="#9cb8ce" strokeWidth="6"/>
   <rect x={frame.minX} y={frame.minZ} width={frame.width} height={frame.depth} fill="#10263b" fillOpacity=".68" stroke="#6288ad" strokeWidth="5"/>
   <text x={m.x} y={m.z+radius*.7} fontSize="55" fill="#e7f3ff" textAnchor="middle">Tirrith IV moon</text>
   {tirrithInstallations(map).map(o=>{const p=hexWorld(o.hex.q,o.hex.r),v=project(p.x,p.z);return <g key={o.id} transform={`translate(${v.x} ${v.z})`}>
    {o.kind==='station'?<circle r="23" fill="#82d3ed" stroke="white" strokeWidth="5"/>:<rect x="-22" y="-22" width="44" height="44" rx="5" fill="#dca437" stroke="white" strokeWidth="5"/>}
    <text y="75" textAnchor="middle" fontSize="48" fill="#fff" stroke="#091422" strokeWidth="10" paintOrder="stroke">{o.label}</text>
   </g>;})}
  </svg>
 </section>;
}

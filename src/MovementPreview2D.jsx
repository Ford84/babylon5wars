import React from 'react';
import {landscapeFacingDegrees} from '../shared/ship-facing.mjs';

export default function MovementPreview2D({preview,xy,scenarioCells}){
 if(!preview)return null;
 const origin=xy(preview.origin.q,preview.origin.r),ghost=xy(preview.ghost.q,preview.ghost.r);
 const points=[origin,...preview.points.map(p=>xy(p.q,p.r))];
 const terrain=new Set(scenarioCells.filter(c=>c.category).map(c=>c.q+','+c.r));
 return <g pointerEvents="none" aria-label="Proposed movement preview" className="movement-map-preview">
  <polyline points={points.map(p=>p.x+','+p.y).join(' ')} fill="none" stroke="#87ddff" strokeWidth="2" strokeDasharray="4 3"/>
  {preview.points.map((p,i)=>{const v=xy(p.q,p.r),hazard=terrain.has(p.q+','+p.r);return <g key={i}>
   {hazard&&<circle cx={v.x} cy={v.y} r="10" fill="#f6b84b" fillOpacity=".25" stroke="#ffc45c" strokeWidth="2"/>}
   <circle cx={v.x} cy={v.y} r="6" fill="#10273b" stroke="#87ddff"/>
   <text x={v.x} y={v.y+3} fill="#fff" fontSize="8" textAnchor="middle">{i+1}</text>
  </g>;})}
  <g transform={`translate(${ghost.x} ${ghost.y}) rotate(${landscapeFacingDegrees(preview.ghost.facing)})`} opacity=".65">
   <path d="M0 -12 L6 -3 L4 9 L0 5 L-4 9 L-6 -3 Z" fill="#a8e7ff" stroke="#fff" strokeDasharray="3 2"/>
   <path d="M-4 -15 L0 -20 L4 -15 Z" fill="#ffd98a"/>
  </g>
  {Number.isInteger(preview.ghost.travelFacing)&&preview.ghost.travelFacing!==preview.ghost.facing&&<g transform={`translate(${ghost.x} ${ghost.y}) rotate(${landscapeFacingDegrees(preview.ghost.travelFacing)})`}><path d="M-4 -15 L0 -20 L4 -15 Z" fill="#59e58a"/></g>}
 </g>;
}

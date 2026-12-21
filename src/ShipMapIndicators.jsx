import React from 'react';
import {shipMapDirections,shipMapIndicatorAngles} from '../shared/ship-map-indicators.mjs';

export default function ShipMapIndicators({unit,preferences={facing:true,travel:true}}){
 return <g pointerEvents="none" aria-hidden="true">{shipMapDirections(unit).filter(d=>preferences[d.kind]).map(({kind,direction,colour})=>
  <g key={kind} data-ship-indicator={kind} transform={`rotate(${shipMapIndicatorAngles(direction).svgDegrees})`}>
   <path d="M -4 -13 L 0 -19 L 4 -13 L 0 -15 Z" fill={colour} stroke="#152033" strokeWidth="1" strokeLinejoin="round"/>
  </g>)}</g>;
}

export function ShipIndicatorLegend(){
 return <span className="ship-indicator-legend"><span style={{color:'#ffd98a'}}>▲</span> Facing · <span style={{color:'#59e58a'}}>▲</span> Travel when different</span>;
}

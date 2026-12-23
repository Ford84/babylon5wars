import React from 'react';

export function PivotBase2D({direction}){
 if(!direction)return null;
 return <g pointerEvents="none" aria-hidden="true" className="ship-pivot-base">
  <circle r="16" fill="none" stroke="#d2a0ff" strokeWidth="1.5" strokeDasharray="4 3"/>
  <g className={direction>0?'ship-pivot-clockwise':'ship-pivot-counterclockwise'}>
   {[0,120,240].map(a=><path key={a} transform={`rotate(${a}) scale(${direction>0?1:-1} 1)`} d="M 0 -19 L 5 -16 L 0 -13 L 1.5 -16 Z" fill="#d2a0ff" stroke="#35214c" strokeWidth=".7"/>)}
  </g>
 </g>;
}
export function MovementGuide2D({guide}){
 if(!guide)return null;
 return <g pointerEvents="none" aria-label={`Committed speed ${guide.score}, ${guide.remaining} hexes remaining`}>
  <rect x="-15" y="22" width="30" height="21" rx="5" fill="#101d30" stroke="#93d7ff" strokeWidth="1.5"/>
  <text x="0" y="38" textAnchor="middle" fontSize="17" fontWeight="bold" fill="#fff">{guide.score}</text>
  <title>{`Committed speed ${guide.score} · ${guide.remaining} hexes remaining`}</title>
 </g>;
}

import React from 'react';
import {hexWorld} from '../shared/map-camera.mjs';
import {facingLabel} from '../shared/ship-facing.mjs';
import {jumpFacingHandles,jumpKey} from './jump-placement-ui.mjs';
export function JumpPlacementOverlay({picker,xy,display,size=12,interactive=false}){
 if(!picker)return null;
 const polygon=p=>Array.from({length:6},(_,k)=>{const a=(60*k-30)*Math.PI/180;return (p.x+size*Math.cos(a))+','+(p.y+size*Math.sin(a));}).join(' ');
 return <g aria-label={interactive?'Jump point map selection':'Eligible jump point hexes'}>{picker.cells.map(cell=>{const p=xy(cell.q,cell.r),chosen=jumpKey(cell)===jumpKey(picker.chosen);return <polygon key={jumpKey(cell)} data-jump-q={interactive?cell.q:undefined} data-jump-r={interactive?cell.r:undefined} points={polygon(p)} fill={interactive?'transparent':chosen?'#f7bf49':'#2ca6c7'} fillOpacity={interactive?1:chosen?.55:.24} stroke={interactive?'none':chosen?'#ffe8a1':'#63c8df'} strokeWidth={chosen?1.7:.8} pointerEvents={interactive?'all':'none'} onClick={interactive?()=>picker.choose(cell):undefined} style={interactive?{cursor:picker.disabled?'default':'crosshair'}:undefined}/>;})}{interactive&&picker.chosen&&jumpFacingHandles(picker.chosen).map(h=>{const p=display(h.x,h.z),c=xy(picker.chosen.q,picker.chosen.r),dx=p.x-c.x,dy=p.y-c.y;return <g key={h.facing} data-jump-facing={h.facing} onClick={()=>picker.setFacing(h.facing)} style={{cursor:picker.disabled?'default':'pointer'}}><circle cx={p.x} cy={p.y} r="2.5" fill={picker.facing===h.facing?'#ffe28a':'#153044'} stroke="#fff" strokeWidth=".7"/><path d={`M ${p.x} ${p.y} L ${c.x+dx*.42} ${c.y+dy*.42}`} stroke="#fff" strokeWidth="1" pointerEvents="none"/><title>Approach From {facingLabel(h.facing)}</title></g>;})}</g>;
}

import React,{useMemo} from 'react';
import {boardHexes} from '../shared/battle-setup.mjs';
import {landscapeBoardFrame,landscapePoint,hexWorld} from '../shared/map-camera.mjs';
import {hexKey,TERRAIN_COLOURS} from '../shared/terrain-editor.mjs';
export default function TerrainHexPicker({map,zones=[],selectedId,onPick,source,disabled=false,label='Terrain hex map'}){
 const size=8,ratio=size/12,margin=12,frame=landscapeBoardFrame(map),width=frame.width*ratio+2*margin,height=frame.depth*ratio+2*margin;
 const cells=useMemo(()=>Array.from(boardHexes(map),p=>{const w=hexWorld(p.q,p.r),v=landscapePoint(w.x,w.z),x=margin+(v.x-frame.minX)*ratio,y=margin+(v.z-frame.minZ)*ratio;return {...p,key:hexKey(p),points:Array.from({length:6},(_,i)=>{const a=(60*i-30)*Math.PI/180;return (x+size*Math.cos(a))+','+(y+size*Math.sin(a));}).join(' ')};}),[map]);
 const coverage=new Map();
 for(const z of zones)for(const p of z.hexes??[]){const key=hexKey(p),old=coverage.get(key)??[];old.push(z);coverage.set(key,old);}
 return <div className="starting-map-scroll"><svg viewBox={`0 0 ${width} ${height}`} className="starting-map" style={{minWidth:Math.min(width,1800)}} role="img" aria-label={label}>
 <rect width={width} height={height} rx="6" fill="#071122"/>
 {cells.map(p=>{const z=coverage.get(p.key)??[],active=z.find(x=>x.id===selectedId),colour=(active??z.at(-1))?.colour??TERRAIN_COLOURS[(active??z.at(-1))?.type],isSource=source&&hexKey(source)===p.key;return <polygon key={p.key} data-q={p.q} data-r={p.r} data-terrain-selected={active?'true':undefined} onClick={()=>!disabled&&onPick?.({q:p.q,r:p.r})} points={p.points} fill={isSource?'#ffffff':colour??'transparent'} fillOpacity={active||isSource?'.85':'.4'} stroke={active?'#f0f6ff':'#66809f'} strokeWidth={active?1.1:.6} style={{cursor:disabled?'default':'crosshair'}}><title>{p.key}{z.length?' · '+z.map(h=>h.id).join(', '):''}</title></polygon>;})}
 </svg></div>;
}

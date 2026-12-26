import React,{useEffect,useState} from 'react';
import {TFS_FIGHTER_SHEETS,tfsFighterSheetMarkers} from '../shared/tfs-fighter-sheet.mjs';
export default function TfsFighterSheet({flights=[],type}){
 const [loaded,setLoaded]=useState(null);
 const [error,setError]=useState(null);
 const base='/images/fighters/'+type;
 useEffect(()=>{
  if(!TFS_FIGHTER_SHEETS[type])return;
  const controller=new AbortController();
  setError(null);
  fetch(base+'.cells.json',{signal:controller.signal}).then(r=>{
   if(!r.ok)throw new Error('Damage map unavailable');
   return r.json();
  }).then(cells=>{if(!Array.isArray(cells))throw new Error('Invalid damage map');setLoaded({type,cells});}).catch(e=>{if(e.name!=='AbortError')setError({type,message:e.message});});
  return ()=>controller.abort();
 },[type,base]);
 if(!TFS_FIGHTER_SHEETS[type])return null;
 const markers=loaded?.type===type?tfsFighterSheetMarkers(loaded.cells,flights,type):[];
 return <><svg viewBox="0 0 612 792" className="live-scs-page" role="img" aria-label="Original fighter control sheet with live damage">
  <image href={base+'.outlined.svg'} x="0" y="0" width="612" height="792"/>
  <g data-tfs-fighter-markers="true">{markers.map(m=><rect key={[m.flight,m.fighter,m.kind,m.index].join(':')} data-flight={m.flight} data-slot={m.fighter} data-kind={m.kind} data-marked={String(m.marked)} x={m.x} y={m.y} width={m.width} height={m.height} fill={m.marked?'#df1538':'none'} opacity={m.marked?.72:0}/>)}</g>
 </svg>{error?.type===type?<p role="alert">{error.message}</p>:loaded?.type!==type?<p>Loading fighter damage map…</p>:null}</>;
}

import React from 'react';
import ScsArtwork from './ScsArtwork.jsx';
import {shadowFighterSheetMarkers} from '../shared/shadow-fighter-sheet.mjs';
// Overlay only the authoritative snapshot already available to this viewer.
export default function ShadowFighterSheet({flights=[],source}){
 const markers=flights.slice(0,8).flatMap((flight,i)=>shadowFighterSheetMarkers(flight,i+1).map(m=>({...m,flight:i+1})));
 return <svg viewBox="0 0 612 792" className="live-scs-page" role="img" aria-label="Shadow Medium Fighter original control sheet">
  <ScsArtwork source={source}/>
  <g data-shadow-fighter-markers="true">{markers.map(m=>{const [x,y,r,b]=m.rect;return <rect key={[m.flight,m.slot,m.kind,m.tendril??'',m.index].join(':')} data-flight={m.flight} data-slot={m.slot} data-kind={m.kind} data-marked={m.marked?'true':'false'} x={x} y={y} width={r-x} height={b-y} fill={m.marked?(m.kind==='diffuser'?'#287bba':'#df1538'):'none'} opacity={m.marked?0.72:0}/>;})}</g>
 </svg>;
}

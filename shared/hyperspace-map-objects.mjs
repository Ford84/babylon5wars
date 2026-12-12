// Presentation uses authoritative saved positions, never original setup
// geometry for moving waveforms. Existing generic scenario overlays render zones.
export function hyperspaceMapObjects(s){
 const out=[];
 const w=s.scenario?.hyperspaceWhirlpool;
 if(s.hyperspaceWhirlpoolState&&w)out.push({id:'hyperspace:'+w.id,kind:'zone',hyperspaceKind:'whirlpool',centre:{...w.centre},clockwise:w.clockwise,label:'Whirlpool · '+(w.clockwise?'Clockwise':'Anticlockwise'),hexes:[{...w.centre}]});
 for(const f of s.hyperspaceWaveformState?.fields??[])out.push({id:'hyperspace:wave:'+f.id,kind:'zone',hyperspaceKind:'waveform',speed:f.speed,direction:f.direction,label:'Waveform · '+(f.speed?f.speed+' Hexes/Turn':'Static'),hexes:f.hexes.map(h=>({...h}))});
 for(const f of s.scenario?.hyperspaceRapids??[])out.push({id:'hyperspace:rapids:'+f.id,kind:'zone',hyperspaceKind:'rapids',severity:f.severity,flowDirection:f.flowDirection,label:'Rapids · Strength '+f.severity+' · Direction '+(f.flowDirection+1),hexes:f.hexes.map(h=>({...h}))});
 return out;
}

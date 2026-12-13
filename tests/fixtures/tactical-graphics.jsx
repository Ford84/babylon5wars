import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import Map3D from '../../src/Map3D.jsx';
import '../../src/style.css';
const zone=(id,type,coords,extra={})=>({id,type,hexes:coords.map(([q,r])=>({q,r})),...extra});
// Reproduce the eight-feature saved-battle mix without copying accounts or private orders.
const hazards=[
 zone('dark','dark-matter-cloud',Array.from({length:7},(_,i)=>[19-i,31])),
 zone('asteroid','asteroid',[[8,17]],{modelId:'asteroid-01',asteroidRadius:2,asteroidRotation:194,asteroidCentre:{q:8,r:17}}),
 zone('storm','electromagnetic-storm',Array.from({length:12},(_,i)=>[11+i%3,23+Math.floor(i/3)])),
 zone('meteor-a','meteor-swarm',[[15,5],[16,4],[14,5],[14,6],[12,7],[12,6],[13,6],[11,7]]),
 zone('nebula','nebula',[[17,11],[16,11],[14,13],[16,12],[15,12],[15,13],[14,14]]),
 zone('meteor-b','meteor-swarm',Array.from({length:7},(_,i)=>[4,27+i])),
 zone('debris','debris',Array.from({length:24},(_,i)=>[1+i%4,8+Math.floor(i/4)]),{strength:1}),
 zone('gravity','gravity',Array.from({length:13},(_,i)=>[1+i%5,37+Math.floor(i/5)]),{strength:1,edge:0})
];
function App(){const [quality,setQuality]=useState('performance'),[selected,setSelected]=useState(''),[lost,setLost]=useState(false);
 const ships=[{id:'focus',label:'Near Meteor',q:14,r:5,facing:0,kind:'ballistic-marker'}];
 return <>{lost?<p role="status">Graphics recovery requested</p>:<Map3D ships={ships} selected={selected} setSelected={setSelected} preset="standard-rect" terrainHazards={hazards} tacticalGraphics={quality} onTacticalGraphicsChange={setQuality} onGraphicsUnavailable={()=>setLost(true)}/>}</>;
}
createRoot(document.getElementById('root')).render(<App/>);

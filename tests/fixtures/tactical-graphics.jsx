import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import Map3D from '../../src/Map3D.jsx';
import '../../src/style.css';
import {GRAPHICS_KEY,readGraphics,saveGraphics} from '../../src/tactical-graphics.mjs';
import {MAP_PRESETS} from '../../shared/battle-setup.mjs';
import {newTerrainZone} from '../../shared/terrain-editor.mjs';
const zone=(id,type,coords,extra={})=>({id,type,hexes:coords.map(([q,r])=>({q,r})),...extra});
// Reproduce the eight-feature saved-battle mix without copying accounts or private orders.
const hazards=[
 zone('dark','dark-matter-cloud',Array.from({length:7},(_,i)=>[19-i,31])),
 zone('asteroid','asteroid',[[6,17],[6,18],[6,19],[7,16],[7,17],[7,18],[7,19],[8,15],[8,16],[8,17],[8,18],[8,19],[9,15],[9,16],[9,17],[9,18],[10,15],[10,16],[10,17]],{modelId:'asteroid-01',asteroidRadius:2,asteroidRotation:194,asteroidCentre:{q:8,r:17}}),
 zone('storm','electromagnetic-storm',[[12,23],[11,25],[13,26],[13,24],[11,24],[13,23],[12,24],[12,26],[13,25],[12,25],[11,27],[11,26]]),
 zone('meteor-a','meteor-swarm',[[15,5],[16,4],[14,5],[14,6],[12,7],[12,6],[13,6],[11,7]]),
 zone('nebula','nebula',[[17,11],[16,11],[14,13],[16,12],[15,12],[15,13],[14,14]]),
 zone('meteor-b','meteor-swarm',Array.from({length:7},(_,i)=>[4,27+i])),
 zone('debris','debris',[[5,7],[4,8],[3,9],[2,10],[1,11],[1,10],[2,9],[3,8],[4,7],[2,8],[1,9],[4,9],[3,10],[5,8],[2,11],[4,10],[3,12],[3,11],[2,12],[1,12],[1,13],[2,13],[2,14],[1,14]],{strength:1}),
 zone('gravity','gravity',[[4,37],[5,37],[7,37],[6,37],[4,38],[2,37],[3,37],[3,38],[2,38],[5,38],[3,39],[2,39],[1,39]],{strength:1,edge:0})
];
function App(){const [quality,setQuality]=useState(()=>localStorage.getItem(GRAPHICS_KEY)?readGraphics(localStorage):'performance'),[selected,setSelected]=useState(''),[lost,setLost]=useState(false),[planet,setPlanet]=useState(false);
 const changeQuality=value=>{saveGraphics(localStorage,value);setQuality(value);};
 const ships=[{id:'focus',label:'Near Meteor',q:14,r:5,facing:0,kind:'ballistic-marker'}];
 return <><button onClick={()=>setPlanet(true)}>Test Planet Assets</button>{lost?<p role="status">Graphics recovery requested</p>:<Map3D ships={ships} selected={selected} setSelected={setSelected} preset="standard-rect" terrainHazards={planet?[newTerrainZone('planet',[],MAP_PRESETS['standard-rect'])]:hazards} tacticalGraphics={quality} onTacticalGraphicsChange={changeQuality} onGraphicsUnavailable={()=>setLost(true)}/>}</>;
}
createRoot(document.getElementById('root')).render(<App/>);

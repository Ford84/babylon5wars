import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import Map3D from '../../src/Map3D.jsx';
import {modelCacheStats} from '../../src/model-loaders.js';
window.modelCacheStats=modelCacheStats;
import '../../src/style.css';
const gpuMode=new URLSearchParams(location.search).has('gpu');
const units=[
 {id:'octurion',label:'Octurion',owner_id:'p2',q:13,r:10,facing:2,speed:0,public_state:{libraryId:'centauri-octurion-v2-2e-sf'}},
 {id:'a',label:'White Star A',owner_id:'p1',q:10,r:10,facing:0,speed:0,public_state:{libraryId:'minbari-white-star-v3-2e-sf'}},
 {id:'b',label:'White Star B',owner_id:'p2',q:11,r:10,facing:3,speed:0,public_state:{libraryId:'minbari-white-star-v3-2e-sf'}},
 {id:'amar',label:'Amar',owner_id:'p1',q:12,r:10,facing:2,speed:0,public_state:{libraryId:'centauri-amar-v2-2e-sf'}},
 {id:'fighter',label:'Sentri',owner_id:'p1',kind:'fighter-flight',q:10,r:11,facing:0,flightType:'centauri-sentri-v3-2e-sf',fighters:Array.from({length:6},(_,i)=>({slot:i+1}))},
 {id:'larisi',label:'Larisi',owner_id:'p1',kind:'shuttle',q:12,r:11,facing:0,craftType:'centauri-larisi-assault-shuttle'}
];
// Keep the real Sentri (reduced-only) and add a fighter with a current GPU variant.
if(gpuMode)units.push({id:'gpu-fighter',label:'Sitara',owner_id:'p1',kind:'fighter-flight',q:13,r:11,facing:0,flightType:'centauri-sitara-v2-2e-sf',fighters:Array.from({length:6},(_,i)=>({slot:i+1}))});
function Fixture(){const [selected,setSelected]=useState('a'),[visible,setVisible]=useState(true),[live,setLive]=useState(units);return <><button id="toggle-octurion" onClick={()=>setLive(xs=>xs.some(x=>x.id==='octurion-b')?xs.filter(x=>x.id!=='octurion-b'):[...xs,{...units[0],id:'octurion-b',label:'Octurion B',owner_id:'p1',q:14,r:10,facing:5}])}>Toggle Second Octurion</button><button id="remove-amar" onClick={()=>setLive(xs=>xs.filter(x=>x.id!=='amar'))}>Remove Amar</button><button id="close-map" onClick={()=>setVisible(false)}>Close map</button>{visible&&<Map3D auditFighters useGpuCompression={new URLSearchParams(location.search).has('gpu')} ships={live} selected={selected} setSelected={setSelected} onRenderAudit={rows=>window.audit=rows} onPerformanceSample={sample=>window.sample=sample}/>}</>;}
createRoot(document.getElementById('root')).render(<Fixture/>);

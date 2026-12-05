import React,{useState,useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import Map3D from '../../src/Map3D.jsx';
import {BUILTIN_SHIP_CATALOG} from '../../shared/ship-catalog.mjs';
import {hullModel} from '../../shared/ship-assets.mjs';
import '../../src/style.css';
const requested=['centauri-amar-v2-2e-sf','centauri-decurion-v2-2e-sf','centauri-balvarin-v2-2e-sf','minbari-white-star-v3-2e-sf'];
const available=BUILTIN_SHIP_CATALOG.filter(h=>h.selectable&&h.automaticCombatReady);
if(!requested.every(id=>available.some(h=>h.id===id)&&hullModel(id)?.format==='glb-gzip'))throw Error('Benchmark hull unavailable');
const params=new URLSearchParams(location.search),n=Number(params.get('ships')||8),mode=params.get('mode')||'gpu';
if(!['original','reduced','gpu','mesh'].includes(mode))throw Error('Invalid benchmark mode');
if(![8,24,48].includes(n))throw Error('Invalid benchmark size');
const flightCount=n/4,podCount=n/4;
window.benchmarkConfig={mode,ships:n,flights:flightCount,pods:podCount,hulls:requested,expectedUnits:n+flightCount+podCount};
window.samples=[];
function Fleet(){
 const [tick,setTick]=useState(0),[selected,setSelected]=useState('h-0');
 useEffect(()=>{window.advanceFleet=()=>setTick(x=>x+1);return()=>{delete window.advanceFleet;};},[]);
 const units=Array.from({length:n},(_,i)=>({id:'h-'+i,label:'Hull '+i,owner_id:i%2?'p2':'p1',q:2+i%12,r:2+Math.floor(i/12)*3+tick%2,facing:(i+tick)%6,speed:1,public_state:{libraryId:requested[i%requested.length]}}));
 for(let i=0;i<flightCount;i++)units.push({id:'f-'+i,kind:'fighter-flight',label:'Flight '+i,owner_id:'p1',q:2+i%12,r:17+tick%2,facing:tick%6,flightType:'centauri-sentri-v3-2e-sf',fighters:Array.from({length:6},(_,j)=>({slot:j+1,destroyed:false}))});
 for(let i=0;i<podCount;i++)units.push({id:'p-'+i,kind:'shuttle',label:'Pod '+i,owner_id:'p2',q:2+i%12,r:21+tick%2,facing:tick%6,craftType:'centauri-breaching-pod'});
 return <Map3D useTacticalModels={mode!=='original'} useGpuCompression={mode==='gpu'||mode==='mesh'} preferGpuTextures={mode!=='mesh'} ships={units} selected={selected} setSelected={setSelected} preset="standard" onPerformanceSample={sample=>{window.latestSample=sample;if(window.recordSamples)window.samples.push(sample);}}/>;
}
createRoot(document.getElementById('root')).render(<Fleet/>);

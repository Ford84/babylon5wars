import React,{useState,useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import Map3D from '../../src/Map3D.jsx';
import {modelCacheStats} from '../../src/model-loaders.js';
import {MAP_PRESETS,boardHexAt} from '../../shared/battle-setup.mjs';
import {newTerrainZone} from '../../shared/terrain-editor.mjs';
import {planetaryEdgeHexes,placeIndividualAsteroid} from '../../shared/terrain-models.mjs';
import '../../src/style.css';
const params=new URLSearchParams(location.search),n=Number(params.get('ships')||24),variant=params.get('variant')||'combined',quality=params.get('quality')||'high',mixed=params.get('scene')==='mixed';
if(![24,48].includes(n)||!['baseline','instancing','combined'].includes(variant)||!['high','balanced','performance'].includes(quality))throw Error('Invalid benchmark configuration');
const map=MAP_PRESETS.standard,cell=(c,r)=>boardHexAt(map,c,r);
const hulls=['centauri-amar-v2-2e-sf','centauri-decurion-v2-2e-sf','centauri-balvarin-v2-2e-sf','minbari-white-star-v3-2e-sf'];
const hazards=mixed?[
 {id:'benchmark-field',type:'asteroid',hexes:Array.from({length:64},(_,i)=>cell(5+Math.floor(i/8),8+i%8))},
 ...Array.from({length:6},(_,i)=>placeIndividualAsteroid(map,{id:'rock-'+i,type:'asteroid',modelId:i%2?'asteroid-10':'asteroid-01',asteroidCentre:cell(3+i*2,15),asteroidRadius:0,asteroidRotation:i*60})),
 {id:'meteor-a',type:'meteor-swarm',hexes:Array.from({length:16},(_,i)=>cell(7+Math.floor(i/4),23+i%4))},
 {id:'meteor-b',type:'meteor-swarm',hexes:Array.from({length:4},(_,i)=>cell(14,25+i))},
 {...newTerrainZone('planet',[],map),id:'planet',modelId:'planet-barren',boardEdge:'left',hexes:planetaryEdgeHexes(map,'left',0)},
 {id:'moon',type:'moon',modelId:'planet-frozen',hexes:[cell(14,17)]},
 {...newTerrainZone('black-hole',[],map),id:'black-hole',boardEdge:'right',hexes:planetaryEdgeHexes(map,'right',0)}
]:[];
const flights=n/4,pods=n/4,satellites=3;
window.benchmarkConfig={ships:n,flights,pods,satellites,variant,quality,scene:mixed?'mixed':'fleet',hulls,expectedUnits:n+flights+pods+satellites,expectedSlots:flights*6};
window.modelCacheStats=modelCacheStats;window.samples=[];
function Fixture(){
 const [tick,setTick]=useState(0),[selected,setSelected]=useState('h-0'),[visible,setVisible]=useState(true);
 useEffect(()=>{window.advanceFleet=()=>setTick(x=>x+1);return()=>{delete window.advanceFleet;};},[]);
 useEffect(()=>{window.benchmarkTick=tick;},[tick]);
 const units=Array.from({length:n},(_,i)=>({id:'h-'+i,label:'Hull '+i,owner_id:i%2?'p2':'p1',q:2+i%12,r:2+Math.floor(i/12)*3+tick%2,facing:(i+tick)%6,speed:1,public_state:{libraryId:hulls[i%hulls.length]}}));
 for(let i=0;i<flights;i++)units.push({id:'f-'+i,kind:'fighter-flight',label:'Flight '+i,owner_id:'p1',q:2+i%12,r:17+tick%2,facing:tick%6,flightType:'centauri-sentri-v3-2e-sf',fighters:Array.from({length:6},(_,j)=>({slot:j+1,destroyed:false}))});
 for(let i=0;i<pods;i++)units.push({id:'p-'+i,kind:'shuttle',label:'Pod '+i,owner_id:'p2',q:2+i%12,r:21+tick%2,facing:tick%6,craftType:'centauri-breaching-pod'});
 for(let i=0;i<satellites;i++)units.push({id:'s-'+i,label:'Satellite '+i,owner_id:'p1',q:5+i*2,r:29,facing:(i+tick)%6,speed:0,public_state:{libraryId:'narn-tgan-v2-2e-sf'}});
 return <><button id="close-benchmark" onClick={()=>setVisible(false)}>Close benchmark map</button>{visible&&<Map3D ships={units} selected={selected} setSelected={setSelected} preset="standard" tacticalGraphics={quality} useGpuCompression={false} terrainHazards={hazards} benchmarkRenderer={variant} onPerformanceSample={sample=>{window.latestSample=sample;if(window.recordSamples)window.samples.push(sample);}}/>}</>;
}
createRoot(document.getElementById('root')).render(<Fixture/>);

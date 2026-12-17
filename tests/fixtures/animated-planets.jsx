import React,{useState} from 'react';
import * as THREE from 'three';
import {createTacticalSky} from '../../src/hyperspace-background.js';
// Actual pixel readback: the background is animated, opaque, and cannot tint foreground geometry.
import {defaultMapVisualSettings} from '../../shared/map-visual-settings.mjs';
window.checkHyperspaceBackground=(kind='hyperspace')=>{
 const renderer=new THREE.WebGLRenderer({alpha:true,antialias:false});
 const target=new THREE.WebGLRenderTarget(64,64),scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,20);
 camera.position.z=3;camera.updateMatrixWorld();
 const sky=createTacticalSky(THREE,{kind,resolution:256});
 const geometry=new THREE.PlaneGeometry(.6,.6),material=new THREE.MeshBasicMaterial({color:0x00ff00});
 const foreground=new THREE.Mesh(geometry,material);
 const read=()=>{const pixels=new Uint8Array(64*64*4);renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.readRenderTargetPixels(target,0,0,64,64,pixels);return pixels;};
 const centre=p=>Array.from(p.slice((32*64+32)*4,(32*64+32)*4+4));
 try{
  scene.add(foreground);const baseline=centre(read());scene.add(sky.mesh);
  sky.refresh(renderer,camera);const first=read();
  for(let i=0;i<16;i++)sky.advance(.25);
  sky.refresh(renderer,camera);const next=read();
  const corners=[0,63,63*64,64*64-1].map(i=>Array.from(first.slice(i*4,i*4+4)));
  let changed=0;for(let i=0;i<first.length;i+=4)if(first[i]!==next[i]||first[i+1]!==next[i+1]||first[i+2]!==next[i+2])changed++;
  let calibrationChanged=0,calibratedForeground=null,paused=false;
  {
   const defaults=defaultMapVisualSettings(kind);
   sky.setSettings({...defaults,intensity:.3,...(kind==='hyperspace'?{scale:9,speed:0}:sky.animated?{scale:2,speed:0}:{starDensity:0})});
   const beforeTime=sky.time;sky.advance(.25);paused=sky.time===beforeTime;
   sky.refresh(renderer,camera);const calibrated=read();calibratedForeground=centre(calibrated);
   for(let i=0;i<next.length;i+=4)if(next[i]!==calibrated[i]||next[i+1]!==calibrated[i+1]||next[i+2]!==calibrated[i+2])calibrationChanged++;
   sky.setSettings(defaults);
  }
  camera.position.set(3,0,0);camera.lookAt(0,0,0);camera.updateMatrixWorld();sky.refresh(renderer,camera);scene.remove(foreground);const rotated=read();
  let orbitChanged=0,brightPixels=0,bluePixels=0,opaquePixels=0,crimsonPixels=0,nearBlackPixels=0,minRed=255,maxRed=0;
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
   if(x>=20&&x<44&&y>=20&&y<44)continue;
   const i=(y*64+x)*4;
   if(first[i]!==rotated[i]||first[i+1]!==rotated[i+1]||first[i+2]!==rotated[i+2])orbitChanged++;
   if(Math.max(first[i],first[i+1],first[i+2])>50)brightPixels++;
   if(first[i+2]>first[i])bluePixels++;
   if(first[i]>first[i+1]&&first[i]>first[i+2])crimsonPixels++;
   if(Math.max(first[i],first[i+1],first[i+2])<16)nearBlackPixels++;
   minRed=Math.min(minRed,first[i]);maxRed=Math.max(maxRed,first[i]);
   if(first[i+3]===255)opaquePixels++;
  }
  return {calibrationChanged,calibratedForeground,paused,baseline,foreground:centre(first),corners,changed,orbitChanged,brightPixels,bluePixels,opaquePixels,crimsonPixels,nearBlackPixels,redSpan:maxRed-minRed,time:sky.time,animated:sky.animated,error:renderer.getContext().getError()};
 }finally{sky.dispose();geometry.dispose();material.dispose();target.dispose();renderer.dispose();}
};

import {checkEarthPass,checkTwoPlanetPass,compareEarthCalibration,compareEarthAtmosphere8k,checkBattlefieldEarthLight,checkBoardUnderlay} from './animated-planets-earth.js';
window.checkBoardUnderlay=checkBoardUnderlay;window.checkEarthPass=checkEarthPass;window.checkTwoPlanetPass=checkTwoPlanetPass;window.compareEarthCalibration=compareEarthCalibration;window.compareEarthAtmosphere8k=compareEarthAtmosphere8k;window.checkBattlefieldEarthLight=checkBattlefieldEarthLight;
import {createRoot} from 'react-dom/client';
import Map3D from '../../src/Map3D.jsx';
import TerrainHazardSetup from '../../src/TerrainHazardSetup.jsx';
import {modelCacheStats} from '../../src/model-loaders.js';
import {EDGE_BODY_MODELS,planetaryEdgeHexes,placeContinentalPlanet,withPlanetAtmospheres,CONTINENTAL_DISTANCES,placeIndividualAsteroid} from '../../shared/terrain-models.mjs';
import {MAP_PRESETS,boardHexes,boardHexAt} from '../../shared/battle-setup.mjs';
import {makeBlackHoleField} from '../../shared/black-hole-battlefield.mjs';
import {newTerrainZone} from '../../shared/terrain-editor.mjs';
import '../../src/style.css';
import {earthTextureCacheSize} from '../../src/earth-sketchfab-materials.js';
window.modelCacheStats=modelCacheStats;window.earthTextureCacheSize=earthTextureCacheSize;
const body=newTerrainZone('planet',[],MAP_PRESETS.standard);
function Fixture(){
 const [skyChoice,setSkyChoice]=useState('normal-space');
 const [id,setId]=useState('planet-continental'),[visible,setVisible]=useState(true),[present,setPresent]=useState(true),[selected,setSelected]=useState(''),[pair,setPair]=useState(false),[atmosphere,setAtmosphere]=useState(false),[dark,setDark]=useState(false),[energy,setEnergy]=useState(false),[turn,setTurn]=useState(2),[rapids,setRapids]=useState(false),[wave,setWave]=useState(0),[whirlpool,setWhirlpool]=useState(0),[blackHoleMap,setBlackHoleMap]=useState(false),[meteor,setMeteor]=useState(false),[nebula,setNebula]=useState(false),[distance,setDistance]=useState(''),[tier,setTier]=useState('high'),[fieldSize,setFieldSize]=useState(0),[graphics,setGraphics]=useState('legacy'),[individual,setIndividual]=useState(false),[edge,setEdge]=useState(body.boardEdge);
 const [luna,setLuna]=useState(false),[editingLuna,setEditingLuna]=useState(false),[editedMoons,setEditedMoons]=useState(null);
 const planets=present?(luna?(editedMoons??[{id:'fixture-luna',type:'moon',modelId:'planet-moon',hexes:[{q:8,r:8},{q:9,r:8},{q:9,r:7},{q:8,r:7},{q:7,r:8},{q:7,r:9},{q:8,r:9}]}]):pair?[{...body,modelId:'planet-continental',boardEdge:'left',hexes:planetaryEdgeHexes(MAP_PRESETS.standard,'left',body.curvature)},{...body,id:'opposite-ice',modelId:'planet-frozen',boardEdge:'right',hexes:planetaryEdgeHexes(MAP_PRESETS.standard,'right',body.curvature)}]:[{...body,modelId:id,boardEdge:edge,hexes:planetaryEdgeHexes(MAP_PRESETS.standard,edge,body.curvature)}]):[];
 const legacyHazards=blackHoleMap?[makeBlackHoleField(MAP_PRESETS.standard,4)]:[...planets,...(atmosphere&&present&&!pair?[{id:'linked-atmosphere',type:'atmosphere',bodyId:body.id,thickness:1,hexes:[...boardHexes(MAP_PRESETS.standard)]}]:[]),...(present&&id==='stellar-black-hole'&&!pair?[{id:'black-hole-gravity',type:'gravity',bodyId:body.id,strength:4,hexes:[{q:8,r:12},{q:9,r:12},{q:10,r:12}]}]:[]),...(energy?[{id:'local-nebula',type:'nebula',hexes:[{q:6,r:8},{q:7,r:8},{q:7,r:9}]},{id:'local-storm',type:'electromagnetic-storm',turns:[2],hexes:[{q:10,r:12},{q:11,r:12},{q:11,r:13}]}]:[]),...(meteor?[{id:'meteor',type:'meteor-swarm',hexes:[{q:9,r:15},{q:10,r:15},{q:11,r:15},{q:11,r:16},{q:15,r:18}]}]:[]),...(nebula?[{id:'independent-nebula',type:'nebula',hexes:[{q:5,r:7},{q:6,r:7},{q:6,r:8}]}]:[]),...(dark?[{id:'dark',type:'dark-matter-cloud',hexes:[{q:8,r:12},{q:9,r:12},{q:10,r:12},{q:10,r:13}]}]:[])];
 const hazards=distance?withPlanetAtmospheres(MAP_PRESETS.standard,[placeContinentalPlanet(MAP_PRESETS.standard,body,{planetDistance:distance})]):legacyHazards;
 if(fieldSize)hazards.push({id:'fixture-field',type:'asteroid',hexes:Array.from({length:fieldSize},(_,i)=>boardHexAt(MAP_PRESETS.standard,5+Math.floor(i/8),8+i%8))});
 if(individual)for(const [i,scene] of [1,1,10].entries())hazards.push(placeIndividualAsteroid(MAP_PRESETS.standard,{id:'fixture-rock-'+i,type:'asteroid',modelId:'asteroid-'+String(scene).padStart(2,'0'),asteroidCentre:boardHexAt(MAP_PRESETS.standard,6+i*2,13),asteroidRadius:0,asteroidRotation:i*90}));
 const scenarioObjects=[...(rapids?[{id:'hyperspace:rapids:preview',kind:'zone',hyperspaceKind:'rapids',label:'Rapids · Strength 7 · Direction 2',severity:7,flowDirection:1,hexes:[{q:8,r:12},{q:9,r:12},{q:10,r:12},{q:11,r:12},{q:8,r:13},{q:9,r:13},{q:10,r:13},{q:11,r:13}]}]:[]),...(wave?[{id:'hyperspace:wave:preview',kind:'zone',hyperspaceKind:'waveform',label:'Waveform · 2 Hexes/Turn',speed:2,direction:1,hexes:Array.from({length:12},(_,i)=>({q:7+2*(wave-1),r:7+i}))}]:[]),...(whirlpool?[{id:'hyperspace:preview-vortex',kind:'zone',hyperspaceKind:'whirlpool',label:'Whirlpool · '+(whirlpool===1?'Clockwise':'Anticlockwise'),centre:{q:9,r:15},clockwise:whirlpool===1,hexes:[{q:9,r:15}]}]:[])];
 return <><label>Background Sky<select aria-label="Background Sky" value={skyChoice} onChange={e=>setSkyChoice(e.target.value)}>{['normal-space','hyperspace','nebula','electromagnetic-storm','black-hole-close'].map(k=><option key={k} value={k}>{k}</option>)}</select></label><label>Celestial Graphics<select aria-label="Celestial Graphics" value={graphics} onChange={e=>setGraphics(e.target.value)}>{['legacy','performance','balanced','high'].map(g=><option key={g} value={g}>{g}</option>)}</select></label><label>Asset Verification Tier<select aria-label="Asset Verification Tier" value={tier} onChange={e=>setTier(e.target.value)}>{['standard','high','4k','ultra'].map(t=><option key={t} value={t}>{t}</option>)}</select></label><label>Planet <select aria-label="Planet" value={id} onChange={e=>setId(e.target.value)}>{Object.values(EDGE_BODY_MODELS).map(m=><option key={m.id} value={m.id}>{m.label}</option>)}</select></label><label>Planet Edge<select aria-label="Planet Edge" value={edge} onChange={e=>setEdge(e.target.value)}>{['top','bottom','left','right'].map(e=><option key={e} value={e}>{e}</option>)}</select></label><button onClick={()=>setLuna(true)}>Show Luna</button><button onClick={()=>{setLuna(false);setEditingLuna(false);setEditedMoons(null);}}>Hide Luna</button><button onClick={()=>setEditingLuna(true)}>Edit Luna Placements</button>{editingLuna&&<TerrainHazardSetup game={{map_preset:'standard',terrain_hazards:editedMoons??[]}} onSave={value=>{setEditedMoons(value.terrainHazards);setLuna(true);setEditingLuna(false);}}/>}<button onClick={()=>setPair(true)}>Both Planets</button><button onClick={()=>setPair(false)}>Single Planet</button><button onClick={()=>setAtmosphere(true)}>Full Atmosphere</button><button onClick={()=>setAtmosphere(false)}>Clear Atmosphere</button><button onClick={()=>setDark(true)}>Show Dark Matter</button><button onClick={()=>setDark(false)}>Hide Dark Matter</button><button onClick={()=>{setEnergy(true);setTurn(2);}}>Show Energy Clouds</button><button onClick={()=>setTurn(3)}>Inactive Storm Turn</button><button onClick={()=>setEnergy(false)}>Hide Energy Clouds</button><button onClick={()=>setPresent(false)}>Remove Planet</button><button onClick={()=>setRapids(true)}>Show Hyperspace Rapids</button><button onClick={()=>setRapids(false)}>Hide Hyperspace Rapids</button><button onClick={()=>setWave(1)}>Show Hyperspace Waveform</button><button onClick={()=>setWave(2)}>Advance Waveform</button><button onClick={()=>setWave(0)}>Hide Hyperspace Waveform</button><button onClick={()=>setWhirlpool(1)}>Show Hyperspace Whirlpool</button><button onClick={()=>setWhirlpool(2)}>Reverse Whirlpool</button><button onClick={()=>setWhirlpool(0)}>Hide Hyperspace Whirlpool</button><button onClick={()=>setBlackHoleMap(true)}>Show Black Hole Map</button><button onClick={()=>setBlackHoleMap(false)}>Hide Black Hole Map</button><button onClick={()=>setMeteor(true)}>Show Meteor Swarm</button><button onClick={()=>setMeteor(false)}>Remove Meteor Swarm</button><button onClick={()=>setNebula(true)}>Show Independent Nebula</button><button onClick={()=>setNebula(false)}>Remove Independent Nebula</button><label>Continental Distance Test<select aria-label="Continental Distance Test" value={distance} onChange={e=>setDistance(e.target.value)}><option value="">Legacy Fixture</option>{Object.keys(CONTINENTAL_DISTANCES).map(d=><option key={d} value={d}>{d}</option>)}</select></label><button onClick={()=>setIndividual(true)}>Add Individual Asteroids</button><button onClick={()=>setIndividual(false)}>Remove Individual Asteroids</button><button onClick={()=>setFieldSize(12)}>Add Asteroid Field</button><button onClick={()=>setFieldSize(64)}>Expand Asteroid Field</button><button onClick={()=>setFieldSize(0)}>Remove Asteroid Field</button><button onClick={()=>setVisible(false)}>Close Map</button>{visible&&<Map3D ships={[]} selected={selected} setSelected={setSelected} terrainHazards={hazards} scenarioObjects={scenarioObjects} environment={blackHoleMap?'black-hole':rapids||wave||whirlpool?'hyperspace':skyChoice} turn={turn} useGpuCompression={false} assetVerificationTier={tier} tacticalGraphics={graphics==='legacy'?undefined:graphics}/>}</>;
}
createRoot(document.getElementById('root')).render(<Fixture/>);

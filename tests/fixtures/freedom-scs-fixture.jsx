import Map3D from '../../src/Map3D.jsx';
import VorchanShowcase from '../../src/VorchanShowcase.jsx';
import {loadModelAsset} from '../../src/model-loaders.js';
import {hullModel} from '../../shared/ship-assets.mjs';
import * as THREE from 'three';
import {configureCarrierHangar} from '../../shared/hangar-bays.mjs';
import {CENTAURI_BREACHING_POD} from '../../shared/breaching-pod-catalog.mjs';
import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import ShipSystems from '../../src/ShipSystems.jsx';
import ScsArtwork from '../../src/ScsArtwork.jsx';
import '../../src/style.css';
import {hullProfile} from '../../shared/hull-registry.mjs';
import {initialVorchanDamage,applyVorchanStandardVolley,vorchanHitToken} from '../../shared/vorchan-damage.mjs';
import {SITARA_FLIGHT_DATA as SITARA} from '../../shared/fighter-catalog.mjs';
import {newFighterFlight} from '../../shared/centauri-combat-data.mjs';
import {reconcileBaseReactorDestruction} from '../../shared/starbase-rules.mjs';
import {scsDamageMarkers} from '../../shared/scs-markers.mjs';
const slug=new URLSearchParams(location.search).get('ship')||'haven';
const sitara=slug==='sitara';
const carrier=['amar','balvarin','balvarix','decurion'].includes(slug);
const h=hullProfile('civilian-freedom-station-2258');
const initial=initialVorchanDamage(h.id);
const system=h.scs.systems.find(s=>s.id==='forward_structure');
const damage=structuredClone(initial);damage.tracks[system.id].marked=79;
window.expectedDamageRect=system.damageBoxes[0].rect;
function App(){
 const [marked,setMarked]=useState(false),[open,setOpen]=useState(true),[stage,setStage]=useState(0);
 const conversions=slug==='amar'?{[h.hangar.bays.find(b=>b.fighters).systemId]:6}:{};
 const ship={id:'acceptance',label:h.name,owner_id:'p1',public_state:{libraryId:h.id,damage:marked?damage:initial,hangarConversions:conversions}};
 const current=structuredClone(marked?damage:initial);
 if(stage>=1){current.tracks.w_29.marked=2;current.tracks.hangar_forward_2.marked=2;}
 if(stage>=2){current.tracks.reactor_forward.marked=h.scs.systems.find(s=>s.id==='reactor_forward').boxes;}
 const liveDamage=stage>=2?reconcileBaseReactorDestruction(h,current):current;
 ship.public_state.damage=liveDamage;
 ship.private_state={trial:{condition:{damage:liveDamage,effects:{}},weaponReadiness:{w_33:{1:{ammo:{basic:stage?18:20,penetrating:0,cluster:0}}},w_34:{1:{ammo:{basic:20,penetrating:0,cluster:0}}}}}};
 const stationFlights=h.hangar.bays.map((b,i)=>({...newFighterFlight('centauri-sentri-v3-2e-sf'),id:'station-flight-'+i,carrierId:ship.id,hangarBayId:b.systemId,status:stage>=3&&b.section==='forward'?'destroyed':'aboard'}));
 const stationShuttles=h.hangar.bays.map((b,i)=>({id:'station-shuttle-'+i,label:'Shuttle '+(i+1),carrierId:ship.id,hangarBayId:b.systemId,status:stage>=3&&b.section==='forward'?'destroyed':'aboard',damage:stage&&i===0?3:0}));
 window.expectedLiveMarkers=scsDamageMarkers(liveDamage,h.id);
 const pods=slug==='decurion'?[1,2].map(n=>({id:'acceptance-pod-'+n,label:'Dedicated Pod '+n,carrierId:'acceptance',owner_id:'p1',kind:'shuttle',craftType:CENTAURI_BREACHING_POD.id,podSlot:'dedicated',podSlotNumber:n,status:'aboard',damage:0,stats:CENTAURI_BREACHING_POD})):[];
 if(marked&&pods.length)pods[0].damage=3;
 const flight={...newFighterFlight(SITARA.id),id:'sitara-flight',label:SITARA.name,status:'aboard'};
 if(marked)flight.fighters[0].damage=3;
 return <><button id="damage-toggle" onClick={()=>setMarked(v=>!v)} style={{position:'fixed',zIndex:100000,top:2,right:2}}>Toggle damage</button>
 <button id="stage-next" onClick={()=>setStage(v=>Math.min(3,v+1))} style={{position:'fixed',zIndex:100000,top:32,right:2}}>Next damage stage</button>
 {sitara&&<svg id="sitara-original" viewBox="0 0 612 792" width="612"><ScsArtwork source={SITARA.scsImage}/></svg>}
 {open&&<ShipSystems ship={ship} onClose={()=>setOpen(false)} turn={1} shuttles={stationShuttles} fighterFlights={stationFlights}/>}</>;
}
function TacticalFixture(){
 const [facing,setFacing]=useState(0),[selected,setSelected]=useState('station');
 const unit={id:'station',label:h.name,owner_id:'p1',q:10,r:10,facing,speed:0,public_state:{libraryId:h.id}};
 return <><div style={{position:'fixed',top:0,left:0,zIndex:10000,background:'white',color:'black'}}>{Array.from({length:6},(_,i)=><button key={i} id={'face-'+i} onClick={()=>setFacing(i)}>{i}</button>)}</div><Map3D ships={[unit]} selected={selected} setSelected={setSelected} useTacticalModels={false} useGpuCompression={false} onRenderAudit={rows=>window.stationMapAudit=rows}/></>;
}
const modelTest=new URLSearchParams(location.search).get('models')==='1';
if(modelTest){const id=h.id;window.carrierAssetAudit=async()=>{const asset=hullModel(id);let scene;try{scene=await loadModelAsset(asset);}catch(error){throw new Error('GLB load failed for '+asset.url+': '+error.message,{cause:error});}scene.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(scene),size=bounds.getSize(new THREE.Vector3());let triangles=0,painted=0;scene.traverse(x=>{if(x.isMesh){triangles+=(x.geometry.index?.count??x.geometry.attributes.position.count)/3;if(x.geometry.attributes.color)painted++;}});const centre=bounds.getCenter(new THREE.Vector3());const pivot=new THREE.Group(),copy=scene.clone(true);copy.rotation.set(...asset.mapRotation);pivot.add(copy);pivot.updateMatrixWorld(true);const rotated=new THREE.Box3().setFromObject(pivot),extent=rotated.getSize(new THREE.Vector3()),mid=rotated.getCenter(new THREE.Vector3());pivot.position.set(-mid.x,-rotated.min.y,-mid.z);const group=new THREE.Group();group.add(pivot);group.scale.setScalar(asset.mapSize/Math.max(...extent.toArray()));group.updateMatrixWorld(true);const tactical=new THREE.Box3().setFromObject(group);return {url:asset.url,triangles,painted,size:size.toArray(),centre:centre.toArray(),min:bounds.min.toArray(),max:bounds.max.toArray(),mapSize:asset.mapSize,mapExtent:tactical.getSize(new THREE.Vector3()).toArray(),mapCentre:tactical.getCenter(new THREE.Vector3()).toArray(),mapMin:tactical.min.toArray(),mapRotation:asset.mapRotation};};createRoot(document.getElementById('root')).render(<VorchanShowcase selectedModelId={id}/>);}else createRoot(document.getElementById('root')).render(new URLSearchParams(location.search).get('tactical')==='1'?<TacticalFixture/>:<App/>);

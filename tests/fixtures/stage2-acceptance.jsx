import {carrierFlyers,combatFlyerCapacity} from '../../shared/flyer-shuttle.mjs';
import {carrierCargoFlyers} from '../../shared/cargo-rules.mjs';
import {EWActions} from '../../src/ElintActions.jsx';
import {commandSystems,applyCommandCritical} from '../../shared/command-systems.mjs';
import {carrierYachts} from '../../shared/armed-yacht.mjs';
import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import ShipSystems from '../../src/ShipSystems.jsx';
import Map3D from '../../src/Map3D.jsx';
import VorchanShowcase from '../../src/VorchanShowcase.jsx';
import {loadModelAsset} from '../../src/model-loaders.js';
import {BUILTIN_SHIP_CATALOG} from '../../shared/ship-catalog.mjs';
import {scsSystems} from '../../shared/scs-markers.mjs';
import {hullProfile} from '../../shared/hull-registry.mjs';
import historicalSCSManifest from '../../docs/historical-scs/stage5-verification-manifest.json';
import {isStarbase,systemDamageCapacity} from '../../shared/starbase-rules.mjs';
import {hullModel} from '../../shared/ship-assets.mjs';
import {newCondition} from '../../shared/ship-condition.mjs';
import {hexWorld} from '../../shared/map-camera.mjs';
import '../../src/style.css';

const playable=BUILTIN_SHIP_CATALOG.filter(h=>h.selectable&&h.automaticCombatReady);
window.playableHullIds=playable.map(h=>h.id);
const params=new URLSearchParams(location.search);
const whiteStar='minbari-white-star-v3-2e-sf';
const id=params.get('ship')??playable[0].id;
const mode=params.get('mode')??'scs';

function Sheet(){
 const h=hullProfile(id),[marked,setMarked]=useState(false);
 const [partial,setPartial]=useState(false);
 const damage=newCondition(h.id).damage;
 if(partial)Object.assign(damage.regenerativeShields.strength,{forward:26,port:0});
 const rects=[];
 for(const system of scsSystems(h.id)){
  const track=damage.tracks[system.id];
  if(!track)continue;
  if(partial)track.marked=Math.ceil(system.boxes/2);
  else if(marked)track.marked=systemDamageCapacity(h,system);
  // A fully damaged base marks all ten-point cells before ordinary cells.
  const megas=new Set(isStarbase(h)?h.sourceMechanics.find(m=>m.id==='base-megabox-damage')?.printedData?.megaboxIdsBySystem?.[system.id]??[]:[]);
  const cells=system.damageBoxes.slice(0,system.boxes);
  rects.push(...[...cells.filter(b=>megas.has(b.id)),...cells.filter(b=>!megas.has(b.id))].map(b=>b.rect));
 }
 const yachts=carrierYachts({id:'acceptance',label:h.name,owner_id:'p1',q:5,r:10,facing:0},h);
 if(marked)for(const y of yachts)y.damage=y.stats.boxes;
 if(yachts.length)rects.push(...h.smallCraftDamageTracks.yachts.flat().map(b=>b.rect));
 const mobile=["minbari-esharan-v2-2e-sf","minbari-retlata-v2-2e-sf2","minbari-rogata-v2-2e-sf","minbari-shargoti-v2-2e-sf","minbari-torotha-v2-2e-sf","minbari-troligan-v2-2e-sf"].includes(h.id),carrier={id:'acceptance',label:h.name,owner_id:'p1',q:5,r:10,facing:0};
 const armed=mobile?carrierFlyers(carrier,h,combatFlyerCapacity(h)):[],cargo=mobile?carrierCargoFlyers(carrier,h):[];
 if(marked)for(const c of [...armed,...cargo])c.damage=c.stats.boxes;
 if(mobile){
  for(const t of h.scs.combatFlyerTracks??[])rects.push(...t.damageBoxes.map(b=>b.rect));
  for(const t of h.smallCraftDamageTracks?.assaultShuttles??[])rects.push(...t.map(b=>b.rect));
  for(const t of h.scs.cargoFlyerTracks??[])rects.push(...t.damageBoxes.map(b=>b.rect));
 }
 // The Kutai prints one real shuttle track and a second source-only surplus track.
 // Exercise the real shuttle overlay without purchasing the surplus craft.
 const kutai=id==='centauri-plasma-kutai-v1-2e-s5'||id==='centauri-plasma-kutai-v1-2e-s5-2206';
 const reviewedBase=['centauri-kraken-v2-2e-sf','centauri-marcanos-v2-2e-sf'].includes(id);
 const historicalBatch3=['centauri-accelerator-primus-v1-2e-s5','centauri-accelerator-primus-v1-2e-s5-2206','centauri-kendari-upgraded-v2-2e-sf2','centauri-kendari-upgraded-v2-2e-sf2-2196'].includes(id);
 const historicalStage5=historicalSCSManifest.configurations.some(c=>c.id===id);
 const ordinary=(kutai||reviewedBase||historicalBatch3||historicalStage5)?Array.from({length:kutai?1:h.hangar.shuttles},(_,i)=>({id:'acceptance-shuttle-'+(i+1),carrierId:'acceptance',slot:i+1,label:'Shuttle '+(i+1),owner_id:'p1',status:'aboard',damage:marked?h.hangar.shuttleDamageBoxes:0})):[];
 if(kutai||reviewedBase||historicalBatch3||historicalStage5)rects.push(...h.smallCraftDamageTracks.ordinaryShuttles.flat().map(b=>b.rect));
 window.expectedRects=rects;
 return <><button id="damage-all" onClick={()=>setMarked(v=>!v)} style={{position:'fixed',zIndex:100000,top:2,right:2}}>Toggle all damage</button>
 {id==='confederation-constellation-v1-2e-st'&&<button id="damage-partial" onClick={()=>setPartial(v=>!v)} style={{position:'fixed',zIndex:100000,top:2,left:2}}>Toggle partial damage</button>}
 <ShipSystems ship={{id:'acceptance',label:h.name,owner_id:'p1',public_state:{libraryId:h.id,damage}}} shuttles={[...yachts,...armed,...cargo,...ordinary]} turn={1} onClose={()=>{}}/></>;
}
function CommandSelection(){
 const h=hullProfile(id),[first,backup]=commandSystems(h),[destroyed,setDestroyed]=useState(false),[sent,setSent]=useState(null);
 const t={libraryId:h.id,condition:newCondition(h.id),powerAllocation:{turn:1,extraEW:0}};
 applyCommandCritical(t.condition.effects,first.id,15,0,{});
 if(destroyed)t.condition.damage.tracks[first.id].marked=first.boxes;
 const ship={id:'acceptance',label:h.name,owner_id:'p1',q:5,r:10,public_state:{libraryId:h.id,condition:{shipDestroyed:false}}};
 const enemy={id:'enemy',label:'Opponent',owner_id:'p2',q:8,r:10,public_state:{libraryId:'centauri-vorchan-v3-2e-sf',condition:{shipDestroyed:false}}};
 return <main><button id="destroy-primary" onClick={()=>setDestroyed(true)}>Destroy Primary C&amp;C</button><EWActions ship={ship} t={t} turn={1} detail={{ships:[ship,enemy],shuttles:[]}} busy={false} send={setSent}/><pre id="sent-ew">{JSON.stringify(sent)}</pre></main>;
}
function Tactical(){
 const [moved,setMoved]=useState(false),[selected,setSelected]=useState('pod-a');
 const anchor={q:10,r:10};
 const units=[
  {id:'carrier',label:'Carrier',owner_id:'p1',...anchor,facing:0,speed:0,public_state:{libraryId:'centauri-decurion-v2-2e-sf'}},
  {id:'pod-a',label:'Pod A',owner_id:'p1',kind:'shuttle',craftType:'centauri-breaching-pod',...anchor,facing:0,speed:0},
  {id:'pod-b',label:'Pod B',owner_id:'p1',kind:'shuttle',craftType:'centauri-breaching-pod',...anchor,q:moved?11:10,facing:3,speed:0},
  {id:'white-star',label:'White Star',owner_id:'p2',q:13,r:8,facing:3,speed:0,public_state:{libraryId:whiteStar}}
 ];
 window.expectedAnchors=Object.fromEntries(units.map(s=>[s.id,hexWorld(s.q,s.r)]));
 return <><button id="move-pod" onClick={()=>setMoved(true)}>Move pod</button><output id="selected-unit">{selected}</output>
 <Map3D ships={units} selected={selected} setSelected={setSelected} preset="standard" onRenderAudit={data=>window.renderAudit=data}/></>;
}
function CandidateTactical(){
 const h=hullProfile(id),[facing,setFacing]=useState(0),[selected,setSelected]=useState(id);
 const unit={id,label:h.name,owner_id:'p1',q:10,r:10,facing,speed:0,public_state:{libraryId:id}};
 window.candidateModel=hullModel(id);
 return <><div style={{position:'fixed',top:0,left:0,zIndex:10000}}>{Array.from({length:6},(_,i)=><button key={i} id={'candidate-face-'+i} onClick={()=>setFacing(i)}>{i}</button>)}</div><Map3D ships={[unit]} selected={selected} setSelected={setSelected} useTacticalModels={false} useGpuCompression={false} onRenderAudit={rows=>window.renderAudit=rows}/></>;
}
window.whiteStarTextureAudit=async()=>{
 const asset=hullModel(whiteStar),scene=await loadModelAsset(asset),textures=[],seen=new Set();
 scene.traverse(o=>{if(!o.isMesh)return;for(const m of Array.isArray(o.material)?o.material:[o.material])for(const role of ['map','normalMap','metalnessMap','roughnessMap']){
  const t=m?.[role];if(!t||seen.has(role+':'+t.uuid))continue;seen.add(role+':'+t.uuid);textures.push({role,width:t.image?.width??t.source?.data?.width,height:t.image?.height??t.source?.data?.height});
 }});
 return {url:asset.url,textures};
};
createRoot(document.getElementById('root')).render(mode==='candidate-tactical'?<CandidateTactical/>:mode==='map'?<Tactical/>:mode==='white-star'?<VorchanShowcase selectedModelId={whiteStar}/>:mode==='command'?<CommandSelection/>:<Sheet/>);

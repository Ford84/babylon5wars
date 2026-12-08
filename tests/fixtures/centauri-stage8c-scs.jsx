// Lias uses the real registered catalogue; Dargan remains a local SCS-only fixture.
import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import * as THREE from 'three';
import ShipSystems from '../../src/ShipSystems.jsx';
import {loadModelAsset} from '../../src/model-loaders.js';
import {hullModel} from '../../shared/ship-assets.mjs';
import {shipWeapon} from '../../shared/weapon-catalog.mjs';
import {hullProfile,setClientBattleHulls} from '../../shared/hull-registry.mjs';
import {initialVorchanDamage} from '../../shared/vorchan-damage.mjs';
import {carrierCargoFlyers} from '../../shared/cargo-rules.mjs';
import lias from '../../ship-imports-prepared/centauri-lias-v2-2e-sf/ship.json';
import dargan from '../../ship-imports-prepared/centauri-dargan-v2-2e-sf/ship.json';
import '../../src/style.css';
const raw=new URLSearchParams(location.search).get('ship')==='dargan'?dargan:lias;
const h=raw===lias?hullProfile(raw.id):{...raw,id:'custom-test:stage8c-'+raw.id,weapons:raw.weapons.map(w=>shipWeapon(w.id,w.mounts))};
if(raw===lias&&!h?.selectable)throw Error('Registered Lias not selectable');
setClientBattleHulls(raw===lias?[]:[h]);
const sourceDamage=initialVorchanDamage(h.id),markedDamage=structuredClone(sourceDamage);
const system=h.scs.systems.find(s=>s.kind==='structure');markedDamage.tracks[system.id].marked=1;
window.expectedDamageRect=system.damageBoxes[0].rect;
window.expectedCargoRects=h.scs.cargoFlyerTracks?.[0]?.damageBoxes.slice(0,3).map(b=>b.rect)??[];
window.modelAudit=async()=>{
 const asset=hullModel(h.id),scene=await loadModelAsset(asset);scene.updateMatrixWorld(true);
 const size=new THREE.Box3().setFromObject(scene).getSize(new THREE.Vector3()).toArray();
 let triangles=0;scene.traverse(x=>{if(x.isMesh)triangles+=(x.geometry.index?.count??x.geometry.attributes.position.count)/3;});
 return {url:asset.url,size,triangles,mapSize:asset.mapSize};
};
function App(){
 const [marked,setMarked]=useState(false);
 const ship={id:'candidate',label:h.name,owner_id:'p1',q:3,r:4,facing:0,speed:0,public_state:{libraryId:h.id,damage:marked?markedDamage:sourceDamage}};
 const craft=raw===lias?carrierCargoFlyers(ship,h):Array.from({length:2},(_,i)=>({id:ship.id+'-shuttle-'+(i+1),carrierId:ship.id,slot:i+1,label:'Shuttle '+(i+1),kind:'shuttle',status:'aboard',damage:0}));
 if(marked)craft[0].damage=3;
 return <><button id="damage-toggle" onClick={()=>setMarked(v=>!v)} style={{position:'fixed',zIndex:100000,top:2,right:2}}>Toggle damage</button><ShipSystems ship={ship} onClose={()=>{}} turn={1} shuttles={craft}/></>;
}
createRoot(document.getElementById('root')).render(<App/>);

import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import candidate from '../../docs/reviews/heavy-gunboat/stage-5-candidate.json';
import {setClientBattleHulls} from '../../shared/hull-registry.mjs';
import {shipWeapon} from '../../shared/weapon-catalog.mjs';
import {newCondition} from '../../shared/ship-condition.mjs';
import {initialWeaponHistory} from '../../shared/weapon-resolution.mjs';
import ShipSystems from '../../src/ShipSystems.jsx';
import '../../src/style.css';
const id='custom-test:heavy-gunboat-artwork';
const hull={...candidate,id,weapons:candidate.weapons.map(w=>shipWeapon(w.id,w.mounts))};
setClientBattleHulls([hull]);
function Review(){
 const [marked,setMarked]=useState(false);
 const damage=newCondition(id).damage,weaponReadiness=initialWeaponHistory(1,id);
 if(marked){
  for(const s of hull.scs.systems)damage.tracks[s.id].marked=s.boxes;
  for(const id of Object.keys(hull.scs.ammunitionTracks))weaponReadiness[id][1].ammo.basic--;
 }
 const shuttles=[1,2].map(slot=>({id:'review-shuttle-'+slot,carrierId:'review',slot,damage:marked?10:0,status:'landed'}));
 window.expectedReview={systems:hull.scs.systems.flatMap(s=>s.damageBoxes).map(b=>b.rect),shuttles:hull.smallCraftDamageTracks.ordinaryShuttles.flat().map(b=>b.rect),ammo:Object.values(hull.scs.ammunitionTracks).map(t=>({id:t.mountId,rect:t.cells[0].rect}))};
 return <><button id="mark-all" style={{position:'fixed',zIndex:100000,top:0,right:0}} onClick={()=>setMarked(x=>!x)}>Toggle review damage</button>
 <ShipSystems ship={{id:'review',label:hull.name,owner_id:'p1',public_state:{libraryId:id,damage},private_state:{trial:{libraryId:id,condition:{damage},weaponReadiness}}}} shuttles={shuttles} turn={1} onClose={()=>{}}/></>;
}
createRoot(document.getElementById('root')).render(<Review/>);

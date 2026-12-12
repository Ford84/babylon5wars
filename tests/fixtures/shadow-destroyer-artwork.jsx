import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import ShipSystems from '../../src/ShipSystems.jsx';
import {hullProfile} from '../../shared/hull-registry.mjs';
import {newCondition} from '../../shared/ship-condition.mjs';
import '../../src/style.css';
const id=new URLSearchParams(location.search).get('id');
if(!['shadow-destroyer-v2-2e-sf','shadow-scout-v2-2e-sf','shadow-strike-destroyer-v4-2e-v4'].includes(id))throw Error('Unknown source fixture');
const h=hullProfile(id);
if(!h?.selectable||!h.automaticCombatReady)throw Error('Registered Destroyer family hull unavailable');
window.expectedRects=h.scs.systems.flatMap(s=>s.damageBoxes.map(b=>b.rect));
function App(){
 const [marked,setMarked]=useState(false),condition=newCondition(h.id),damage=condition.damage;
 if(marked){for(const s of h.scs.systems)damage.tracks[s.id].marked=s.boxes;damage.specialist.diffusers.segments[0].stored=8;damage.specialist.diffusers.segments[1].capacity=18;damage.specialist.diffusers.segments[2].destroyed=true;}
 const ship={id:'shadow-destroyer-test',owner_id:'p1',label:h.name,public_state:{libraryId:h.id,damage}};
 return <><button id="damage-all" onClick={()=>setMarked(v=>!v)} style={{position:'fixed',zIndex:100000,top:2,right:2}}>Toggle damage</button><ShipSystems ship={ship} turn={1} onClose={()=>{}}/></>;
}
createRoot(document.getElementById('root')).render(<App/>);

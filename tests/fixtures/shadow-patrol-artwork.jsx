import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import ShipSystems from '../../src/ShipSystems.jsx';
import {setClientBattleHulls} from '../../shared/hull-registry.mjs';
import {shipWeapon} from '../../shared/weapon-catalog.mjs';
import {newCondition} from '../../shared/ship-condition.mjs';
import raw from '../../ship-imports-pending/shadow-patrol-cruiser-v1-2e-wa/source-import-draft.json';
import '../../src/style.css';
const h={...raw,id:'custom-test:'+raw.id,weapons:[shipWeapon('light-molecular-slicer-beam',1,{technologyOrigin:'first-one'})]};
setClientBattleHulls([h]);
window.expectedRects=h.scs.systems.flatMap(s=>s.damageBoxes.map(b=>b.rect));
window.expectedTendrils=h.shadowEquipment.segments;
function App(){
 const [marked,setMarked]=useState(false),condition=newCondition(h.id),damage=condition.damage;
 if(marked){for(const s of h.scs.systems)damage.tracks[s.id].marked=s.boxes;damage.specialist.diffusers.segments[0].stored=8;damage.specialist.diffusers.segments[1].capacity=18;damage.specialist.diffusers.segments[2].destroyed=true;}
 const ship={id:'patrol',owner_id:'p1',label:h.name,public_state:{libraryId:h.id,damage}};
 return <><button id="damage-all" onClick={()=>setMarked(v=>!v)} style={{position:'fixed',zIndex:100000,top:2,right:2}}>Toggle damage</button><ShipSystems ship={ship} turn={1} onClose={()=>{}}/></>;
}
createRoot(document.getElementById('root')).render(<App/>);

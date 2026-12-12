import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import ShipSystems from '../../src/ShipSystems.jsx';
import {setClientBattleHulls,hullProfile} from '../../shared/hull-registry.mjs';
import {newCondition} from '../../shared/ship-condition.mjs';
import {capitalCandidateFromLayout} from '../../shared/shadow-capital-family-source.mjs';
import {STAGED_WEAPON_CATALOG} from '../../shared/weapon-catalog.mjs';
import cruiser from '../../ship-imports-pending/shadow-cruiser-v2-2e-sf/stage3-layout.json';
import carrier from '../../ship-imports-pending/shadow-carrier-v2-2e-sf/stage3-layout.json';
import dreadnought from '../../ship-imports-pending/shadow-dreadnought-v2-2e-sf/stage3-layout.json';
import '../../src/style.css';
const id=new URLSearchParams(location.search).get('id');
const layout=[cruiser,carrier,dreadnought].find(l=>l.id===id);
if(!layout)throw Error('Unknown source fixture');
let h=hullProfile(id);
if(!h){h=capitalCandidateFromLayout(layout);h.id='custom-test:'+id;h.scsImage='/images/'+id+'-v1-schematic.svg';h.weapons=h.weapons.map(w=>({...STAGED_WEAPON_CATALOG[w.id],...w}));setClientBattleHulls([h]);}
window.expectedRects=h.scs.systems.flatMap(s=>s.damageBoxes.map(b=>b.rect));
function App(){
 const [marked,setMarked]=useState(false),condition=newCondition(h.id),damage=condition.damage;
 if(marked){for(const s of h.scs.systems)damage.tracks[s.id].marked=s.boxes;damage.specialist.diffusers.segments[0].stored=8;damage.specialist.diffusers.segments[1].capacity=18;damage.specialist.diffusers.segments[2].destroyed=true;}
 const ship={id:'shadow-capital-test',owner_id:'p1',label:h.name,public_state:{libraryId:h.id,damage}};
 return <><button id="damage-all" onClick={()=>setMarked(v=>!v)} style={{position:'fixed',zIndex:100000,top:2,right:2}}>Toggle damage</button><ShipSystems ship={ship} turn={1} onClose={()=>{}}/></>;
}
createRoot(document.getElementById('root')).render(<App/>);

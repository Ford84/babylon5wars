import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import ShipSystems from '../../src/ShipSystems.jsx';
import {hullProfile} from '../../shared/hull-registry.mjs';
import {newCondition} from '../../shared/ship-condition.mjs';
import '../../src/style.css';
const id=new URLSearchParams(location.search).get('id');
const h=hullProfile(id);
if(!h?.selectable||!h.automaticCombatReady||h.activationEvidence?.approvalMode!=='source-reviewed'||!h.primordialUpgrade)throw Error('Expected registered source-reviewed Primordial hull');
const testId=id;
window.expectedRects=h.scs.systems.flatMap(s=>s.damageBoxes.map(b=>b.rect));
function App(){
 const [marked,setMarked]=useState(false),damage=newCondition(testId).damage;
 if(marked){
  for(const s of h.scs.systems)damage.tracks[s.id].marked=s.boxes;
  damage.specialist.diffusers.segments[0].stored=3;
  damage.specialist.diffusers.segments[1].destroyed=true;
 }
 const ship={id:'primordial-draft-test',owner_id:'p1',label:h.name,public_state:{libraryId:testId,damage}};
 return <><button id="damage-all" onClick={()=>setMarked(v=>!v)} style={{position:'fixed',zIndex:100000,top:2,right:2}}>Toggle damage</button><ShipSystems ship={ship} turn={1} onClose={()=>{}}/></>;
}
createRoot(document.getElementById('root')).render(<App/>);

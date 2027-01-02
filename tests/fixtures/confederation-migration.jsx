import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import '../../src/style.css';
import ShipSystems from '../../src/ShipSystems.jsx';
import hull from '../../shared/ships/confederation/confederation-constellation-v1-2e-st.mjs';
import {newCondition} from '../../shared/ship-condition.mjs';

function initialDamage(){
 const damage=newCondition(hull.id).damage;
 damage.tracks.forward_structure.marked=3;
 damage.tracks.phaser_0.marked=1;
 damage.regenerativeShields.strength={forward:0,port:12,starboard:36,aft:7};
 return damage;
}
function Fixture(){
 const [damage,setDamage]=useState(initialDamage);
 const ship={id:'acceptance-constellation',label:'Confederation Constellation',
  public_state:{libraryId:hull.id,damage}};
 return <><button onClick={()=>setDamage(d=>{
  const next=structuredClone(d);
  next.tracks.forward_structure.marked=1;
  next.regenerativeShields.strength.port=23;
  return next;
 })}>Update live condition</button>
 <ShipSystems ship={ship} turn={1} onClose={()=>{}} windowed/></>;
}
createRoot(document.getElementById('root')).render(<Fixture/>);

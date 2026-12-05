import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import ShipSystems from '../../src/ShipSystems.jsx';
import {hullProfile} from '../../shared/hull-registry.mjs';
import {initialVorchanDamage} from '../../shared/vorchan-damage.mjs';
import {carrierFlyers} from '../../shared/flyer-shuttle.mjs';
import '../../src/style.css';
const slug=new URLSearchParams(location.search).get('ship')||'sharlin',version=slug==='letann'?'v2-2e-sf2':['sharlin','tinashi'].includes(slug)?'v3-2e-sf':'v2-2e-sf',h=hullProfile('minbari-'+slug+'-'+version),mount=({tigara:'md_4',leshath:'fu_1',letann:'fu_1',morshin:'fu_1',shantavi:'il_1'})[slug]??'laser_1',s=h.scs.systems.find(x=>x.id===mount);
function App(){
 const [marked,setMarked]=useState(false),[phase,setPhase]=useState('power'),[own,setOwn]=useState(true),[focus,setFocus]=useState('');
 const damage=initialVorchanDamage(h.id);if(marked)damage.tracks[s.id].marked=2;
 const ship={id:'a',label:h.name,owner_id:'p1',q:0,r:0,facing:0,speed:0,public_state:{libraryId:h.id,damage},...(own?{private_state:{trial:{condition:{damage},powerAllocation:{deactivated:[]}}}}:{})};
 const craft=carrierFlyers(ship,h,h.combatFlyers.capacity-1);if(marked)craft[0].damage=3;
 return <><div style={{position:'fixed',zIndex:100000,top:0,right:0,background:'white',color:'black'}}><button id="damage-toggle" onClick={()=>setMarked(v=>!v)}>Toggle Damage</button><button id="phase-toggle" onClick={()=>setPhase(p=>p==='power'?'fire_commit':'power')}>Change Phase</button><button id="owner-toggle" onClick={()=>setOwn(v=>!v)}>Change Owner</button><span id="focused">{focus}</span></div>
 <ShipSystems ship={ship} onClose={()=>{}} shuttles={craft} turn={1} controlPhase={phase} onFocusSystem={own?id=>setFocus(phase+':'+id):undefined}/></>;
}
window.expectedRect=s.damageBoxes[0].rect;
createRoot(document.getElementById('root')).render(<App/>);

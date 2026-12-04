import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import ShipSystems from '../../src/ShipSystems.jsx';
import ScsArtwork from '../../src/ScsArtwork.jsx';
import '../../src/style.css';
import {hullProfile} from '../../shared/hull-registry.mjs';
import {initialVorchanDamage,applyVorchanStandardVolley,vorchanHitToken} from '../../shared/vorchan-damage.mjs';
import {SITARA_FLIGHT_DATA as SITARA} from '../../shared/fighter-catalog.mjs';
import {newFighterFlight} from '../../shared/centauri-combat-data.mjs';
const slug=new URLSearchParams(location.search).get('ship')||'haven';
const sitara=slug==='sitara';
const h=hullProfile('centauri-'+(sitara?'altarian':slug)+'-v2-2e-sf');
const initial=initialVorchanDamage(h.id);
const hit=vorchanHitToken({incoming:'forward',locationRoll:1,primaryRoll:1,libraryId:h.id});
const system=h.scs.systems.find(s=>s.id===hit.candidates[0]);
const damage=applyVorchanStandardVolley({state:initial,incoming:'forward',locationRoll:1,primaryRoll:1,systemChoice:system.id,damage:system.armour+1}).state;
window.expectedDamageRect=system.damageBoxes[0].rect;
function App(){
 const [marked,setMarked]=useState(false),[open,setOpen]=useState(true);
 const ship={id:'acceptance',label:h.name,owner_id:'p1',public_state:{libraryId:h.id,damage:marked?damage:initial}};
 const flight={...newFighterFlight(SITARA.id),id:'sitara-flight',label:SITARA.name,status:'aboard'};
 if(marked)flight.fighters[0].damage=3;
 return <><button id="damage-toggle" onClick={()=>setMarked(v=>!v)} style={{position:'fixed',zIndex:100000,top:2,right:2}}>Toggle damage</button>
 {sitara&&<svg id="sitara-original" viewBox="0 0 612 792" width="612"><ScsArtwork source={SITARA.scsImage}/></svg>}
 {open&&<ShipSystems ship={ship} onClose={()=>setOpen(false)} turn={1} fighterFlights={sitara?[flight]:[]}/>}</>;
}
createRoot(document.getElementById('root')).render(<App/>);

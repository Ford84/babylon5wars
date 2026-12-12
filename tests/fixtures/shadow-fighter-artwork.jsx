import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import ShadowFighterSheet from '../../src/ShadowFighterSheet.jsx';
import {newFighterFlight} from '../../shared/centauri-combat-data.mjs';
import {SHADOW_FIGHTER_TRACKS} from '../../shared/shadow-fighter-sheet.mjs';
import {SHADOW_MEDIUM_FIGHTER_SOURCE} from '../../shared/shadow-medium-fighter-source.mjs';
import '../../src/style.css';
window.expectedRects=SHADOW_FIGHTER_TRACKS.flatMap(t=>t.fighters.flatMap(f=>[...f.damageBoxes,...f.diffuserBoxes.flat(),f.destroyedRect]));
function App(){
 const [marked,setMarked]=useState(false);
 const flights=Array.from({length:8},()=>newFighterFlight('shadow-medium-fighter-v2-2e-sf'));
 if(marked)for(const f of flights)for(const x of f.fighters){x.damage=12;x.destroyed=true;x.shadowDiffuser.tendrils=[3,3];}
 return <><button id="damage-all" onClick={()=>setMarked(true)}>Mark all source tracks</button><div style={{width:850,margin:'auto'}}><ShadowFighterSheet flights={flights} source={SHADOW_MEDIUM_FIGHTER_SOURCE.scsImage}/></div></>;
}
createRoot(document.getElementById('root')).render(<App/>);

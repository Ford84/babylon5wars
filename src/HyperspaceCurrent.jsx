import React,{useState} from 'react';
import AnimatedD20 from './AnimatedD20.jsx';
import RuleTable from './RuleTable.jsx';
import {describeHyperspaceCurrent,HYPERSPACE_CURRENT_TABLE,HYPERSPACE_DIRECTION_TABLE} from '../shared/hyperspace-currents.mjs';

// The saved server roll is displayed automatically. Polling cannot re-roll it.
// The key (game ID + turn) is set by the caller; ordinary refreshes retain state.
export default function HyperspaceCurrent({current}){
 const [primaryDone,setPrimaryDone]=useState(false),[shiftDone,setShiftDone]=useState(false),[replay,setReplay]=useState(0);
 const settled=primaryDone&&(current.shiftRoll===null||shiftDone);
 const playAgain=()=>{setPrimaryDone(false);setShiftDone(false);setReplay(n=>n+1);};
 return <section className="panel hyperspace-current" aria-labelledby="hyperspace-current-title">
  <h3 id="hyperspace-current-title">Hyperspace Current · Turn {current.turn}</h3>
  <div className="current-dice" style={{display:'flex',flexWrap:'wrap',gap:'12px',alignItems:'start'}}>
   <AnimatedD20 key={'primary-'+replay} value={current.roll} label="Current D20" onSettled={()=>setPrimaryDone(true)}/>
   {primaryDone&&current.shiftRoll!==null&&<AnimatedD20 key={'shift-'+replay} value={current.shiftRoll} label="Direction D20" onSettled={()=>setShiftDone(true)}/>}
  </div>
  <RuleTable title="Hyperspace Hazard Table" rows={HYPERSPACE_CURRENT_TABLE} unmodified selected={primaryDone?current.roll:null}/>
  {primaryDone&&current.shiftRoll!==null&&<RuleTable title="Possible Shift Directions" rows={HYPERSPACE_DIRECTION_TABLE} unmodified selected={shiftDone?current.shiftRoll:null}/>}
  {settled?<div role="status" aria-live="polite"><strong>{current.label}</strong><p>{describeHyperspaceCurrent(current)}</p><p className="hint">Applied Automatically Before Movement. Both Players Use The Same Saved Result.</p><button type="button" className="secondary" onClick={playAgain}>Replay Current Dice</button></div>:<p>Revealing Saved Current Result…</p>}
 </section>;
}

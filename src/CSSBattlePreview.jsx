import React,{useState} from 'react';
import Map3D from './Map3D.jsx';
import Map2D from './Map2D.jsx';
import ShipSystems from './ShipSystems.jsx';
import {labelSystem} from '../shared/ship-condition.mjs';
import CSSResearchActions from './CSSResearchActions.jsx';
import DiceRequest from './DiceRequest.jsx';
// The server has already selected each ship's visible libraryId and damage.
// No true identity lookup, custom uploaded image, or battle command is used.
export default function CSSBattlePreview({detail,userId,send,busy}){
 const [selected,setSelected]=useState(''),[showSheet,setShowSheet]=useState(false),[mode,setMode]=useState('3d');
 const ships=detail.ships??[],current=ships.find(s=>s.id===selected)??ships[0];
 const Map=mode==='3d'?Map3D:Map2D;
 return <section className="panel"><h2>Restricted Battlefield Inspection</h2><p>Turn {detail.turn} · {detail.phase} · {detail.interactive?'Ship-Only Research':'Read Only'}</p><label>View<select value={mode} onChange={e=>setMode(e.target.value)}><option value="3d">3D</option><option value="2d">2D</option></select></label>
 <Map ships={ships} selected={current?.id} setSelected={setSelected} preset={detail.game.map_preset} environment={detail.game.map_environment}/>
 <div className="ship-status-grid">{ships.map(s=><button key={s.id} type="button" className="secondary" onClick={()=>{setSelected(s.id);setShowSheet(true);}}><strong>{s.label}</strong><span>{s.owner_id===userId?'Your Fleet':'Opposing Fleet'} · Hex {s.q}, {s.r}</span><span>{s.public_state?.condition?.shipDestroyed?'Destroyed':'Open SCS'}</span></button>)}</div>
 {current&&showSheet&&<ShipSystems key={current.id+':'+current.public_state.libraryId} ship={current} turn={detail.turn} preview onClose={()=>setShowSheet(false)}/>}
 {current&&current.owner_id!==userId&&Object.hasOwn(current.public_state??{},'weaponStatus')&&<div><h3>Observed Weapon Activation</h3>{current.public_state.weaponStatus===null?<p>Activation Status Not Disclosed</p>:Object.entries(current.public_state.weaponStatus).map(([id,active])=><p key={id}>{labelSystem(id,current.public_state.libraryId)} · {active?'Powered':'Inactive'}</p>)}</div>}
 {current?.public_state?.activeGraviticShields&&<div><h3>Announced Gravitic Shield Emitters</h3>{current.public_state.activeGraviticShields.map(id=><p key={id}>{labelSystem(id,current.public_state.libraryId)}</p>)}{!current.public_state.activeGraviticShields.length&&<p>No Active Emitters</p>}</div>}
 {current?.public_state?.adaptiveArmour&&<div><h3>Announced Adaptive Armour</h3>{Object.entries(current.public_state.adaptiveArmour).map(([c,n])=><p key={c}>{c} +{n}</p>)}{!Object.keys(current.public_state.adaptiveArmour).length&&<p>No Allocated Points</p>}</div>}
 {detail.interactive&&(detail.diceRequest?<DiceRequest key={detail.diceRequest.id} {...{detail,userId,send,busy}}/>:<CSSResearchActions key={detail.turn+':'+detail.phase} {...{detail,userId,send,busy}}/>)}
 <h3>Visible Combat Results</h3>{(detail.attacks??[]).map(a=><p key={a.id}>{ships.find(s=>s.id===a.shipId)?.label??'Vessel'} → {ships.find(s=>s.id===a.targetId)?.label??'Vessel'} · {a.weaponId} · {a.hit?'Hit':'Miss'}</p>)}
 {ships.filter(s=>s.owner_id===userId).flatMap(s=>(s.private_state?.trial?.chameleon?.combatJournal??[]).map((r,i)=><p key={s.id+':'+i}>{s.label} · Private Damage Record · Turn {r.turn} · {r.attack?r.attack.hit?'Hit':'Miss':r.hits+' Hits'}</p>))}
 </section>;
}

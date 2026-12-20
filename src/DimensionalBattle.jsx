import {actingOrderUnit} from './order-unit.mjs';
import React,{useState} from 'react';
import Map2D from './Map2D.jsx';
import Map3D from './Map3D.jsx';
import BattleActions from './BattleActions.jsx';
import InitiativeDialog from './InitiativeDialog.jsx';
import ShipSystems from './ShipSystems.jsx';
import {adjustRepairDraft} from './repair-draft.mjs';
import {facingLabel} from '../shared/ship-facing.mjs';
import {mapEnvironment} from '../shared/map-environment.mjs';
export default function DimensionalBattle({detail,userId,send,busy,error}){
 const [mapMode,setMapMode]=useState('3d');
 const [orderChoice,setOrderChoice]=useState(null);
 const [chosen,setChosen]=useState(''),[selected,setSelected]=useState(''),[initiative,setInitiative]=useState(false),[scs,setScs]=useState(''),[drafts,setDrafts]=useState({});
 const locations=detail.locations??[],loc=locations.find(l=>l.id===chosen)??locations.find(l=>detail.actionLocations.includes(l.id))??locations[0],local=detail.localBoards?.find(b=>b.locationId===loc?.id),action=local&&detail.actionLocations.includes(loc.id);
 const d=local?{...local,game:{...detail.game,turn:local.turn,phase_id:local.phaseId,map_environment:local.environment},members:detail.members,automated:true,needsAction:!!action,dimensionalTrial:true,dimensionalLocations:locations,simultaneous:detail.simultaneous}:null;
 const issue=command=>send({...command,locationId:loc.id});
 const units=d?[...d.ships,...(d.shuttles??[]).filter(x=>x.status==='deployed'),...(d.fighterFlights??[]).filter(x=>x.status==='deployed'&&x.fighters.some(f=>!f.destroyed&&!f.droppedOut)),...(d.jumpPoints??[]),...(d.arrivalVortices??[])].filter(x=>!x.withdrawn&&!x.public_state?.condition?.shipDestroyed):[],ship=d?.ships.find(x=>x.id===scs),scope=loc?.id+':'+local?.turn;
 const orderScope=scope+':'+d?.game.phase_id,orderId=orderChoice?.scope===orderScope?orderChoice.id:'';
 const actingUnit=actingOrderUnit(d,userId,orderId);
 const Battlefield=mapMode==='3d'?Map3D:Map2D;
 return <section className="panel dimensional-battle"><h2>Dimensional Combat · Turn {detail.turn}</h2><p>{detail.simultaneous?'Simultaneous Battle':'Refuge Rules'} · {detail.game.status==='finished'?'Battle Finished':detail.actionLocations.length?'Your Actions Available':'Waiting For Local Boards'}</p>{detail.game.status==='finished'&&<p>Winner: {detail.members.find(m=>m.user_id===detail.winner)?.display_name??'Draw'}</p>}<label>Locality<select value={loc?.id??''} onChange={e=>{setChosen(e.target.value);setSelected('');setInitiative(false);setScs('');}}>{locations.map(l=><option key={l.id} value={l.id}>{mapEnvironment(l.dimension).label} · {l.id===detail.primaryLocationId?'Primary':l.id}{l.local?' · Local':l.scan?' · Sensor Scan':' · No Contact'}{detail.actionLocations.includes(l.id)?' · Action Required':''}</option>)}</select></label>
 {d?<><h3>{d.phase?.label??d.game.phase_id}{local.waiting?' · Waiting For Global Barrier':''}</h3><button className="secondary" onClick={()=>setMapMode(m=>m==='3d'?'2d':'3d')}>{mapMode==='3d'?'Switch To 2D Map':'Switch To 3D Map'}</button><Battlefield key={loc.id} actingId={actingUnit?.id} ships={units} selected={selected} setSelected={setSelected} preset={d.game.map_preset} environment={d.game.map_environment}/><div className="panel"><h3>Local Ships</h3>{d.ships.map(x=><p key={x.id}>{x.label} · ({x.q}, {x.r}) · {facingLabel(x.facing)} · Speed {x.speed} <button className="secondary" onClick={()=>setScs(x.id)}>View SCS</button></p>)}</div>{detail.game.status==='active'&&!local.waiting?<BattleActions chosen={orderId} setChosen={id=>setOrderChoice({scope:orderScope,id})} key={scope+':'+d.game.phase_id} detail={d} userId={userId} send={issue} busy={busy} onInitiative={()=>setInitiative(true)} onAttackRevealed={()=>{}} repairDrafts={drafts[scope]??{}} adjustRepair={(id,key,delta)=>{const option=d.selfRepairOptions.find(o=>o.shipId===id);if(option)setDrafts(old=>({...old,[scope]:{...old[scope],[id]:adjustRepairDraft(option,old[scope]?.[id]??{},key,delta)}}));}} resetRepair={id=>setDrafts(old=>({...old,[scope]:{...old[scope],[id]:{}}}))} onOpenRepairSheet={setScs}/>:<p>Local actions complete.</p>}
 {initiative&&<InitiativeDialog key={scope} detail={d} userId={userId} send={issue} busy={busy} error={error} onClose={()=>setInitiative(false)}/>}
 {ship&&<ShipSystems key={ship.id} ship={ship} turn={d.game.turn} preview={ship.owner_id!==userId} shuttles={(d.shuttles??[]).filter(x=>x.carrierId===ship.id)} fighterFlights={(d.fighterFlights??[]).filter(x=>x.carrierId===ship.id)} onClose={()=>setScs('')}/>}</>:<div className="panel"><h3>Cross-Dimensional Sensor Contacts</h3>{loc?.contacts.length?loc.contacts.map((x,i)=><p key={i}>{x.class} · Hex ({x.q}, {x.r}) · {facingLabel(x.facing)}</p>):<p>No detected contacts. A friendly presence, observed jump or beacon is required for a scan.</p>}</div>}
 <p className="hint">Private First One dimensional trial: all damage and jump outcomes are server-authoritative. Remote sensor views are read-only. Ordinary local craft launch and recovery are available. Reverse entrances may link known normal-space and hyperspace boards for eligible ships carrying aboard craft. Special drives, deployed craft transitions, tractor and boarding operations remain gated.</p></section>;
}

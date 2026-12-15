import {DEFAULT_BATTLE_YEAR} from '../shared/battle-year.mjs';
import {OPPONENT_BEHAVIOURS,opponentBehaviour,MAX_BATTLE_PARTICIPANTS,MAX_HUMAN_PARTICIPANTS} from '../shared/opponent-behaviour.mjs';
import React from 'react';
import FleetSetup from './FleetSetup.jsx';
import StartBattleControl from './StartBattleControl.jsx';
import {battleStartBlockers} from '../shared/battle-start-readiness.mjs';
import ChameleonProgramming from './ChameleonProgramming.jsx';
import BattleSetupPanel from './BattleSetupPanel.jsx';
import BattleLobbyList from './BattleLobbyList.jsx';
import TerrainHazardSetup from './TerrainHazardSetup.jsx';
import {SCENARIO_RULES,PLAY_PHASES} from '../shared/battle-phase-data.mjs';
import {mapEnvironment} from '../shared/map-environment.mjs';
import {battlefieldType,BATTLEFIELD_TYPES} from '../shared/terrain-editor.mjs';
import {MAP_PRESETS} from '../shared/battle-setup.mjs';
import {facingLabel} from '../shared/ship-facing.mjs';

function BattleInformation({detail}){
 const {game,members,ships}=detail;
 const env=mapEnvironment(game.map_environment),map=MAP_PRESETS[game.map_preset]||MAP_PRESETS.standard;
 const phase=detail.phase?.label||PLAY_PHASES.find(p=>p.id===game.phase_id)?.label||game.phase_id;
 return <section className="panel" aria-label="Battle Information">
 <h2>{game.title}</h2>
 <p>{game.mode==='solo-test'?'Solo Test · '+OPPONENT_BEHAVIOURS[opponentBehaviour(game.opponent_behaviour)]:'Multiplayer'} · {game.status==='setup'?'Preparing':game.status==='active'?'Active':'Status: '+game.status}</p>
 <p>{env.label} · {map.columns} × {map.rows} Hexes · {map.shape==='rectangular'?'Rectangular':'Original Board'} · {game.deployment_mode==='meeting'?'Meeting Engagement':'Free Deployment'}</p>
 {game.status!=='setup'&&<p>Turn {game.turn} · {phase}{detail.needsAction?' · Your Action Required':''}</p>}
 {members.map(m=>{const fleet=ships.filter(s=>s.owner_id===m.user_id);if(detail.privateFleetSetup&&!fleet.length)return <div key={m.user_id}><h3>{m.display_name} · {detail.readiness?.some(r=>r.id===m.user_id&&r.submitted)?'Fleet Saved Privately':'Awaiting Fleet'}</h3></div>;return <div key={m.user_id}><h3>{m.display_name} · {fleet.length} Ships{fleet.every(s=>Number.isFinite(s.public_state?.combatPoints))?' · '+fleet.reduce((n,s)=>n+s.public_state.combatPoints,0)+' Points':''}</h3>{fleet.map(s=><p key={s.id}>{s.label} · Hex ({s.q}, {s.r}) · {facingLabel(s.facing)} · Speed {s.speed??0}{s.withdrawn?' · Withdrawn':s.public_state?.condition?.shipDestroyed?' · Destroyed':''}</p>)}</div>})}
 {game.status==='setup'&&!ships.length&&<p>Fleets have not yet been saved.</p>}
 </section>;
}
function ScenarioRules({detail}){
 const env=mapEnvironment(detail.game.map_environment),rules=detail.scenario||SCENARIO_RULES;
 return <details className="panel"><summary>Scenario Rules</summary><p>{rules.label} · {env.label} · {BATTLEFIELD_TYPES[battlefieldType(detail.game)]}</p>
 <p>{rules.scope}</p><p>Rules Terrain: {detail.game.terrain_type||'clear-space'} · {detail.game.terrain_hazards?.length||0} hazard zones</p>{detail.game.map_environment==='hyperspace'&&<p>Shared D20 current effects apply before movement. Jump points lead to normal space.</p>}
 <p>Weapon Critical 13: {rules.weaponCritical13}</p><p>Weapons start fully armed. Required dice rolls and acknowledgements use the interactive dice system. Voluntary jump engine deactivation requires more than 50% damage.</p></details>;
}
export default function LobbyScreen({user,title,setTitle,busy,action,api,mapPreset,modelId,openGame,joinCode,setJoin,games,gameId,detail,setup,mapMode,setMode,tacticalGraphics,changeTacticalGraphics,previewOnly,invite,setInvite}){
 const selected=detail?.game.id===gameId?detail:null;
 const restricted=Array.isArray(selected?.cssProgramming);
 const privateMode=selected?.privateFleetSetup===true;
 const editing=selected?.game.status==='setup'&&!previewOnly&&(!restricted||privateMode);
 const [battleYear,setBattleYear]=React.useState(String(DEFAULT_BATTLE_YEAR));
 const validYear=Number.isSafeInteger(Number(battleYear))&&Number(battleYear)>=1&&Number(battleYear)<=9999;
 const [opponent,setOpponent]=React.useState('basic'),[aiName,setAiName]=React.useState('');
 const [startFailure,setStartFailure]=React.useState(null);
 const startError=startFailure?.gameId===gameId?startFailure.message:'';
 const startBattle=options=>action(async()=>{setStartFailure(null);try{await api('/games/'+gameId+'/start','POST',{expectedRevision:selected.game.revision,...options});}catch(e){setStartFailure({gameId,message:e.message||'Unable to start the battle.'});throw e;}});
 const selectBattle=g=>openGame(g.id,!(g.id===gameId&&previewOnly&&selected));
 return <>
 <section className="panel"><h2>Battle Lobby</h2><p>Signed In As {user?.display_name||user?.name}</p>
 <label>Battle Name<input value={title} onChange={e=>setTitle(e.target.value)} maxLength={100}/></label>
 <label>Battle Year<input aria-label="Battle Year" type="number" min="1" max="9999" step="1" value={battleYear} disabled={busy} onChange={e=>setBattleYear(e.target.value)}/></label>
 <button disabled={busy||!validYear} onClick={()=>action(async()=>{const g=await api('/games','POST',{title,mapPreset:'standard-rect',modelId,battleYear:Number(battleYear)});openGame(g.id);})}>Create Battle</button>
 <button className="secondary" disabled={busy||!validYear} onClick={()=>action(async()=>{const g=await api('/games','POST',{title,mapPreset:'standard-rect',modelId,battleYear:Number(battleYear),privateFleets:true});openGame(g.id);})}>Create Private Fleet Battle</button>
 <p>Create a normal battle, then invite a human or add an AI player in Battle Participants. Existing Solo Test battles remain available.</p>
 <label>Invitation Code<input value={joinCode} onChange={e=>setJoin(e.target.value)}/></label>
 <button disabled={busy||!joinCode.trim()} onClick={()=>action(async()=>{const r=await api('/invitations/redeem','POST',{token:joinCode.trim()});openGame(r.gameId,true);setJoin('');})}>Join Battle</button>
 <BattleLobbyList games={games} userId={user?.id} currentGameId={gameId} previewOnly={previewOnly} busy={busy} ready={!!selected} deletingGameId={busy?'busy':''} onOpen={selectBattle} onDelete={g=>{if(window.confirm('Delete this battle and its saved records?'))action(async()=>{await api('/games/'+g.id,'DELETE');if(g.id===gameId)openGame('');});}}/>
 </section>
 {gameId&&!selected&&<p role="status">Loading Battle Information…</p>}
 {selected&&<>
 <BattleInformation detail={selected}/>
 {previewOnly&&<button disabled={busy} onClick={()=>openGame(gameId)}>Load Selected Battle</button>}
 <BattleSetupPanel game={selected.game} user={user} mapPreset={selected.game.map_preset} onMapPresetChange={value=>setup({mapPreset:value})} mapMode={mapMode} onMapModeChange={setMode} tacticalGraphics={tacticalGraphics} onTacticalGraphicsChange={changeTacticalGraphics} busy={busy} readOnly={!editing||!!selected.game.shipyard_test||privateMode&&selected.readiness?.some(r=>r.submitted)}/>
 <ScenarioRules detail={selected}/>
 {editing&&selected.game.host_id===user?.id&&!selected.game.shipyard_test&&!(privateMode&&selected.readiness?.some(r=>r.submitted))&&<TerrainHazardSetup key={gameId+':terrain:'+selected.game.revision} game={selected.game} members={selected.members} busy={busy} onSave={data=>action(async()=>{await api('/games/'+gameId+'/setup','POST',{expectedRevision:selected.game.revision,...data});})}/>}
 {restricted&&!previewOnly&&selected.cssProgramming.length>0&&<ChameleonProgramming key={gameId} orders={selected.cssProgramming} busy={busy} onSave={order=>action(async()=>{await api('/games/'+gameId+'/css-programming','POST',{...order,expectedRevision:selected.game.revision});})}/>}
 {editing&&<section className="panel"><h2>Battle Participants</h2>
 {selected.game.mode==='solo-test'?<p>{selected.game.opponent_behaviour==='basic'?'Basic Combat AI · Stage 7: tactical manoeuvring, ship roles, carrier fighters and Vorlon weapons. Required actions complete automatically.':'The passive opponent holds fire and makes no voluntary moves. Required actions complete automatically.'}</p>:<p>Participants · {selected.members.length}/{privateMode?2:MAX_BATTLE_PARTICIPANTS} · {selected.members.filter(m=>m.role!=='passive').length} Human · {selected.members.filter(m=>m.role==='passive').length} AI</p>}
 {selected.members.map(m=><p key={m.user_id}>{m.display_name}{m.role==='passive'?' · '+OPPONENT_BEHAVIOURS[m.opponentBehaviour??selected.game.opponent_behaviour]+' · AI Controlled':' · Human'}</p>)}
 {selected.game.host_id===user?.id&&selected.game.mode!=='solo-test'&&!selected.game.shipyard_test&&selected.members.length<(privateMode?2:MAX_BATTLE_PARTICIPANTS)&&selected.members.filter(m=>m.role!=='passive').length<MAX_HUMAN_PARTICIPANTS&&<><button disabled={busy} onClick={()=>action(async()=>{const r=await api('/games/'+gameId+'/invite','POST',{});setInvite(r.token);})}>Create Invitation</button>{invite&&<label>Single-Use Invitation Code<input readOnly value={invite} onFocus={e=>e.target.select()}/></label>}</>}
 {selected.game.host_id===user?.id&&selected.game.mode==='multiplayer'&&!selected.game.shipyard_test&&!privateMode&&selected.members.length<MAX_BATTLE_PARTICIPANTS&&<><label>AI Fleet Name (Optional)<input value={aiName} maxLength={60} disabled={busy} placeholder="e.g. Raider Fleet" onChange={e=>setAiName(e.target.value)}/></label><label>AI Behaviour<select aria-label="AI Behaviour" value={opponent} disabled={busy} onChange={e=>setOpponent(e.target.value)}>{Object.entries(OPPONENT_BEHAVIOURS).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><button disabled={busy} onClick={()=>action(async()=>{await api('/games/'+gameId+'/ai-player','POST',{expectedRevision:selected.game.revision,opponentBehaviour:opponent,...(aiName.trim()?{name:aiName.trim()}:{})});setAiName('');})}>Add AI Player</button><p className="hint">Each AI controls its own independent fleet. Invite up to two humans total and add AI until there are four participants. Other fleets are hostile by default. Use free deployment for more than two sides; eligible scenarios can configure diplomacy in fleet setup.</p></>}
 </section>}
 {editing&&selected.game.shipyard_test===1&&<section className="panel"><h2>Experimental Design Duel</h2><p>The Approved Revision And Reference Opponent Are Pinned. Fleet Changes Are Disabled For This Private Test.</p><StartBattleControl label="Start Experimental Battle" reasons={[...(busy?['A battle request is being processed.']:[]),...(selected.game.host_id!==user.id?['Only the host can start this battle.']:[])]} error={startError} onStart={()=>startBattle({fighterCriticals:true})}/></section>}
 {editing&&!selected.game.shipyard_test&&selected.members.length<2&&selected.game.host_id===user?.id&&<section className="panel"><h2>Start Battle</h2><StartBattleControl reasons={battleStartBlockers({busy,members:selected.members,ships:selected.ships})} error={startError}/></section>}
 {editing&&!selected.game.shipyard_test&&selected.members.length>=2&&<FleetSetup key={privateMode?gameId+':'+selected.game.map_preset+':'+selected.game.deployment_mode+':'+selected.ships.map(s=>s.id).join(','):gameId+':'+selected.game.revision+':'+selected.members.length} detail={selected} userId={user?.id} busy={busy} startError={startError} onStart={startBattle} onSave={data=>action(async()=>{await api('/games/'+gameId+(privateMode?'/private-fleet':'/fleet-setup'),'POST',{expectedRevision:selected.game.revision,...data});})}/>}
 </>}
 </>;
}

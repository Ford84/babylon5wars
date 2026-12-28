import GraphicsDiagnostics from './GraphicsDiagnostics.jsx';
import WebGLContextAudit from './WebGLContextAudit.jsx';
import RenderFrequencyAudit from './RenderFrequencyAudit.jsx';
import GpuCacheAudit from './GpuCacheAudit.jsx';
import GraphicsCapabilities from './GraphicsCapabilities.jsx';
import OrderStatusPanel from './OrderStatusPanel.jsx';
import {UiWorkspace,UiSettings,useUiWorkspace} from './UiWorkspace.jsx';
import {actingOrderUnit} from './order-unit.mjs';
import NpcScenarioProgress from './NpcScenarioProgress.jsx';
import {cloudMapObjects} from '../shared/shadow-energy-cloud.mjs';
import {readApiResponse} from './api-response.mjs';
import DimensionalBattle from './DimensionalBattle.jsx';
import {setClientBattleHulls} from '../shared/hull-registry.mjs';
import {fetchBattleSync} from './battle-sync.mjs';
import {adjustRepairDraft} from './repair-draft.mjs';
import PlayerAccess from './PlayerAccess.jsx';
import LobbyScreen from './LobbyScreen.jsx';
import {useBattleMusic} from './useBattleMusic.jsx';
import {musicScene} from './music-playback.mjs';
import OptionalModuleBoundary from './OptionalModuleBoundary.jsx';
import ShipSummaries from './ShipSummaries.jsx';
import BattleTimeline from './BattleTimeline.jsx';
import InitiativeDialog from './InitiativeDialog.jsx';
import HyperspaceCurrent from './HyperspaceCurrent.jsx';
import React,{useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {createPortal} from 'react-dom';
import {useScsWindow} from './useScsWindow.jsx';
import Map3D from './Map3D.jsx';
import {mapVisualKind,mapVisualPath,readMapVisualSettings} from '../shared/map-visual-settings.mjs';
const HyperspaceCalibration=React.lazy(()=>import('./HyperspaceCalibration.jsx'));
import TacticalGraphicsSelect from './TacticalGraphicsSelect.jsx';
import {readGraphics,saveGraphics} from './tactical-graphics.mjs';
import Map2D from './Map2D.jsx';
import {mapEnvironment} from '../shared/map-environment.mjs';
import {battlefieldType,BATTLEFIELD_TYPES} from '../shared/terrain-editor.mjs';
import ShipSystems from './ShipSystems.jsx';
import {observerSheet,observerSheetKey} from '../shared/observer-ship.mjs';
import CSSBattlePreview from './CSSBattlePreview.jsx';
import BattleActions from './BattleActions.jsx';
import {useJumpPlacement} from './jump-placement-ui.mjs';
import {useWeaponPlayback,ShotResults} from './WeaponEffects.jsx';
import BattleJournal from './BattleJournal.jsx';
import {useBattleFullscreen} from './useBattleFullscreen.jsx';
import {FullscreenMapNavigation} from './MapNavigation.jsx';
import {facingLabel} from '../shared/ship-facing.mjs';
import './style.css';
const TacticalCampaign=React.lazy(()=>import('./CampaignScreen.jsx'));
import './battle-fullscreen.css';
const ShipDesigner=React.lazy(()=>import('../modules/starship-designer/ui/ShipDesigner.jsx'));


function App(){return <UiWorkspace><BattleApp/></UiWorkspace>;}
function BattleApp(){
 const {preferences}=useUiWorkspace();
 const [token,setToken]=useState(()=>sessionStorage.getItem('b5w_token')||''),[user,setUser]=useState(null),[games,setGames]=useState([]),[gameId,setGame]=useState(''),[previewOnly,setPreviewOnly]=useState(false),[detail,setDetail]=useState(null),[events,setEvents]=useState([]);
 const [name,setName]=useState(''),[password,setPassword]=useState(''),[title,setTitle]=useState('New Battle'),[joinCode,setJoin]=useState(''),[invite,setInvite]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [mapPreset,setMap]=useState('standard'),[mapMode,setMode]=useState('3d'),[modelId,setModel]=useState('attack-cruiser-rc2'),[positions,setPositions]=useState([{q:3,r:10,facing:0},{q:15,r:10,facing:3}]);
 const [tacticalGraphics,setTacticalGraphics]=useState(()=>readGraphics(window.localStorage));
 const [publishedMapVisuals,setPublishedMapVisuals]=useState({});
 const visualKind=mapVisualKind(detail?.game?.map_environment,detail?.scenario?.terrainHazards??detail?.game?.terrain_hazards);
 const usePublishedSky=mapMode==='3d'&&!!detail?.game;
 useEffect(()=>{if(!usePublishedSky)return;let live=true,loading=false,revision=null;const refresh=async()=>{if(loading)return;loading=true;try{const response=await fetch('/api'+mapVisualPath(visualKind),{cache:'no-store'});const value=await readApiResponse(response);if(live&&Number.isSafeInteger(value.revision)&&value.revision!==revision){revision=value.revision;setPublishedMapVisuals(old=>({...old,[visualKind]:readMapVisualSettings(visualKind,value.settings)}));}}catch{/* Retain last valid values during a transient outage. */}finally{loading=false;}};refresh();const timer=setInterval(refresh,15000);return()=>{live=false;clearInterval(timer);};},[usePublishedSky,visualKind]);
 const changeTacticalGraphics=value=>{setTacticalGraphics(value);saveGraphics(window.localStorage,value);};
 const recoverGraphics=()=>{setMode('2d');setError('3D graphics became unavailable. The battle is safe; try Performance graphics before switching back to 3D.');};
 const [apparentSheetId,setApparentSheetId]=useState(null);
 const [selected,setSelected]=useState(''),[scs,setSCS]=useState(false),[initiativeOpen,setInitiativeOpen]=useState(false),[revealedAttack,setRevealedAttack]=useState(null);
 const [designerOpen,setDesignerOpen]=useState(false),[moduleSettings,setModuleSettings]=useState(null);
 const [campaignEnabled,setCampaignEnabled]=useState(false),[campaignOpen,setCampaignOpen]=useState(false),[campaignId,setCampaignId]=useState('');
 const [repairState,setRepairState]=useState({scope:'',drafts:{}}),[scsFocus,setScsFocus]=useState(null);
 const repairScope=gameId+':'+detail?.game.turn+':'+detail?.game.phase_id;
 const repairDrafts=repairState.scope===repairScope?repairState.drafts:{};
 const repairOptions=detail?.game.status==='active'&&detail.game.phase_id==='adjust'&&detail.needsAction?(detail.selfRepairOptions??[]).filter(o=>detail.ships.some(s=>s.id===o.shipId&&s.owner_id===user?.id)):[];
 const adjustRepair=(id,key,delta)=>{const option=repairOptions.find(o=>o.shipId===id);if(!option||busy)return;setRepairState(old=>{const drafts=old.scope===repairScope?old.drafts:{};return {scope:repairScope,drafts:{...drafts,[id]:adjustRepairDraft(option,drafts[id]??{},key,delta)}};});};
 const resetRepair=id=>setRepairState(old=>({scope:repairScope,drafts:{...(old.scope===repairScope?old.drafts:{}),[id]:{}}}));
 const scsWindow=useScsWindow(token+':'+gameId+':'+previewOnly),[lastBattleSync,setLastBattleSync]=useState(0);
 const {volley,latest,replay}=useWeaponPlayback(events,gameId,detail?.game.id===gameId,detail?.resolution?.stage==='attack_result'&&revealedAttack!==detail.game.turn+':'+detail.resolution.attack.id);
 const requestScope=useRef(''),loadNumber=useRef(0),syncCache=useRef(null),inFlight=useRef(null);requestScope.current=token+':'+gameId+':'+previewOnly;
 const api=useCallback(async(path,method='GET',body)=>{
  const response=await fetch('/api'+path,{method,headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});
  return readApiResponse(response);
 },[token]);
 // Optional capability discovery fails closed without blocking the ordinary game.
 useEffect(()=>{let active=true;const refresh=async()=>{try{const f=await api('/features');if(active){setModuleSettings(f.starshipDesigner??null);setCampaignEnabled(f.tacticalCampaign?.enabled===true);if(!f.tacticalCampaign?.enabled)setCampaignOpen(false);if(!f.starshipDesigner?.enabled)setDesignerOpen(false);}}catch{/* Preserve the last confirmed capability during transient network errors. Initial discovery remains closed. */}};setModuleSettings(null);setCampaignEnabled(false);setCampaignOpen(false);setCampaignId('');if(token){refresh();const timer=setInterval(refresh,15000);return()=>{active=false;clearInterval(timer);};}return()=>{active=false;};},[api,token]);
 const load=useCallback(async({force=false}={})=>{
  if(!token)return;
  const scope=token+':'+gameId+':'+previewOnly;
  if(!force&&inFlight.current?.scope===scope)return;
  const request=++loadNumber.current;inFlight.current={scope,request};
  try{
   const cached=syncCache.current?.scope===scope?syncCache.current.detail:null;
   const result=await fetchBattleSync(api,{gameId,previewOnly,cached,force});
   if(requestScope.current!==scope||request!==loadNumber.current)return;
   if(result.unchanged){setLastBattleSync(Date.now());return;}
   if(Object.hasOwn(result,'user'))setUser(result.user);
   if(Object.hasOwn(result,'games'))setGames(result.games);
   const d=result.detail;setClientBattleHulls(d?.customHulls??[]);syncCache.current={scope,detail:d};setDetail(d);setEvents(result.events);
   if(d){setLastBattleSync(Date.now());setMap(d.game.map_preset||'standard');setModel(d.game.model_id||'attack-cruiser-rc2');}
  }catch(e){if(requestScope.current!==scope||request!==loadNumber.current)return;if(e.status===401){setToken('');sessionStorage.removeItem('b5w_token');}setError(e.message);}
  finally{if(inFlight.current?.request===request)inFlight.current=null;}
 },[api,gameId,token,previewOnly]);
 useEffect(()=>{load();if(!token)return;const timer=setInterval(load,3000);return()=>clearInterval(timer);},[load,token]);
 useEffect(()=>{const close=e=>{if(e.key==='Escape')setSCS(false);};window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close);},[]);
 async function action(fn){setBusy(true);setError('');try{await fn();await load({force:true});}catch(e){setError(e.message);await load({force:true});}finally{setBusy(false);}}
 const send=command=>action(async()=>{await api('/games/'+gameId+'/battle-command','POST',{expectedRevision:detail.game.revision,command});});
 const login=register=>action(async()=>{if(register)await api('/register','POST',{name,password});const result=await api('/login','POST',{name,password});sessionStorage.setItem('b5w_token',result.token);setToken(result.token);setPassword('');});
 const setup=patch=>action(async()=>{const map=patch.mapPreset??mapPreset,model=patch.modelId??modelId;if(detail?.game.status==='setup')await api('/games/'+gameId+'/setup','POST',{expectedRevision:detail.game.revision,mapPreset:map,modelId:model});setMap(map);setModel(model);});
 const {ships,shuttles,fighterFlights,mapUnits}=useMemo(()=>{
  const ships=detail?.ships||[],shuttles=detail?.shuttles||[],fighterFlights=(detail?.fighterFlights||[]).filter(x=>x.status==='deployed'&&x.fighters.some(f=>!f.destroyed&&!f.droppedOut));
  return {ships,shuttles,fighterFlights,mapUnits:[...ships.filter(x=>!x.withdrawn&&!x.public_state?.condition?.shipDestroyed).map(s=>
   s.public_state?.libraryId==='raider-strike-carrier-v3-2e-sf'
    ?{...s,carrierFlights:(detail.fighterFlights??[]).filter(f=>f.carrierId===s.id)}:s),...shuttles.filter(x=>x.status==='deployed'),...fighterFlights,...(detail?.jumpPoints||[]).filter(p=>!p.fixedGate),...(detail?.fixedInstallations??[]).map(p=>({...p,kind:'jump-point'})),...(detail?.ballisticMarkers||[]),...(detail?.patrolMarkers||[])]};
 },[detail]);
 const selectedUnit=mapUnits.find(x=>x.id===selected),current=ships.find(s=>s.id===selected)||ships.find(s=>s.id===(shuttles.find(x=>x.id===selected)?.carrierId??(detail?.fighterFlights??[]).find(x=>x.id===selected)?.carrierId))||ships.find(s=>s.owner_id===user?.id)||ships[0],active=!previewOnly&&detail&&detail.game.status!=='setup';
 const fullScreenAvailable=!!(token&&active&&detail.automated&&!detail.dimensionalBattle&&!detail.cssPreview);
 const {root:fullscreenRoot,fullscreen,toggle:toggleFullscreen,exit:exitFullscreen}=useBattleFullscreen(fullScreenAvailable,gameId,scs||initiativeOpen);
 const [mapToolbar,setMapToolbar]=useState(null);
 const [hudPanel,setHudPanel]=useState('orders');
 const toggleHud=panel=>setHudPanel(old=>old===panel?null:panel);
 const phase=detail?.game.phase_id,turn=detail?.game.turn,needsAction=detail?.needsAction;
 useEffect(()=>{if(fullscreen)setHudPanel('orders');},[fullscreen,gameId]);
 useEffect(()=>{if(fullscreen&&needsAction)setHudPanel('orders');},[fullscreen,phase,turn,needsAction]);
 useEffect(()=>{if(fullscreen&&scsFocus)setHudPanel('orders');},[fullscreen,scsFocus]);
 const jumpControl=useJumpPlacement(detail,user?.id,busy,gameId);
 const orderScope=[gameId,detail?.game?.turn,detail?.game?.phase_id].join(':');
 const [orderChoice,setOrderChoice]=useState(null);
 const chosen=orderChoice?.scope===orderScope?orderChoice.id:'';
 const setChosen=id=>setOrderChoice({scope:orderScope,id});
 const actingUnit=actingOrderUnit(detail,user?.id,chosen,jumpControl?.shipId);
 const activeMapOrderId=detail?.needsAction&&actingUnit?.owner_id===user?.id?actingUnit.id:undefined;

 const hudUnit=selected===null?null:selectedUnit??current;
 const hudPanels=[['orders','Orders'],['ships','Ships'],['journal','Journal'],['turn','Turn Details'],...(detail?.game.map_environment==='hyperspace'&&detail?.hyperspaceCurrent?[['current','Current']]:[])];
 const scenarioObjects=useMemo(()=>[...(detail?.planetCrackerObjects??[]),...(detail?.hyperspaceObjects??[]),...cloudMapObjects(detail?.scenario?.shadowEnergyCloud)],[detail?.planetCrackerObjects,detail?.hyperspaceObjects,detail?.scenario?.shadowEnergyCloud]);
 const detachedShips=scsWindow.detached.flatMap(entry=>{const ship=ships.find(s=>s.id===entry.shipId);return ship?[{...entry,ship}]:[];});
 const scsCanFocus=s=>!previewOnly&&detail?.automated&&detail.game.status==='active'&&detail.needsAction&&['power','fire_commit'].includes(detail.game.phase_id)&&s.owner_id===user?.id&&!!s.private_state?.trial&&!s.withdrawn&&!s.public_state?.condition?.shipDestroyed&&!detail.unitPhaseLocks?.[s.id];
 const scsProps=s=>({ship:s,controlPhase:detail.game.phase_id,onFocusSystem:scsCanFocus(s)?systemId=>{setScsFocus(old=>({scope:repairScope,shipId:s.id,systemId,sequence:(old?.sequence??0)+1}));setSelected(s.id);setSCS(false);window.focus();}:undefined,shuttles:shuttles.filter(x=>x.carrierId===s.id||x.craftType==='minbari-cargo-flyer'&&x.originalCarrierId===s.id),fighterFlights:(detail.fighterFlights||[]).filter(x=>x.carrierId===s.id),turn:detail.game.turn,tractorLinks:detail.tractorLinks??[],repairOption:repairOptions.find(o=>o.shipId===s.id),repairDraft:repairDrafts[s.id]??{},onRepairAdjust:(key,delta)=>adjustRepair(s.id,key,delta),onRepairReset:()=>resetRepair(s.id),repairSend:send,repairBusy:busy,repairError:error});
 const closeScs=()=>{setSCS(false);setApparentSheetId(null);scsWindow.clearError();};
 const selectedGate=detail?.fixedInstallations?.find(p=>p.id===selected);
 const displayedSheet=selectedGate?{...selectedGate,public_state:{libraryId:selectedGate.libraryId,damage:selectedGate.condition.damage,condition:{shipDestroyed:selectedGate.destroyed}}}:current?observerSheet(current,user?.id,apparentSheetId===current.id):null;
 const showingApparent=displayedSheet&&displayedSheet!==current;
 const openApparent=id=>{setSelected(id);setApparentSheetId(id);setSCS(true);};
 const openActual=value=>{setApparentSheetId(null);setSCS(value);};
 const openShipSheet=id=>{if(!ships.some(s=>s.id===id)&&!detail?.fixedInstallations?.some(p=>p.id===id))return false;setSelected(id);openActual(true);return true;};
 const openGame=(id,preview=false)=>{setCampaignOpen(false);exitFullscreen();setClientBattleHulls([]);setDesignerOpen(false);syncCache.current=null;scsWindow.closeAll();setLastBattleSync(0);setRepairState({scope:'',drafts:{}});setScsFocus(null);setGame(id);setPreviewOnly(preview);setDetail(null);setEvents([]);setSelected('');setSCS(false);setApparentSheetId(null);setInitiativeOpen(false);setRevealedAttack(null);setInvite('');setError('');};
 const openCampaign=()=>{openGame('');setCampaignOpen(true);};
 const campaigning=!!(token&&user&&campaignEnabled&&campaignOpen&&!active);
 const designing=!!(token&&user&&moduleSettings?.enabled&&designerOpen&&!active&&!campaigning);
 const music=useBattleMusic(musicScene({signedIn:!!token,designing,previewOnly,gameId,status:detail?.game.status}));
 return <main data-hud-size={preferences.hudSize} style={{'--hud-opacity':preferences.hudOpacity/100}} ref={fullscreenRoot} data-hud-panel={fullscreen?(hudPanel??'none'):undefined} className={campaigning?'campaign-shell':designing?'designer-shell':active?'automated-game'+(fullscreen?' battle-fullscreen':''):'staging'}><header><div><small>{campaigning?'STRATEGIC COMMAND':designing?'CENTAURI SHIPYARD':active?'TACTICAL COMMAND':'BATTLE PREPARATION'}</small><h1>Babylon 5 Wars</h1></div><div>{token&&<><button className="secondary" onClick={()=>{if(designing)setDesignerOpen(false);else openGame('')}}>Battle Lobby</button>{campaignEnabled&&user&&!campaigning&&(!active||campaignId)&&<button className="secondary" onClick={openCampaign}>{active?'Return To Campaign':'Tactical Campaign'}</button>}{!active&&user&&moduleSettings?.enabled&&!designing&&!campaigning&&<button className="secondary" onClick={()=>setDesignerOpen(true)}>Starship Designer</button>}<button className="secondary" onClick={()=>action(async()=>{await api('/logout','POST');sessionStorage.removeItem('b5w_token');setToken('');setUser(null);openGame('');})}>Sign Out</button><button type="button" className="secondary" aria-label={music.muted?'Unmute Audio':'Mute Audio'} aria-pressed={music.muted} onClick={music.toggle}>{music.muted?'Unmute Audio':'Mute Audio'}</button></>}</div></header>
  {error&&<p role="alert" className="error">{error}</p>}
  {!token?<><PlayerAccess {...{name,setName,password,setPassword,login,busy,modelId,setModel}}/></>:campaigning?<OptionalModuleBoundary name="Tactical Campaign" key={'campaign:'+user.id} onClose={()=>setCampaignOpen(false)}><React.Suspense fallback={<p role="status">Loading Tactical Campaign…</p>}><TacticalCampaign key={user.id} api={api} user={user} campaignId={campaignId} setCampaignId={setCampaignId} onBattle={id=>openGame(id)} onClose={()=>setCampaignOpen(false)}/></React.Suspense></OptionalModuleBoundary>:designing?<OptionalModuleBoundary key={user.id} onClose={()=>setDesignerOpen(false)}><React.Suspense fallback={<p role="status">Loading Starship Designer…</p>}><ShipDesigner features={moduleSettings} key={user.id} userId={user.id} api={api} onLaunch={id=>openGame(id)} onClose={()=>setDesignerOpen(false)}/></React.Suspense></OptionalModuleBoundary>:!active?<>
   <LobbyScreen {...{user,title,setTitle,busy,action,api,mapPreset,modelId,openGame,setPositions,joinCode,setJoin,games,gameId,detail,setup,mapMode,setMode,tacticalGraphics,changeTacticalGraphics,positions,previewOnly,invite,setInvite}}/>
  </>:detail.dimensionalBattle?<DimensionalBattle key={gameId} detail={detail} userId={user?.id} send={send} busy={busy} error={error}/>:detail.cssPreview?<CSSBattlePreview key={gameId} detail={detail} userId={user?.id} send={send} busy={busy}/>:!detail.automated?<section className="panel"><h2>Earlier Battle Version</h2><p>This battle’s records are preserved. Start a new battle to use automatic condition, rules and damage tracking.</p><button onClick={()=>openGame('')}>Return To Battle Lobby</button></section>:<>
   <div className="battle-timeline-region"><BattleTimeline detail={detail} ships={ships}/></div>
   <div className="layout"><section className="battle"><div className="sectionhead battle-map-heading"><h2>Tactical Battlefield</h2>{fullscreen&&<div className="battle-hud-phase" role="status"><strong>{detail.game.status==='finished'?'Battle Finished':'Turn '+turn+' · '+(detail.phase?.label??phase)}</strong><span>{detail.game.status==='finished'?'Final Results':needsAction?'Your Action':'Waiting'}</span></div>}<span className="battle-map-type">{BATTLEFIELD_TYPES[battlefieldType(detail.game)]}{detail.game.map_environment==='hyperspace'?' · Current Effects':''}</span><label>View<select aria-label="View" value={mapMode} onChange={e=>setMode(e.target.value)}><option value="3d">3D</option><option value="2d">2D</option></select></label>{mapMode==='2d'&&<TacticalGraphicsSelect value={tacticalGraphics} onChange={changeTacticalGraphics}/>}<div className="battle-view-buttons"><button type="button" className="secondary" onClick={toggleFullscreen} aria-pressed={fullscreen}>{fullscreen?'Exit Fullscreen':'Fullscreen Battle'}</button>{fullscreen&&<>{hudPanels.map(([id,label])=><button key={id} type="button" className="secondary" aria-expanded={hudPanel===id} onClick={()=>toggleHud(id)}>{label}</button>)}<button type="button" className="secondary" disabled={!current} onClick={()=>openShipSheet(selectedGate?.id??current?.id)}>Open Selected SCS</button><button type="button" className="secondary" aria-label={music.muted?'Unmute Audio':'Mute Audio'} aria-pressed={music.muted} onClick={music.toggle}>{music.muted?'Unmute Audio':'Mute Audio'}</button></>}</div>{fullscreen&&<div className="battle-hud-map-navigation" ref={setMapToolbar}/>}</div>
    {detail.game.map_environment==='hyperspace'&&detail.hyperspaceCurrent&&<div className="battle-hyperspace-status"><HyperspaceCurrent key={gameId+':'+detail.hyperspaceCurrent.turn} current={detail.hyperspaceCurrent}/></div>}
    {!!detail.jumpReinforcements?.length&&<details className="panel"><summary>Hyperspace Reinforcements</summary>{detail.jumpReinforcements.map(g=><p key={g.id}>{g.ownerId===user?.id?(g.ships??[]).map(u=>u.label).join(', '):'Opposing Reinforcement Group'} · Arrival Turn {g.arrivalTurn} · {g.status}{g.actual?' · Hex ('+g.actual.q+', '+g.actual.r+') · Next-Turn Initiative −'+g.actual.initiativePenalty:''}{g.cancelReason?' · '+g.cancelReason:''}</p>)}</details>}
    <UiSettings/><details><summary>Graphics investigation</summary><GraphicsDiagnostics/><WebGLContextAudit/><RenderFrequencyAudit/><GpuCacheAudit/><GraphicsCapabilities/></details><FullscreenMapNavigation.Provider value={{enabled:fullscreen,target:mapToolbar,blocked:scs||initiativeOpen}}>{mapMode==='3d'?<Map3D actingId={activeMapOrderId} jumpPicker={jumpControl?.picker} mapVisualSettings={publishedMapVisuals[visualKind]} tacticalGraphics={tacticalGraphics} onTacticalGraphicsChange={changeTacticalGraphics} onGraphicsUnavailable={recoverGraphics} onOpenShipSheet={openShipSheet} ships={mapUnits} selected={selected===null?null:selectedUnit?.id||current?.id} setSelected={setSelected} preset={mapPreset} environment={detail.game.map_environment} modelId={modelId} volley={volley} turn={detail.game.turn??null} terrainHazards={detail.scenario?.terrainHazards??[]} scenarioObjects={scenarioObjects} planetCrackerOptions={detail.planetCrackerOptions}/>:<Map2D actingId={activeMapOrderId} jumpPicker={jumpControl?.picker} onOpenShipSheet={openShipSheet} ships={mapUnits} selected={selected===null?null:selectedUnit?.id||current?.id} setSelected={setSelected} preset={mapPreset} environment={detail.game.map_environment} volley={volley} terrainHazards={detail.scenario?.terrainHazards??[]} scenarioObjects={scenarioObjects} planetCrackerOptions={detail.planetCrackerOptions}/>}</FullscreenMapNavigation.Provider>
    {fullscreen&&hudUnit&&<div className="battle-hud-selected" aria-label="Selected Unit Summary"><strong>{hudUnit.label}</strong><span>{Number.isFinite(hudUnit.speed)?'Speed '+hudUnit.speed+' · ':''}{Number.isInteger(hudUnit.facing)?'Facing '+facingLabel(hudUnit.facing)+' · ':''}{Number.isInteger(hudUnit.public_state?.travelFacing)?'Travel '+facingLabel(hudUnit.public_state.travelFacing)+' · ':''}{Number.isFinite(hudUnit.q)&&Number.isFinite(hudUnit.r)?'Hex '+hudUnit.q+', '+hudUnit.r:''}</span></div>}
    <div className="battle-ship-summaries"><ShipSummaries actingId={activeMapOrderId} {...{ships,shuttles,fighterFlights,detail,user,setSelected}} setSCS={openActual} onOpenApparent={openApparent}/>{detachedShips.length>0&&<section className="panel scs-window-list" aria-label="Open SCS Windows"><div className="sectionhead"><h3>Open SCS Windows ({detachedShips.length})</h3><button className="secondary" onClick={scsWindow.closeAll}>Close All SCS Windows</button></div>{detachedShips.map(({ship})=><div key={ship.id} className="scs-window-list-row"><button className="secondary" onClick={()=>scsWindow.focus(ship.id)}>Focus {ship.label}</button><button className="secondary" aria-label={'Close SCS For '+ship.label} onClick={()=>scsWindow.close(ship.id)}>Close</button></div>)}</section>}</div>
   </section><aside>
    <div className="battle-order-panel">
    {active&&<OrderStatusPanel detail={detail} userId={user?.id} actingUnit={actingUnit} selectedUnit={selectedUnit??current} onChoose={id=>jumpControl?jumpControl.selectShip(id):setChosen(id)} onOpenSheet={openShipSheet}/>}
    <NpcScenarioProgress detail={detail} userId={user?.id}/>
    <BattleActions previewObjects={scenarioObjects} chosen={chosen} setChosen={setChosen} jumpControl={jumpControl} key={gameId+':'+detail.game.turn+':'+detail.game.phase_id} detail={detail} userId={user?.id} send={send} busy={busy} onInitiative={()=>setInitiativeOpen(true)} onAttackRevealed={setRevealedAttack} scsFocus={scsFocus?.scope===repairScope?scsFocus:null} repairDrafts={repairDrafts} adjustRepair={adjustRepair} resetRepair={resetRepair} onOpenRepairSheet={id=>{setSelected(id);if(!scsWindow.focus(id))setSCS(true);}}/>
    {!detail.resolution&&<ShotResults event={latest} replay={replay}/>}
    </div><div className="battle-journal-panel"><BattleJournal key={gameId} loadOlder={before=>api('/games/'+gameId+'/events?before='+encodeURIComponent(before))} events={events} ships={[...ships,...shuttles,...fighterFlights]} members={detail.members}/></div>
   </aside></div>
   {initiativeOpen&&<InitiativeDialog key={gameId+':'+detail.game.turn} detail={detail} userId={user?.id} send={send} busy={busy} error={error} onClose={()=>setInitiativeOpen(false)}/>}
   {selectedGate&&<section className="panel" aria-label="Fixed Jump Gate Status"><h3>{selectedGate.label} · Neutral Installation</h3><p>{selectedGate.destroyed?"Destroyed":selectedGate.disrupted?"Disrupted":selectedGate.status==="open"?"Open":(selectedGate.readyTurn??1)>turn?"Recharging":"Closed"}</p><p>Maximum Open Duration: {selectedGate.limits?.duration??"—"} Turns · Recharge: {selectedGate.limits?.delay??"—"} Turns</p>{selectedGate.status==="open"&&selectedGate.closeAfterTurn!=null&&<p>Scheduled Closure: Turn {selectedGate.closeAfterTurn}</p>}{selectedGate.status==="closed"&&!selectedGate.destroyed&&<p>Ready Turn: {selectedGate.readyTurn??1}</p>}<button type="button" onClick={()=>openShipSheet(selectedGate.id)}>Open Fixed Gate SCS</button></section>}
   {scs&&displayedSheet&&<ShipSystems key={observerSheetKey(displayedSheet)} {...(showingApparent?{ship:displayedSheet,turn:detail.game.turn,preview:true}:scsProps(displayedSheet))} onClose={closeScs} windowError={scsWindow.windowError} onOpenWindow={showingApparent?undefined:()=>{if(scsWindow.open(current.id,current.label))closeScs();}}/>}
   {detachedShips.map(({ship,root})=>createPortal(<ShipSystems key={observerSheetKey(ship)} {...scsProps(ship)} windowed onClose={()=>scsWindow.close(ship.id)} liveStatus={'Live · Turn '+detail.game.turn+' · '+(detail.phase?.label??detail.game.phase_id)+(lastBattleSync?' · Last Synced '+new Date(lastBattleSync).toLocaleTimeString():'')+' · Keep Battle Window Open'}/>,root,ship.id))}
  </>}
 </main>;
}
createRoot(document.getElementById('root')).render((new URLSearchParams(window.location.search).get('hyperspaceCalibration')==='1'||new URLSearchParams(window.location.search).get('mapCalibration')==='1')?<React.Suspense fallback={<p role="status">Loading Map Visual Editors…</p>}><HyperspaceCalibration/></React.Suspense>:<App/>);

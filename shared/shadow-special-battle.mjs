// Staged scenario adapters: not invoked by normal battle setup or phase routing.
// The caller must provide source-reviewed scenario configuration, never player flags.
import {hullProfile} from './hull-registry.mjs';
import {hasIntegratedPilot} from './shadow-stage1.mjs';
import {hasPrimordialShadow} from './shadow-primordial.mjs';
import {telepathCost,newTelepathState,effectivePsi,telepathSight,telepathAttack,telepathTargetEffects,telepathControl,updateTelepathLock} from './telepathic-attacks.mjs';
import {specialScenarioOptions,shadowTargetProfile,mergeTelepathEffects,beginPsiMovement,restorePsiMovement,cloudExposure,cloudShutdown,cloudResetHistories,autonomousFlightPlan} from './shadow-special-scenarios.mjs';
import {newFighterFlight,fighterFlightStatus} from './centauri-combat-data.mjs';
import {MAP_PRESETS,boardContains} from './battle-setup.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {scopedDice} from './dice.mjs';
const fail=m=>{throw new RangeError(m)};
const trial=u=>u.private_state.trial;
const units=s=>[...s.ships,...(s.fighterFlights??[])];
const unit=(s,id)=>units(s).find(u=>u.id===id);
const hull=u=>hullProfile(trial(u).libraryId);
const alive=(s,u)=>!!u&&(u.kind==='fighter-flight'?u.status==='deployed'&&fighterFlightStatus(u).activeCount>0:!u.withdrawn&&!effectiveCondition(trial(u),s.turn).shipDestroyed);
const record=(s,type,details)=>s.journal.push({turn:s.turn,phase:s.phase,type,...details});
function location(source,id){
 if(source.kind==='fighter-flight'){
  if(id!=='cockpit'||source.fighters.length!==1)fail('A reviewed individual fighter cockpit is required');
  const f=source.fighters[0];return {intact:!f.damage&&!f.destroyed,destroyed:!!f.destroyed,arcCentre:0,arcWidth:120};
 }
 const h=hull(source),sys=h.scs.systems.find(x=>x.id===id&&x.verified===true),track=trial(source).condition.damage.tracks[id];
 if(!sys||!track)fail('Verified physical telepath location required');
 let arcCentre={primary:0,forward:0,port:270,starboard:90,aft:180}[sys.section],arcWidth=120;
 if(sys.kind==='weapon'){
  const m=h.weaponMounts.find(x=>x.id===id);
  if(!m?.arc?.verified||!Number.isFinite(m.arc.start)||!Number.isFinite(m.arc.coverageDegrees))fail('Verified emplacement arc required');
  arcWidth=m.arc.coverageDegrees;arcCentre=(m.arc.start+arcWidth/2)%360;
 }
 if(!Number.isFinite(arcCentre)||arcWidth<=0||arcWidth>360)fail('Unsupported viewing arc');
 return {intact:track.marked===0,destroyed:track.marked>=sys.boxes,arcCentre,arcWidth};
}
export function initialiseShadowTelepaths(s,config,{scenarioAuthorised=false}={}){
 if(!scenarioAuthorised||!specialScenarioOptions(config?.rules).telepathy||s.shadowTelepaths)fail('Reviewed telepathy scenario required');
 const entries=config.telepaths??[],pilots=config.pilots??[];
 if(!Array.isArray(entries)||!Array.isArray(pilots)||new Set(entries.map(x=>x.unitId)).size!==entries.length||new Set(pilots.map(x=>x.unitId)).size!==pilots.length)fail('Unique reviewed telepath and pilot entries required');
 const states={},targets={},points={};
 for(const p of pilots){
  const u=s.ships.find(x=>x.id===p.unitId);
  if(!u||!hasIntegratedPilot(hull(u))||typeof p.compatible!=='boolean'||typeof p.nativeShadowCPU!=='boolean')fail('Reviewed Shadow pilot required');
  targets[u.id]=shadowTargetProfile({integratedPilot:true,primordial:hasPrimordialShadow(hull(u)),nativeShadowCPU:p.nativeShadowCPU,telepathyCompatible:p.compatible,pilotPsi:p.rating??0});
  points[u.owner_id]=(points[u.owner_id]??0)+(p.rating??0)*50;
 }
 for(const e of entries){
  const u=unit(s,e.unitId);
  if(!alive(s,u)||!['ordinary','vorlon'].includes(e.kind))fail('Invalid scenario telepath source');
  if(e.kind==='vorlon'&&(u.kind==='fighter-flight'?u.flightType!=='vorlon-assault-fighter-v2-2e-sf2'||u.telepath?.rating!==15:hull(u).faction!=='Vorlon Empire'))fail('Reviewed Vorlon pilot or purchased Assault Fighter required');
  if(!location(u,e.location).intact)fail('Telepath location must start intact');
  const cost=telepathCost(e.rating,{scenarioAuthorised:true,vorlon:e.kind==='vorlon'});
  states[u.id]=newTelepathState({rating:e.rating,kind:e.kind,location:e.location,unitKind:u.kind==='fighter-flight'?'fighter':'ship'});
  points[u.owner_id]=(points[u.owner_id]??0)+(e.kind==='vorlon'&&u.kind==='fighter-flight'?0:cost);
 }
 s.shadowTelepaths={states,targets,scenarioPoints:points,committedTurn:{}};
 return {scenarioPoints:{...points}};
}
export function shadowTelepathOptions(s,playerId,blockingHexes=[]){
 if(!s.shadowTelepaths||s.phase!=='telepathic_attacks')return [];
 const book=s.shadowTelepaths;
 return Object.entries(book.states).flatMap(([id,st])=>{
  const source=unit(s,id);
  if(!alive(s,source)||source.owner_id!==playerId||book.committedTurn[id]===s.turn||!['ready','locked','exhausted'].includes(st.status)||st.nextAttemptTurn>s.turn)return [];
  const loc=location(source,st.location);
  if(!loc.intact)return [];
  const targets=s.ships.filter(t=>alive(s,t)&&t.owner_id!==playerId&&(!st.lock||st.lock.targetId===t.id)).flatMap(t=>{
   const psi=effectivePsi(st,book.targets[t.id]);
   return psi>0&&telepathSight({source,target:t,effectiveRating:psi,arcCentre:loc.arcCentre,arcWidth:loc.arcWidth,blockingHexes})?[{targetId:t.id,label:t.label,psi,threshold:Math.max(0,psi-(st.lock?.heldTurns??0))}]:[];
  });
  return [{unitId:id,label:source.label,maintaining:!!st.lock,targets}];
 });
}
export function commitShadowTelepath(s,playerId,command,die,blockingHexes=[]){
 const o=shadowTelepathOptions(s,playerId,blockingHexes).find(x=>x.unitId===command.unitId);
 if(!o)fail('No eligible telepath');
 const book=s.shadowTelepaths,source=unit(s,o.unitId),st=book.states[o.unitId];
 if(command.targetId==null){
  book.states[o.unitId]=st.lock?{...st,status:'exhausted',nextAttemptTurn:s.turn+2+st.lock.heldTurns,lock:null,lastRelease:null}:st;
  book.committedTurn[o.unitId]=s.turn;record(s,'shadow_telepath_held',{unitId:o.unitId});return;
 }
 if(!o.targets.some(x=>x.targetId===command.targetId))fail('Target unavailable');
 const target=unit(s,command.targetId),loc=location(source,st.location),roll=scopedDice(die,{actorId:playerId,unitId:source.id,label:'Telepathic Attack'})(20);
 const result=telepathAttack({state:st,source,target,targetProfile:book.targets[target.id],turn:s.turn,phase:s.phase,actorId:playerId,scenarioAuthorised:true,blockingHexes,arcCentre:loc.arcCentre,arcWidth:loc.arcWidth,roll});
 book.states[o.unitId]=result.state;book.committedTurn[o.unitId]=s.turn;
 record(s,'shadow_telepath_attack',{unitId:o.unitId,targetId:target.id,location:st.location,...result.result});
 refreshShadowTelepathy(s,blockingHexes);
}
export function refreshShadowTelepathy(s,blockingHexes=[]){
 const book=s.shadowTelepaths;if(!book)return;
 for(const [id,st] of Object.entries(book.states)){
  const source=unit(s,id);if(!source||['disabled','killed','relocating'].includes(st.status))continue;
  const loc=location(source,st.location),target=st.lock?unit(s,st.lock.targetId):null;
  const n=updateTelepathLock({state:st,source,target,turn:s.turn,blockingHexes,arcCentre:loc.arcCentre,arcWidth:loc.arcWidth,locationDamaged:!loc.intact,locationDestroyed:loc.destroyed||!alive(s,source)});
  book.states[id]=n;if(n.status!==st.status&&n.lastRelease)record(s,'shadow_telepath_released',{unitId:id,...n.lastRelease});
 }
 for(const u of s.ships){
  const t=trial(u),e=mergeTelepathEffects(Object.values(book.states).map(st=>telepathTargetEffects(st,u.id,s.turn)));
  t.condition.damage.shadowTelepathy={turn:s.turn,...e};
  const control=telepathControl(book.states[u.id],s.turn);t.shadowTelepathControl=control.autonomous?{turn:s.turn,...control}:null;
 }
 for(const f of s.fighterFlights??[]){
  const e=s.ships.find(u=>u.id===f.carrierId)?.private_state?.trial?.condition?.damage?.shadowTelepathy;
  f.shadowPsiInitiativePenalty=e?.turn===s.turn?e.fighterInitiativePenalty:0;
 }
}
export function startShadowPsiMovement(s){
 if(!s.shadowTelepaths)return;
 for(const u of s.ships){
  const t=trial(u),e=t.condition.damage.shadowTelepathy;if(!alive(s,u)||e?.turn!==s.turn||!e.speedLoss||t.shadowPsiMovement?.turn===s.turn)continue;
  const l=beginPsiMovement(u.speed,e,s.turn);t.shadowPsiMovement=l;u.speed=l.speed;
 }
}
export function finishShadowPsiMovement(s){
 if(!s.shadowTelepaths)return;
 for(const u of s.ships){
  const t=trial(u),l=t.shadowPsiMovement;
  if(l?.turn===s.turn&&!l.restored){const r=restorePsiMovement(u.speed,l,s.turn);u.speed=r.speed;t.shadowPsiMovement=r.ledger;if(t.movement?.state)t.movement.state.speed=u.speed;}
  delete t.shadowTelepathControl;
 }
}
export function stageCloudExposure(s,u,{inside,selectedMountIds,scenarioAuthorised=false}){
 if(!scenarioAuthorised||!u?.private_state?.trial||s.phase!=='power')fail('Reviewed start-of-turn cloud scenario required');
 const t=trial(u),h=hull(u),previous=t.shadowCloud;
 const exposure=cloudExposure(previous?.exposure,{turn:s.turn,inside});
 if(previous?.exposure?.turn===s.turn)fail('Cloud exposure already committed');
 const mounts=h.weaponMounts.map(m=>({id:m.id,powerRequired:h.weapons.find(w=>w.id===m.weaponId)?.powerRequired}));
 const shutdown=cloudShutdown({exposure,mounts,selected:selectedMountIds,previousDisabled:previous?.disabled??[]});
 t.weaponReadiness=cloudResetHistories(t.weaponReadiness,shutdown);t.shadowCloud={exposure,...shutdown};
 record(s,'shadow_energy_cloud_exposure',{shipId:u.id,...t.shadowCloud});return {lostPower:shutdown.lostPower,drainJumpDrive:exposure.inside};
}
export function stageAutonomousShadowFlights(s,entries,{scenarioAuthorised=false,ownerIds=s.ships.map(u=>u.owner_id)}={}){
 if(!scenarioAuthorised||!s.operations||s.turn!==1||s.phase!=='power'||!Array.isArray(entries)||s.shadowAutonomousDeployment)fail('Reviewed autonomous scenario setup required');
 const owners=new Set(ownerIds),ids=new Set(units(s).map(u=>u.id)),map=MAP_PRESETS[s.mapPreset]??MAP_PRESETS.standard,points={},flights=[];
 for(const entry of entries){
  const p=autonomousFlightPlan({...entry,scenarioAuthorised:true,turn:s.turn});
  if(!owners.has(p.owner_id)||ids.has(p.id)||!boardContains(map,p))fail('Invalid autonomous owner, identity or map position');ids.add(p.id);
  const f=newFighterFlight(p.flightType,p.count);
  flights.push({...f,...p,scenarioDeployed:true,label:'Autonomous Shadow Medium Fighters '+(flights.length+1),motionFacing:p.facing,weaponHistory:{},lastWeaponTurn:0,movement:null});
  points[p.owner_id]=(points[p.owner_id]??0)+p.combatPoints;
 }
 s.fighterFlights??=[];s.fighterFlights.push(...flights);s.shadowAutonomousDeployment={points,flightIds:flights.map(f=>f.id)};
 return {points,flightIds:flights.map(f=>f.id)};
}

import {npcAttackAllowed} from './battle-ai-scenario.mjs';
// Stage 10A ship telepathy adapters. The scenario owner must explicitly agree
// to telepathy before battle; ordinary games never create a telepath registry.
import {hullProfile} from './hull-registry.mjs';
import {hasIntegratedPilot} from './shadow-stage1.mjs';
import {hasPrimordialShadow} from './shadow-primordial.mjs';
import {telepathCost,newTelepathState,effectivePsi,telepathSight,telepathAttack,telepathTargetEffects,telepathControl,updateTelepathLock} from './telepathic-attacks.mjs';
import {specialScenarioOptions,shadowTargetProfile,mergeTelepathEffects,beginPsiMovement,restorePsiMovement,telepathRelocation,finishTelepathRelocation,cloudExposure,cloudShutdown,cloudResetHistories,autonomousFlightPlan} from './shadow-special-scenarios.mjs';
import {newFighterFlight,fighterFlightStatus,fighterFlightData} from './centauri-combat-data.mjs';
import {MAP_PRESETS,boardContains} from './battle-setup.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {scopedDice} from './dice.mjs';
import {terrainBlockingHexes} from './terrain-physical.mjs';
import {enormousBlockingHexes} from './weapon-targeting.mjs';
const fail=m=>{throw new RangeError(m)};
const trial=u=>u.private_state.trial;
const units=s=>[...s.ships,...(s.fighterFlights??[])];
const unit=(s,id)=>units(s).find(u=>u.id===id);
const hull=u=>hullProfile(trial(u).libraryId);
// Stable purchased-person identifier follows the actual airframe across launch, recovery and regrouping.
const fighterSource=(s,id)=>{const fs=(s.fighterFlights??[]).filter(f=>f.fighters.some(x=>x.shadowTelepathId===id));return fs.find(f=>f.status==='deployed')??fs.find(f=>f.status==='aboard')??fs[0];};
const telepathSource=(s,id)=>unit(s,id)??fighterSource(s,id);
function telepathLocation(u,st,id){
 if(!st.purchasedFighter)return location(u,st.location);
 const f=u?.fighters.find(x=>x.shadowTelepathId===id),d=u?fighterFlightData(u.flightType):null;
 const destroyed=!f||f.destroyed||f.pilot==='killed'||f.damage>=d.structureBoxes||['destroyed','escaped'].includes(u.status);
 return {intact:!destroyed&&!f.damage&&!f.droppedOut&&f.pilot!=='injured'&&(st.location!=='navigator'||!f.navigatorDisabled&&!u.flightCriticals?.specialLost),destroyed,arcCentre:st.location==='navigator'?180:0,arcWidth:120,section:'cockpit'};
}
function addFighterTelepaths(s,config,states,points){
 for(const e of config.fighterTelepaths??[]){
  const carrier=s.ships.find(u=>u.id===e.carrierId),f=(s.fighterFlights??[]).filter(u=>u.carrierId===e.carrierId&&u.flightType===e.flightType)[e.flightNumber-1],craft=f?.fighters.find(x=>x.slot===e.slot);
  if(!carrier||!f||!craft||f.status!=='aboard'||craft.shadowTelepathId)fail('Telepath requires a purchased fighter slot');
  const d=fighterFlightData(f.flightType),vorlon=d.faction==='Vorlon Empire';
  if(d.faction==='Shadows'||vorlon&&(f.flightType!=='vorlon-assault-fighter-v2-2e-sf2'||trial(carrier).firstOneEra!=='primordial'||f.fighters.length!==1||e.kind!=='vorlon')||!vorlon&&e.kind!=='ordinary')fail('Only Primordial individual Vorlon Assault Fighters may purchase Vorlon telepaths; ordinary fighters use ordinary telepaths');
  if(e.location==='navigator'&&(!craft.navigator||craft.navigatorDisabled||vorlon))fail('A purchased active navigator seat is required');
  const id='fighter-telepath:'+JSON.stringify([e.carrierId,e.flightType,e.flightNumber,e.slot]);
  craft.shadowTelepathId=id;states[id]=newTelepathState({rating:e.rating,kind:e.kind,location:e.location,unitKind:'fighter',purchasedFighter:true,ownerId:f.owner_id});
  points[f.owner_id]=(points[f.owner_id]??0)+telepathCost(e.rating,{scenarioAuthorised:true,vorlon});
 }
}
const alive=(s,u)=>!!u&&(u.kind==='fighter-flight'?u.status==='deployed'&&fighterFlightStatus(u).activeCount>0:!u.withdrawn&&!u.escaped&&!u.planetCrackerRemoved&&!effectiveCondition(trial(u),s.turn).shipDestroyed);
const record=(s,type,details)=>s.journal.push({turn:s.turn,phase:s.phase,type,...details});
export const shadowTelepathyBlockingHexes=s=>[...terrainBlockingHexes(s.scenario),...enormousBlockingHexes(s.ships)];
const sightUnit=(s,u)=>u?{...u,sameHexPrevious:s.approaches?.[u.id]??{}}:null;
export const telepathyContext=({operations=true,privateFleets=false,environment='normal-space',terrainType='clear-space',hazards=[],planetCracker=false,dimensional=false}={})=>operations===true&&!privateFleets&&environment==='normal-space'&&terrainType==='clear-space'&&Array.isArray(hazards)&&!hazards.length&&!planetCracker&&!dimensional;
export function validateTelepathyScenario(config){
 if(config===undefined)return null;
 if(!config||typeof config!=='object'||Array.isArray(config)||config.agreed!==true||Object.keys(config).some(k=>!['agreed','telepaths','pilots','fighterTelepaths'].includes(k))||!Array.isArray(config.telepaths)||!Array.isArray(config.fighterTelepaths??[])||!(config.telepaths.length+(config.fighterTelepaths??[]).length)||!Array.isArray(config.pilots)||!config.pilots.length||config.telepaths.length>34||config.pilots.length>34)fail('An agreed scenario with telepaths and reviewed Shadow pilots is required');
 for(const e of config.telepaths){if(!e||typeof e.unitId!=='string'||typeof e.location!=='string'||!['ordinary','vorlon'].includes(e.kind)||Object.keys(e).some(k=>!['unitId','location','kind','rating'].includes(k)))fail('Invalid scenario telepath');telepathCost(e.rating,{scenarioAuthorised:true,vorlon:e.kind==='vorlon'});}
 for(const e of config.fighterTelepaths??[]){if(!e||Object.keys(e).some(k=>!['carrierId','flightType','flightNumber','slot','kind','rating','location'].includes(k))||typeof e.carrierId!=='string'||typeof e.flightType!=='string'||!Number.isSafeInteger(e.flightNumber)||e.flightNumber<1||!Number.isSafeInteger(e.slot)||e.slot<1||e.slot>6||!['cockpit','navigator'].includes(e.location)||!['ordinary','vorlon'].includes(e.kind))fail('Invalid fighter telepath purchase');telepathCost(e.rating,{scenarioAuthorised:true,vorlon:e.kind==='vorlon'});}
 if((config.fighterTelepaths??[]).length>68)fail('Maximum 68 fighter telepaths per scenario');
 for(const p of config.pilots){if(!p||typeof p.unitId!=='string'||typeof p.compatible!=='boolean'||typeof p.nativeShadowCPU!=='boolean'||!Number.isInteger(p.rating)||p.rating<0||p.rating>12||p.nativeShadowCPU&&(p.compatible||p.rating)||!p.compatible&&p.rating||Object.keys(p).some(k=>!['unitId','compatible','nativeShadowCPU','rating'].includes(k)))fail('Invalid scenario pilot compatibility or psi rating');}
 if(new Set(config.telepaths.map(x=>x.unitId)).size!==config.telepaths.length||new Set(config.pilots.map(x=>x.unitId)).size!==config.pilots.length)fail('Only one reviewed telepath and pilot entry per ship');
 return {rules:{telepathy:true},telepaths:structuredClone(config.telepaths),pilots:structuredClone(config.pilots),fighterTelepaths:structuredClone(config.fighterTelepaths??[])};
}
function location(source,id){
 if(source.kind==='fighter-flight'){
  if(id!=='cockpit'||source.fighters.length!==1)fail('A reviewed individual fighter cockpit is required');
  const f=source.fighters[0];return {intact:!f.damage&&!f.destroyed,destroyed:!!f.destroyed,arcCentre:0,arcWidth:120,section:'cockpit'};
 }
 const h=hull(source),sys=h.scs.systems.find(x=>x.id===id&&x.verified===true),track=trial(source).condition.damage.tracks[id];
 if(!sys||!track||sys.kind==='structure')fail('Verified physical telepath location required');
 let arcCentre={primary:0,forward:0,port:270,starboard:90,aft:180}[sys.section],arcWidth=120,arc=null;
 if(sys.kind==='weapon'){
  const m=h.weaponMounts.find(x=>x.id===id);
  if(!m?.arc?.verified||!Number.isFinite(m.arc.start)||!Number.isFinite(m.arc.coverageDegrees))fail('Verified emplacement arc required');
  arc=m.arc;arcWidth=m.arc.coverageDegrees;arcCentre=(m.arc.start+arcWidth/2)%360;
 }
 if(!Number.isFinite(arcCentre)||arcWidth<=0||arcWidth>360)fail('Unsupported viewing arc');
 return {intact:track.marked===0,destroyed:track.marked>=sys.boxes,arcCentre,arcWidth,arc,section:sys.section};
}
export function initialiseShadowTelepaths(s,config,{scenarioAuthorised=false}={}){
 if(!scenarioAuthorised||!specialScenarioOptions(config?.rules).telepathy||s.shadowTelepaths)fail('Reviewed telepathy scenario required');
 const entries=config.telepaths??[],pilots=config.pilots??[];
 if(!Array.isArray(entries)||!Array.isArray(pilots)||new Set(entries.map(x=>x.unitId)).size!==entries.length||new Set(pilots.map(x=>x.unitId)).size!==pilots.length)fail('Unique reviewed telepath and pilot entries required');
 const states={},targets={},points={};
 for(const p of pilots){
  const u=s.ships.find(x=>x.id===p.unitId);
  if(!u||!hasIntegratedPilot(hull(u))||typeof p.compatible!=='boolean'||typeof p.nativeShadowCPU!=='boolean'||hasPrimordialShadow(hull(u))&&p.compatible)fail('Reviewed Shadow pilot required; native Primordial pilots are immune');
  targets[u.id]=shadowTargetProfile({integratedPilot:true,primordial:hasPrimordialShadow(hull(u)),nativeShadowCPU:p.nativeShadowCPU,telepathyCompatible:p.compatible,pilotPsi:p.rating??0});
  points[u.owner_id]=(points[u.owner_id]??0)+(p.rating??0)*50;
 }
 for(const e of entries){
  const u=unit(s,e.unitId);
  if(!alive(s,u)||!['ordinary','vorlon'].includes(e.kind))fail('Invalid scenario telepath source');
  if(u.kind!=='fighter-flight'&&hull(u).faction==='Vorlon Empire'&&e.kind!=='vorlon')fail('A Vorlon ship telepath uses the P15 rules');
  if(e.kind==='vorlon'&&(u.kind==='fighter-flight'?u.flightType!=='vorlon-assault-fighter-v2-2e-sf2'||u.telepath?.rating!==15:hull(u).faction!=='Vorlon Empire'))fail('Reviewed Vorlon pilot or purchased Assault Fighter required');
  if(!location(u,e.location).intact)fail('Telepath location must start intact');
  const cost=telepathCost(e.rating,{scenarioAuthorised:true,vorlon:e.kind==='vorlon'});
  states[u.id]=newTelepathState({rating:e.rating,kind:e.kind,location:e.location,unitKind:u.kind==='fighter-flight'?'fighter':'ship'});
  points[u.owner_id]=(points[u.owner_id]??0)+(e.kind==='vorlon'&&u.kind==='fighter-flight'?0:cost);
 }
 addFighterTelepaths(s,config,states,points);
 s.shadowTelepaths={states,targets,scenarioPoints:points,committedTurn:{}};
 return {scenarioPoints:{...points}};
}
export function shadowTelepathOptions(s,playerId,blockingHexes=shadowTelepathyBlockingHexes(s)){
 if(!s.shadowTelepaths||s.phase!=='telepathic_attacks')return [];
 const book=s.shadowTelepaths;
 return Object.entries(book.states).flatMap(([id,st])=>{
  const source=telepathSource(s,id);
  if(!alive(s,source)||source.owner_id!==playerId||book.committedTurn[id]===s.turn||!['ready','locked','exhausted'].includes(st.status)||st.relocation)return [];
  const loc=telepathLocation(source,st,id);
  if(!loc.intact)return [];
  const targets=s.ships.filter(t=>st.nextAttemptTurn<=s.turn&&alive(s,t)&&t.owner_id!==playerId&&npcAttackAllowed(s,playerId,t.owner_id)&&(!st.lock||st.lock.targetId===t.id)).flatMap(t=>{
   const psi=effectivePsi(st,book.targets[t.id]);
   return psi>0&&telepathSight({source:sightUnit(s,source),target:t,effectiveRating:psi,...loc,blockingHexes})?[{targetId:t.id,label:t.label,psi,threshold:Math.max(0,psi-(st.lock?.heldTurns??0))}]:[];
  });
  const relocations=st.kind==='ordinary'&&st.unitKind==='ship'&&!st.lock?hull(source).scs.systems.flatMap(sys=>{if(sys.id===st.location||!sys.verified)return [];try{const dest=location(source,sys.id);return dest.intact?[{id:sys.id,label:sys.label??sys.id,turns:dest.section===loc.section?1:2}]:[];}catch{return [];}}):[];
  return targets.length||relocations.length||st.lock?[{unitId:id,label:source.label+(st.purchasedFighter?' · Fighter '+source.fighters.find(x=>x.shadowTelepathId===id).slot:''),maintaining:!!st.lock,targets,relocations}]:[];
 });
}
export function shadowTelepathActors(s){return [...new Set(Object.keys(s.shadowTelepaths?.states??{}).map(id=>telepathSource(s,id)?.owner_id).filter(Boolean))].filter(id=>shadowTelepathOptions(s,id).length);}
export function commitShadowTelepath(s,playerId,command,die,blockingHexes=shadowTelepathyBlockingHexes(s)){
 const o=shadowTelepathOptions(s,playerId,blockingHexes).find(x=>x.unitId===command.unitId);
 if(!o)fail('No eligible telepath');
 const book=s.shadowTelepaths,source=telepathSource(s,o.unitId),st=book.states[o.unitId];
 if(command.relocateTo!==undefined){
  if(command.targetId!=null||!o.relocations.some(x=>x.id===command.relocateTo))fail('Choose a legal relocation instead of an attack');
  const from={id:st.location,...location(source,st.location)},to={id:command.relocateTo,...location(source,command.relocateTo)};
  book.states[o.unitId]=telepathRelocation(st,{turn:s.turn,from,to});book.committedTurn[o.unitId]=s.turn;return;
 }
 if(command.targetId==null){
  book.states[o.unitId]=st.lock?{...st,status:'exhausted',nextAttemptTurn:s.turn+2+st.lock.heldTurns,lock:null,lastRelease:null}:st;
  book.committedTurn[o.unitId]=s.turn;refreshShadowTelepathy(s,blockingHexes);return;
 }
 if(!o.targets.some(x=>x.targetId===command.targetId))fail('Target unavailable');
 const target=unit(s,command.targetId),loc=telepathLocation(source,st,o.unitId),roll=scopedDice(die,{actorId:playerId,unitId:source.id,label:'Telepathic Attack'})(20);
 const result=telepathAttack({state:st,source:sightUnit(s,source),target,targetProfile:book.targets[target.id],turn:s.turn,phase:s.phase,actorId:playerId,scenarioAuthorised:true,blockingHexes,...loc,roll});
 book.states[o.unitId]=result.state;book.committedTurn[o.unitId]=s.turn;
 record(s,'shadow_telepath_attack',{unitId:source.id,...(st.purchasedFighter?{fighterSlot:source.fighters.find(x=>x.shadowTelepathId===o.unitId).slot}:{}),targetId:target.id,location:st.location,...result.result});
 refreshShadowTelepathy(s,blockingHexes);
}
export function refreshShadowTelepathy(s,blockingHexes=shadowTelepathyBlockingHexes(s)){
 const book=s.shadowTelepaths;if(!book)return;
 for(const [id,original] of Object.entries(book.states)){
  let st=original;const source=telepathSource(s,id);if(['disabled','killed'].includes(st.status))continue;
  if(!source){if(st.purchasedFighter)book.states[id]=updateTelepathLock({state:st,turn:s.turn,locationDestroyed:true});continue;}
  if(st.relocation&&s.turn>=st.relocation.availableTurn){const dest=location(source,st.relocation.to);st=finishTelepathRelocation(st,s.turn,{locationIntact:dest.intact,locationDestroyed:dest.destroyed||!alive(s,source)});book.states[id]=st;if(['disabled','killed'].includes(st.status))continue;}
  const loc=telepathLocation(source,st,id),candidate=st.lock?unit(s,st.lock.targetId):null,target=alive(s,candidate)?candidate:null;
  if(st.relocation&&loc.intact&&alive(s,source))continue;
  const inHangar=st.purchasedFighter&&source.status==='aboard';
  const n=updateTelepathLock({state:st,source:inHangar?null:sightUnit(s,source),target,turn:s.turn,blockingHexes,...loc,locationDamaged:!loc.intact,locationDestroyed:loc.destroyed||!inHangar&&!alive(s,source)});
  book.states[id]=n;if(n.status!==st.status&&n.lastRelease)record(s,'shadow_telepath_released',{unitId:id,...n.lastRelease});
 }
 for(const u of s.ships){
  const t=trial(u),e=mergeTelepathEffects(Object.values(book.states).map(st=>telepathTargetEffects(st,u.id,s.turn)));
  t.condition.damage.shadowTelepathy={turn:s.turn,...e};
  const control=telepathControl(book.states[u.id],s.turn);t.shadowTelepathControl=control.autonomous?{turn:s.turn,...control}:null;
 }
 for(const f of s.fighterFlights??[]){
  const controlled=f.fighters.some(x=>telepathControl(book.states[x.shadowTelepathId],s.turn).straightLineOnly)||telepathControl(book.states[f.id],s.turn).straightLineOnly;
  if(controlled)f.shadowTelepathControl={turn:s.turn,straightLineOnly:true};else delete f.shadowTelepathControl;
  const e=s.ships.find(u=>u.id===f.carrierId)?.private_state?.trial?.condition?.damage?.shadowTelepathy;
  f.shadowPsiInitiativePenalty=e?.turn===s.turn?e.fighterInitiativePenalty:0;
 }
}
export function applyShadowPsiInitiative(s){
 if(!s.shadowTelepaths)return false;let changed=false;
 for(const f of s.fighterFlights??[]){if(f.initiative?.turn!==s.turn)continue;const n=-(f.shadowPsiInitiativePenalty??0),old=f.initiative.modifiers?.shadowPsi??0;if(n===old)continue;f.initiative.modifiers={...f.initiative.modifiers,shadowPsi:n};f.initiative.total+=n-old;changed=true;}
 return changed;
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

import {assertDarganPrivateAcceptance} from './helpers/dargan-private-acceptance.mjs';
import {isOrbitalSatellite} from '../shared/orbital-satellite.mjs';
import {acceptanceEvidence} from '../shared/ship-activation-registry.mjs';
import {damageSystemCandidates} from '../shared/vorchan-damage.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {resolveShipCritical,criticalChecksForShip} from '../shared/ship-condition.mjs';
import {defenceRange} from '../shared/advanced-defences.mjs';
import {interceptModifiers} from '../shared/weapon-interception.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {BUILTIN_SHIP_CATALOG,getBuiltinShip} from '../shared/ship-catalog.mjs';
import {validateFleet} from '../shared/fleet-setup.mjs';
import {asturiasTestYear} from '../shared/asturias-deployment.mjs';
import {createBattle,executeBattle,battleView,requiredActors} from '../shared/automated-battle.mjs';
import {runPassiveActions} from '../shared/battle-passive.mjs';
import {activeShuttles,activeFighterFlights,shuttleCombatUnit} from '../shared/vorchan-operations.mjs';
import {validateFireDeclaration} from '../shared/fire-orders.mjs';
import {weaponReadiness} from '../shared/weapon-readiness.mjs';
import {variableRate} from '../shared/weapon-rate-of-fire.mjs';
import {ballisticProfile} from '../shared/ballistic-battle.mjs';
import {defensiveOnly} from '../shared/interception-policy.mjs';
import {NIAL_FLIGHT_DATA} from '../shared/fighter-catalog.mjs';
import {fighterShipPreview} from '../shared/fighter-ship-combat.mjs';
import {combatFlyerTargeting} from '../shared/flyer-fire.mjs';
import {jammerBlocksLink} from '../shared/advanced-defences.mjs';
import {vorchanTargetingPreview,resolveToHit} from '../shared/weapon-targeting.mjs';

const playable=BUILTIN_SHIP_CATALOG.filter(h=>h.selectable&&h.automaticCombatReady&&!h.scenarioOnly);
const players=[{user_id:'p1'},{user_id:'p2'}];
const units=s=>[...s.ships,...activeShuttles(s).map(shuttleCombatUnit),...activeFighterFlights(s)].map(x=>({...x,sameHexPrevious:s.approaches?.[x.id]??{}}));
const roundTrip=s=>JSON.parse(JSON.stringify(s));
function legalDefault(s,actor,view){
 let command;
 runPassiveActions({...s,passivePlayerId:actor},undefined,{
  requiredActors:x=>command?[]:requiredActors(x),attackShips:units,
  ccewEligible:x=>x.ships.filter(ship=>view.closeCombatOptions.some(o=>o.shipId===ship.id)),
  executeCommand:(x,who,action)=>{command=action;return {...x,journal:[]};}
 });
 assert.ok(command,'No default action for '+s.phase);
 return command;
}
function legalShot(s,ship,target,h){
 for(const mount of h.weaponMounts){
  const weapon=h.weapons.find(w=>w.id===mount.weaponId);
  if(!weapon||ballisticProfile(weapon.id)||defensiveOnly(weapon))continue;
  for(const mode of weapon.modes.filter(m=>!['Defensive','Sustained','Piercing'].includes(m))){
   for(const rate of variableRate(weapon)?[...new Set(weapon.firingOptions.map(o=>o.turns))].sort((a,b)=>a-b):[null]){
    const shot={shipId:ship.id,targetId:target.id,mountId:mount.id,gun:1,role:'offensive',mode,order:1,...(rate===null?{}:{rateOfFireTurns:rate})};
    if(!weaponReadiness({mountId:mount.id,turn:s.turn,trial:ship.private_state.trial,gun:1,mode,rateOfFireTurns:rate}).ready)continue;
    try{validateFireDeclaration({playerId:ship.owner_id,ships:units(s),fire:{shots:[shot]},turn:s.turn,ewSnapshot:s.ewSnapshot,elintDisruptions:s.elintDisruptions});}
    catch(error){if(error instanceof RangeError)continue;throw error;}
    return shot;
   }
  }
 }
 return null;
}
test('Universal complete battle inventory is nonempty',()=>assert.ok(playable.length>0));
// Staged candidate uses the real engine directly, without bypassing the production fleet activation gate.
const candidate=BUILTIN_SHIP_CATALOG.find(h=>h.id==='centauri-altaron-v2-2e-v4');
const stagedHistorical=BUILTIN_SHIP_CATALOG.filter(h=>h.servicePeriod&&['centauri-accelerator-primus-v1-2e-s5','centauri-kendari-upgraded-v2-2e-sf2'].some(id=>h.id===id||h.historicalRefitOf===id)&&!playable.includes(h));
const stagedCommand=BUILTIN_SHIP_CATALOG.filter(h=>['centauri-emperors-transport-v2-2e-sf','centauri-primus-maximus-v2-2e-v4'].includes(h.id)&&!playable.includes(h));
const stagedMinbari=BUILTIN_SHIP_CATALOG.filter(h=>['minbari-sharlin-v3-2e-sf','minbari-tinashi-v3-2e-sf','minbari-letann-v2-2e-sf2','minbari-shantavi-v2-2e-sf','minbari-morshin-v2-2e-sf','minbari-leshath-v2-2e-sf','minbari-tigara-v2-2e-sf',"minbari-ashinta-v2-2e-sf","minbari-grey-sharlin-v2-2e-sf","minbari-neshatan-v2-2e-sf","minbari-sharaal-v2-2e-sf","minbari-rolentha-v2-2e-sf2","minbari-tradana-v1-2e-s3","minbari-tigarin-v4-2e-v4","minbari-trolata-v4-2e-v4"].includes(h.id)&&!playable.includes(h));
const requestedId=process.env.ACCEPTANCE_HULL_ID;
const requestedHull=requestedId?BUILTIN_SHIP_CATALOG.find(h=>h.id===requestedId):null;
if(requestedId)assert.ok(requestedHull,'Unknown requested acceptance hull '+requestedId);
const acceptanceHulls=[...new Map([...playable,...(candidate&&!playable.includes(candidate)?[candidate]:[]),...stagedHistorical,...stagedCommand,...stagedMinbari,...(requestedHull?[requestedHull]:[])].map(h=>[h.id,h])).values()];
for(const h of acceptanceHulls)test((h.chameleonSensors?'Complete private automatic turn and revelation: ':'Complete guided battle acceptance: ')+h.id,t=>{
 if(h.scenarioOnly){assert.fail('This hull requires explicit scenario acceptance; ordinary guided acceptance does not apply. See planet-killer-registration.test.mjs for Stage 3 registration.');}
 if(h.chameleonSensors){t.diagnostic(JSON.stringify(assertDarganPrivateAcceptance(h.id)));return;}
 // Single hull against a non-unique cruiser. The enemy withdraws by legal
 // normal movement on turn three; no state, phase or winner is injected.
 const opponent=playable.find(x=>x.name==='Primus Battlecruiser')??playable.find(x=>x.id.startsWith('centauri-primus-v')&&!x.uniqueVessel)??playable.find(x=>!x.uniqueVessel&&x.id!==h.id);
 assert.ok(opponent&&!opponent.uniqueVessel);
 const requested=[
  {ownerId:'p1',catalogId:h.id,q:14,r:13,facing:0,speed:0,fighterFlights:{},...(asturiasTestYear(h.id)!==undefined?{asturiasScenarioYear:asturiasTestYear(h.id)}:{}),...(isOrbitalSatellite(h)?{satelliteControl:'planetary'}:{})},
  {ownerId:'p2',catalogId:opponent.id,q:17,r:10,facing:0,speed:1,fighterFlights:{}}
 ];
 const staged=!h.selectable||!h.automaticCombatReady;
 if(staged)assert.throws(()=>validateFleet(requested,players,'standard','free'),/verified ship/);
 const entries=staged?requested:validateFleet(requested,players,'standard','free');
 const rows=entries.map((e,i)=>{
  const hull=getBuiltinShip(e.catalogId);
  return {id:i?'enemy':'subject',owner_id:e.ownerId,label:hull.name,q:e.q,r:e.r,facing:e.facing,speed:e.speed,private_state:{trial:{libraryId:hull.id,shipDataRevision:hull.dataRevision,fighterFlights:e.fighterFlights,...(e.satelliteControl?{satelliteControl:e.satelliteControl}:{}),...(e.asturiasScenarioYear!==undefined?{asturiasScenarioYear:e.asturiasScenarioYear}:{}),...(e.combatFlyers!=null?{combatFlyers:e.combatFlyers}:{})}}};
 });
 let s=createBattle(rows,players,'standard',{operations:true,combatFlow:'guided',initialDie:()=>2});
 const phases=new Set(),events=new Set();let steps=0,shots=0,assaultShots=0,missileShots=0;
 const die=(sides,context)=>{
  const r=s.resolution,p=r?.flashPending;
  if(sides===20&&r?.stage==='flash_roll'&&p?.chart){const target=s.fireSnapshot.find(x=>x.id===p.targetId),profile=hullProfile(target.public_state.libraryId),damage=r.states[p.targetId];const row=profile.hitCharts[p.chart].find(([, ,token])=>token!=='primary'&&damageSystemCandidates(token,p.chart,profile.id).some(id=>damage.tracks[id]?.marked<profile.scs.systems.find(x=>x.id===id)?.boxes));if(row)return row[0];}
  return sides===20&&context?.label?.includes('Initiative')?(context.actorId==='p2'?12:8):sides===20?1:Math.min(sides,2);
 };
 while(s.status==='active'&&steps++<1500){
  const actor=requiredActors(s)[0];assert.ok(actor,'No required actor');
  const view=battleView(s,actor),other=actor==='p1'?'p2':'p1';
  assert.ok(view.needsAction);
  assert.ok(view.ships.filter(x=>x.owner_id===other).every(x=>x.private_state===undefined),'Opponent private state exposed');
  if(s.phase==='fire_commit')assert.ok(view.declarations.every(d=>d.playerId===actor),'Opponent fire declaration exposed');
  phases.add(s.phase);
  const action=legalDefault(s,actor,view);
  if(actor==='p1'&&action.type==='ballistic-launch'&&s.turn===1&&h.id==='narn-dagkur-v1-2e-s9'){
   const rack=view.ballisticOptions.find(o=>o.shipId==='subject'&&o.magazineRemaining===20&&o.targets.some(t=>t.id==='enemy'));
   assert.ok(rack,'Dagkur must launch an actual missile');action.orders=[{mountId:rack.mountId,salvos:[{targetId:'enemy',mode:'normal',count:1}]}];missileShots++;
  }
  if(actor==='p1'&&action.type==='fire'&&s.turn===1){
   const shot=legalShot(s,s.ships.find(x=>x.id==='subject'),s.ships.find(x=>x.id==='enemy'),getBuiltinShip(h.id));
   if(shot){action.fire.shots=[shot];shots++;if(shot.mountId.startsWith('assault_'))assaultShots++;}
  }
  try{s=executeBattle(roundTrip(s),actor,action,die);}
  catch(error){throw Error(h.id+' turn '+s.turn+' '+s.phase+' '+JSON.stringify(action),{cause:error});}
  for(const e of s.journal)events.add(e.type);
 }
 assert.equal(s.status,'finished','Battle did not terminate within bound');
 assert.equal(s.winner,'p1');assert.ok(events.has('battle_finished'),'Missing authoritative victory record');
 for(const phase of ['power','initiative','ew_commit','movement','fire_commit'])assert.ok(phases.has(phase),'Missing phase '+phase);
 assert.ok(s.turn>=2,'No complete turn before victory');
 if(shots)assert.ok(events.has('weapons_fired'),'Declared shot did not resolve');
 if(isOrbitalSatellite(h)||h.id===requestedId||acceptanceEvidence.records[h.id]?.approvalMode==='consolidated-merge-gate'||h.servicePeriod||h.faction==='Minbari'||stagedMinbari.includes(h)||['centauri-emperors-transport-v2-2e-sf','centauri-primus-maximus-v2-2e-v4'].includes(h.id))assert.ok(shots+missileShots>0,'Staged candidate must fire a legal shot');
 if(h.id==='narn-dagkur-v1-2e-s9'){assert.ok(missileShots>0);assert.ok(events.has('ballistic_damage_resolved'),'Dagkur missile must resolve');}
 if(h.id===candidate?.id)assert.ok(assaultShots>0,'Altaron acceptance must resolve an actual Assault Laser shot');
 t.diagnostic(JSON.stringify({hull:h.id,turn:s.turn,steps,shots,phases:[...phases],result:'complete'}));
});

for(const directOEW of [false,true])test('Sharlin versus Tinashi: five persisted guided turns, real launch, EP dropout and two-shot sustained cycle'+(directOEW?' (direct fighter OEW)':''),t=>{
 const sharlin=getBuiltinShip('minbari-sharlin-v3-2e-sf'),tinashi=getBuiltinShip('minbari-tinashi-v3-2e-sf');
 const rows=[sharlin,tinashi].map((h,i)=>({id:i?'tinashi':'sharlin',label:h.name,owner_id:players[i].user_id,q:i?7:4,r:4,facing:i?4:1,speed:0,private_state:{trial:{libraryId:h.id,shipDataRevision:h.dataRevision,combatFlyers:1,fighterFlights:i?{}:{[NIAL_FLIGHT_DATA.id]:1}}}}));
 let s=createBattle(rows,players,'standard',{operations:true,combatFlow:'guided',initialDie:()=>2}),steps=0;
 const journal=[],phases=new Set(),ordered=[],sustained=[],powerSnapshots=[];
 const die=(sides,context)=>sides===20&&context?.label?.includes('Initiative')?(context.actorId==='p1'?2:18):sides===20?1:Math.min(sides,2);
 while(s.turn<=5&&s.status==='active'&&steps++<1200){
  const actor=requiredActors(s)[0],view=battleView(s,actor),ship=s.ships.find(x=>x.owner_id===actor),enemy=s.ships.find(x=>x.owner_id!==actor),tr=ship.private_state.trial;
  assert.ok(actor);assert.ok(view.needsAction);
  assert.ok(view.ships.filter(x=>x.owner_id!==actor).every(x=>x.private_state===undefined));
  phases.add(s.phase);
  let action=legalDefault(s,actor,view);
  if(s.phase==='power'&&actor==='p1'&&s.turn<=4){
   action={...action,deactivated:['laser_2'],doubleArm:['laser_1']};
  }
  if(s.phase==='ew_commit'){
   // Same-faction jammers are penetrable, while enemy-race jammers remain covered by the independent Nial acceptance.
   assert.equal(jammerBlocksLink(ship,enemy,s.turn),false);
   action={...action,offensive:{[enemy.id]:6},defensive:0,...(actor==='p2'&&s.turn===2?{closeCombatReserve:6}:{})};
   if(directOEW&&actor==='p2'&&s.turn===2){
    const f=activeFighterFlights(s).find(x=>x.owner_id==='p1');
    assert.ok(f&&view.fighterFlights.some(x=>x.id===f.id&&x.status==='deployed'));
    assert.throws(()=>executeBattle(roundTrip(s),actor,{...action,offensive:{'unknown-flight':1}},die),/Invalid EW allocation/);
    action={...action,offensive:{[enemy.id]:6,[f.id]:6},closeCombatReserve:0};
   }
  }
  if(s.phase==='hangar'&&s.turn===1){
   const o=view.hangars[ship.id];
   action={...action,launch:o.aboard.slice(0,1),...(actor==='p1'?{launchFighters:o.fighterAboard.slice(0,1).map(x=>x.id)}:{})};
  }
  if(s.phase==='close_combat_ew'&&actor==='p2'&&s.turn===2){
   const f=activeFighterFlights(s).find(x=>x.owner_id==='p1'),o=view.closeCombatOptions.find(x=>x.shipId===ship.id);
   assert.ok(f&&o?.targets.some(x=>x.id===f.id),'Nial flight is an eligible CCEW target');assert.equal(o.reserved,6);
   action={...action,allocation:{[f.id]:6}};
  }
  if(s.phase==='fighter_orders'&&s.turn===2){
   const orders=activeFighterFlights(s).filter(x=>x.owner_id===actor&&fighterShipPreview(x,enemy,{turn:s.turn}).allowed).map(x=>({attackerId:x.id,targetId:enemy.id}));
   const flyerOrders=activeShuttles(s).filter(x=>x.owner_id===actor&&combatFlyerTargeting(x,enemy,{gun:1,turn:s.turn}).allowed).map(x=>({attackerId:x.id,targetId:enemy.id,gun:1}));
   action={...action,orders,flyerOrders};
  }
  if(s.phase==='fire_commit'){
   const h=getBuiltinShip(tr.libraryId),shots=[];
   if(actor==='p2'&&s.turn===1){const shot=legalShot(s,ship,enemy,h);assert.ok(shot,'Tinashi conventional shot');shots.push(shot);}
   if(actor==='p2'&&s.turn===2){
    const f=activeFighterFlights(s).find(x=>x.owner_id==='p1');
    assert.ok(f,'Nial launched before EP fire');
    const args={shooter:{...ship,libraryId:h.id,hullClass:h.class},target:{...f,hullClass:'fighter'},mountId:'ep_10',mode:'Special',turn:s.turn};
    const unassisted=vorchanTargetingPreview(args),assisted=vorchanTargetingPreview({...args,attackerOffensiveEW:6});
    assert.equal(unassisted.distance,3);assert.equal(unassisted.breakdown.baseDefence,6);assert.equal(unassisted.breakdown.fireControl,3);assert.equal(unassisted.breakdown.rangePenalty,-18);assert.equal(unassisted.hitOnD20AtOrBelow,-9);assert.equal(resolveToHit(unassisted,1).hit,false);
    assert.equal(assisted.breakdown.lockedOn,true);assert.equal(assisted.breakdown.rangePenalty,-9);assert.equal(assisted.hitOnD20AtOrBelow,6);assert.equal(resolveToHit(assisted,1).hit,true);
    shots.push({shipId:ship.id,targetId:f.id,mountId:'ep_10',gun:1,role:'offensive',mode:'Special',order:1});
   }
   if(actor==='p1'&&[3,4].includes(s.turn)){
    assert.equal(tr.advancedSystems.sustained.laser_1.armed,3);
    shots.push({shipId:ship.id,targetId:enemy.id,mountId:'laser_1',gun:1,role:'offensive',mode:'Sustained',order:1});
   }
   if(actor==='p1'&&s.turn===5){
    assert.equal(tr.advancedSystems.sustained.laser_1.online,false);
    assert.ok(tr.powerAllocation.deactivated.includes('laser_1'));
    assert.equal(weaponReadiness({trial:tr,mountId:'laser_1',turn:5,mode:'Sustained'}).ready,false);
   }
   if(shots.length){ordered.push(...shots.map(x=>({...x,turn:s.turn})));action={...action,fire:{shots}};}
  }
  if(s.phase==='fire_resolution'&&s.resolution?.stage==='ep_choice'){
   assert.equal(actor,'p2');assert.ok(s.resolution.candidates.includes(2));action={...action,value:2};
  }
  const previous=s.turn;
  try{s=executeBattle(roundTrip(s),actor,action,die);}
  catch(error){throw Error('Minbari turn '+s.turn+' '+s.phase+' '+actor+' '+JSON.stringify(action)+': '+error.message,{cause:error});}
  journal.push(...s.journal);
  if(action.type==='power'&&actor==='p1')powerSnapshots.push({turn:previous,...s.ships.find(x=>x.id==='sharlin').private_state.trial.advancedSystems.sustained.laser_1});
  if(s.turn!==previous)sustained.push({turn:previous,...s.ships.find(x=>x.id==='sharlin').private_state.trial.advancedSystems.sustained.laser_1});
 }
 assert.equal(s.turn,6,'Five complete turns');assert.ok(steps<1200);
 assert.equal(ordered.filter(x=>x.mode==='Sustained').length,2);
 assert.ok(journal.some(e=>e.type==='fighter_flight_launched'&&e.shipId==='sharlin'));
 assert.equal(journal.filter(e=>e.type==='shuttle_launched').length,2);
 const attacks=journal.filter(e=>e.type==='damage_resolved').flatMap(e=>e.attacks);
 assert.ok(attacks.some(a=>a.shipId==='tinashi'&&a.mode!=='Special'&&a.hit));
 const ep=attacks.find(a=>a.mountId==='ep_10');assert.ok(ep?.hit,JSON.stringify(ep));assert.equal(ep.breakdown.offensiveEW,6);assert.equal(ep.breakdown.rangePenalty,-9);assert.equal(ep.breakdown.lockedOn,true);assert.equal(ep.targetNumber,6);
 const dropout=journal.find(e=>e.type==='electro_pulse_dropout');assert.ok(dropout,'EP must produce authoritative end-turn dropout');assert.equal(dropout.slot,2);assert.equal(dropout.damage,0);
 const f=s.fighterFlights.find(x=>x.carrierId==='sharlin');assert.ok(f.fighters.find(x=>x.slot===2).droppedOut);
 assert.equal(f.fighters.find(x=>x.slot===2).damage,0);
 const beams=attacks.filter(a=>a.mountId==='laser_1'&&a.shipId==='sharlin'&&a.mode==='Sustained');
 assert.equal(beams.length,2);assert.ok(beams.every(a=>a.hit));assert.equal(sustained.find(x=>x.turn===4).cooldownTurn,5);
 assert.equal(powerSnapshots.find(x=>x.turn===5).online,false);
 for(const phase of ['power','initiative','ew_commit','movement','fire_commit','fire_resolution','hangar','fighter_orders','critical_resolution'])assert.ok(phases.has(phase),phase);
 assert.equal(phases.has('close_combat_ew'),!directOEW,'Only the committed CCEW scenario requires post-movement assignment');
 t.diagnostic(JSON.stringify({turn:s.turn,steps,phases:[...phases],ordered:ordered.map(x=>[x.turn,x.mountId,x.mode]),dropout,beams:beams.length}));
});


// Cross-faction acceptance: real staged Minbari hulls, real Centauri cruiser,
// committed power changes and actual guided attack resolution. No state injection.
for(const minbariId of ['minbari-sharlin-v3-2e-sf','minbari-tinashi-v3-2e-sf'])test('Three-turn cross-faction jammer and Fusion Cannon acceptance: '+minbariId,t=>{
 const minbari=getBuiltinShip(minbariId),centauri=playable.find(x=>x.name==='Primus Battlecruiser')??playable.find(x=>x.id.startsWith('centauri-primus-v')&&!x.uniqueVessel);
 assert.ok(centauri&&centauri.faction.startsWith('Centauri'));
 const rows=[minbari,centauri].map((h,i)=>({id:i?'centauri':'minbari',label:h.name,owner_id:players[i].user_id,q:i?7:4,r:4,facing:i?4:1,speed:0,private_state:{trial:{libraryId:h.id,shipDataRevision:h.dataRevision,combatFlyers:0,fighterFlights:{}}}}));
 let s=createBattle(rows,players,'standard',{operations:true,combatFlow:'guided',initialDie:()=>2}),steps=0;
 const incoming=[],outgoing=[],phaseLog=new Set();
 const die=(sides,context)=>sides===20&&context?.label?.includes('Initiative')?(context.actorId==='p1'?2:18):sides===20?1:Math.min(sides,2);
 const fusion=minbari.weaponMounts.find(m=>m.weaponId==='fusion-cannon'&&m.section==='forward');
 assert.ok(fusion);
 while(s.turn<=3&&s.status==='active'&&steps++<900){
  const actor=requiredActors(s)[0],view=battleView(s,actor),ship=s.ships.find(x=>x.owner_id===actor),enemy=s.ships.find(x=>x.owner_id!==actor);
  assert.ok(actor&&view.needsAction);phaseLog.add(s.phase);
  assert.ok(view.ships.filter(x=>x.owner_id!==actor).every(x=>x.private_state===undefined));
  let action=legalDefault(s,actor,view);
  if(s.phase==='power'&&actor==='p1'){
   const inactive=new Set(action.deactivated??[]);if(s.turn===2)inactive.add('jammer');else inactive.delete('jammer');
   action={...action,deactivated:[...inactive]};
  }
  if(s.phase==='ew_commit')action={...action,offensive:{[enemy.id]:4},defensive:0,closeCombatReserve:0};
  if(s.phase==='fire_commit'){
   if(actor==='p2'){
    assert.equal(jammerBlocksLink(ship,enemy,s.turn),s.turn!==2,'Jammer power cycle must change foreign lock-on');
    const shot=legalShot(s,ship,enemy,centauri);assert.ok(shot,'Centauri must fire each turn');
    action={...action,fire:{shots:[shot]}};
   }else{
    assert.equal(jammerBlocksLink(ship,enemy,s.turn),false);
    assert.equal(weaponReadiness({trial:ship.private_state.trial,mountId:fusion.id,turn:s.turn,mode:'Standard'}).ready,true);
    action={...action,fire:{shots:[{shipId:ship.id,targetId:enemy.id,mountId:fusion.id,gun:1,role:'offensive',mode:'Standard',order:1}]}};
   }
  }
  const turn=s.turn;
  try{s=executeBattle(roundTrip(s),actor,action,die);}catch(error){throw Error(minbariId+' cross-faction turn '+turn+' '+JSON.stringify(action)+': '+error.message,{cause:error});}
  for(const event of s.journal.filter(e=>e.type==='damage_resolved'))for(const a of event.attacks){
   if(a.shipId==='centauri')incoming.push({...a,turn});
   if(a.shipId==='minbari')outgoing.push({...a,turn});
  }
 }
 assert.equal(s.turn,4,'Three complete persisted turns');assert.ok(steps<900);
 assert.equal(incoming.length,3);assert.equal(outgoing.length,3);
 for(const a of incoming){
  const card=centauri.weapons.find(w=>w.id===centauri.weaponMounts.find(m=>m.id===a.mountId).weaponId);
  const base=Math.ceil(a.breakdown.distance/(card.rangeHexesPerStep||1))*card.rangePenaltyPerHex;
  assert.ok(base<0,'Use a nonzero range penalty to distinguish jammer states');
  assert.equal(a.breakdown.distance,3);
  assert.equal(a.breakdown.offensiveEW,4);
  assert.equal(a.breakdown.lockedOn,a.turn===2);
  assert.equal(a.breakdown.rangePenalty,base*(a.turn===2?1:2));
  assert.equal(a.breakdown.jammer??'none',a.turn===2?'none':'full');
  assert.equal(a.hit,true);
 }
 for(const a of outgoing){assert.equal(a.mountId,fusion.id);assert.equal(a.breakdown.lockedOn,true);assert.equal(a.hit,true);}
 t.diagnostic(JSON.stringify({hull:minbariId,opponent:centauri.id,steps,phases:[...phaseLog],incoming:incoming.map(a=>({turn:a.turn,lock:a.breakdown.lockedOn,rangePenalty:a.breakdown.rangePenalty})),fusionHits:outgoing.length}));
});


// Use genuine registered hulls and the authoritative critical resolver. Damage
// boxes are arranged as an isolated boundary fixture, not a simulated attack.
for(const id of ['minbari-sharlin-v3-2e-sf','minbari-tinashi-v3-2e-sf'])test('Minbari final mechanics: registered jammer criticals and Fusion interception '+id,()=>{
 const h=getBuiltinShip(id),c=getBuiltinShip('centauri-primus-v3-2e-sf');
 const rows=[h,c].map((x,i)=>({id:i?'c':'m',owner_id:players[i].user_id,label:x.name,q:i?7:4,r:4,facing:i?4:1,speed:0,private_state:{trial:{libraryId:x.id,shipDataRevision:x.dataRevision,combatFlyers:0,fighterFlights:{}}}}));
 const s=createBattle(rows,players,'standard',{operations:true,combatFlow:'guided',initialDie:()=>2});
 const [m,enemy]=s.ships,trial=m.private_state.trial;
 const preview=(t,offensiveEW=3,attacker=enemy)=>defenceRange({attacker,target:{...m,private_state:{trial:t}},turn:1,baseRangePenalty:-7,offensiveEW,ordinaryLockOn:offensiveEW>0});
 assert.equal(preview(trial).rangePenalty,-14);
 assert.equal(preview(trial,3,m).rangePenalty,-7,'Same-faction penetration');
 const damaged=structuredClone(trial);damaged.condition.damage.tracks.jammer.marked=3;damaged.condition.damage.criticalCandidates=['jammer'];
 const check=criticalChecksForShip(damaged,1).find(x=>x.systemId==='jammer');assert.ok(check);
 const partial=resolveShipCritical(damaged,1,check,13);assert.equal(partial.result.total,16);assert.equal(partial.trial.advancedSystems.jammers.jammer.critical,'partial');
 assert.equal(preview(partial.trial).rangePenalty,-11);assert.equal(preview(partial.trial,0).rangePenalty,-14);
 const burnt=resolveShipCritical(partial.trial,1,check,20);assert.equal(burnt.result.total,23);assert.equal(burnt.trial.advancedSystems.jammers.jammer.critical,'burnout');
 assert.equal(preview(burnt.trial).rangePenalty,-7);assert.equal(preview(burnt.trial).lockOn,true);
 assert.equal(resolveShipCritical(burnt.trial,1,check,13).trial.advancedSystems.jammers.jammer.critical,'burnout');
 const fusion=h.weaponMounts.find(x=>x.weaponId==='fusion-cannon'),laser=h.weaponMounts.find(x=>x.weaponId==='neutron-laser');
 const attack=c.weaponMounts.find(x=>{const w=c.weapons.find(w=>w.id===x.weaponId);return w&&w.class!=='Laser'&&w.modes.includes('Standard')&&!ballisticProfile(w.id)&&!defensiveOnly(w);});
 assert.ok(fusion&&laser&&attack);
 const incoming={shipId:enemy.id,targetId:m.id,mountId:attack.id,gun:1,role:'offensive',mode:'Standard',order:1};
 const reserve={shipId:m.id,mountId:fusion.id,gun:1,role:'defensive'};
 const declarations=[{playerId:'p2',fire:{shots:[incoming]}},{playerId:'p1',fire:{shots:[reserve]}}];
 const attackKey=[enemy.id,attack.id,1].join(':');
 const assignment={shipId:m.id,mountId:fusion.id,gun:1,attackId:attackKey};
 const intercept=interceptModifiers({ships:s.ships,declarations,defences:[{playerId:'p1',defence:{assignments:[assignment]}}]});
 assert.equal(intercept[attackKey].total,-2);assert.equal(intercept[attackKey].contributions[0].printedBase,-2);
 assert.throws(()=>interceptModifiers({ships:s.ships,declarations,defences:[{playerId:'p1',defence:{assignments:[assignment,assignment]}}]}),/duplicated/);

});

// A stationary carrier exercises actual launch/recover/relaunch commands
// without setting craft status, position or phase by hand.
for(const id of ['minbari-sharlin-v3-2e-sf','minbari-tinashi-v3-2e-sf'])test('Minbari Combat Flyer guided launch recovery and relaunch '+id,t=>{
 const h=getBuiltinShip(id),c=getBuiltinShip('centauri-primus-v3-2e-sf');
 const rows=[h,c].map((x,i)=>({id:i?'c':'m',owner_id:players[i].user_id,label:x.name,q:i?7:4,r:4,facing:i?4:1,speed:0,private_state:{trial:{libraryId:x.id,shipDataRevision:x.dataRevision,combatFlyers:i?0:1,fighterFlights:{}}}}));
 let s=createBattle(rows,players,'standard',{operations:true,combatFlow:'guided',initialDie:()=>2}),steps=0,craftId=null;
 const events=[],die=(sides,context)=>sides===20&&context?.label?.includes('Initiative')?(context.actorId==='p1'?2:18):sides===20?1:Math.min(sides,2);
 while(s.turn<=3&&s.status==='active'&&steps++<700){
  const actor=requiredActors(s)[0],view=battleView(s,actor);assert.ok(actor&&view.needsAction);
  let action=legalDefault(s,actor,view);
  if(s.phase==='hangar'&&actor==='p1'){
   const o=view.hangars.m;assert.ok(o.available,o.reasons.join('; '));
   if(s.turn===1){assert.equal(o.aboard.length,1);craftId=o.aboard[0];action={...action,launch:[craftId]};}
   if(s.turn===2){assert.ok(o.recover.includes(craftId),'Launched Flyer eligible for recovery');action={...action,recover:[craftId]};}
   if(s.turn===3){assert.ok(o.aboard.includes(craftId));action={...action,launch:[craftId]};}
  }
  const turn=s.turn;
  try{s=executeBattle(roundTrip(s),actor,action,die);}catch(error){throw Error(id+' Flyer turn '+turn+' '+JSON.stringify(action)+': '+error.message,{cause:error});}
  events.push(...s.journal.filter(e=>e.shuttleId===craftId&&['shuttle_launched','shuttle_recovered'].includes(e.type)));
 }
 assert.equal(s.turn,4);assert.ok(steps<700);assert.ok(craftId);
 assert.deepEqual(events.map(e=>[e.turn,e.type]),[[1,'shuttle_launched'],[2,'shuttle_recovered'],[3,'shuttle_launched']]);
 assert.equal(s.shuttles.find(x=>x.id===craftId).status,'deployed');
 t.diagnostic(JSON.stringify({hull:id,steps,events:events.map(e=>[e.turn,e.type])}));
});

// Exercise the actual fleet purchase path now that Tishat is selectable.
test('Tishat: guided battle launch, linked Fusion attack and recovery',t=>{
 const id='minbari-tishat-v2-2e-sf',carrier=getBuiltinShip('minbari-sharlin-v3-2e-sf'),opponent=getBuiltinShip('minbari-tinashi-v3-2e-sf');
 const rows=[carrier,opponent].map((h,i)=>({id:i?'enemy':'carrier',label:h.name,owner_id:players[i].user_id,q:i?7:4,r:4,facing:i?4:1,speed:0,private_state:{trial:{libraryId:h.id,shipDataRevision:h.dataRevision,combatFlyers:0,fighterFlights:i?{}:{[id]:1}}}}));
 let s=createBattle(rows,players,'standard',{operations:true,combatFlow:'guided',initialDie:()=>2}),steps=0;
 const journal=[];const die=(sides,context)=>sides===20&&context?.label?.includes('Initiative')?(context.actorId==='p1'?2:18):sides===20?1:Math.min(sides,2);
 assert.equal(s.fighterFlights.length,1);assert.equal(s.fighterFlights[0].flightType,id);assert.equal(s.fighterFlights[0].fighters.length,6);
 while(s.status==='active'&&s.turn<=2&&steps++<600){
  const actor=requiredActors(s)[0],view=battleView(s,actor),ship=s.ships.find(x=>x.owner_id===actor);assert.ok(actor&&view.needsAction);
  let action=legalDefault(s,actor,view);
  if(actor==='p1'&&s.phase==='hangar'){
   const o=view.hangars[ship.id];
   if(s.turn===1){assert.equal(o.fighterAboard.length,1);action={...action,launchFighters:[o.fighterAboard[0].id]};}
   if(s.turn===2){const eligible=o.fighterSupport.recover;assert.equal(eligible.length,6);action={...action,recoverFighters:eligible.map(x=>x.id)};}
  }
  if(actor==='p1'&&s.phase==='fighter_orders'&&s.turn===2){const flight=activeFighterFlights(s).find(f=>f.flightType===id),enemy=s.ships.find(x=>x.id==='enemy');assert.ok(flight);assert.ok(fighterShipPreview(flight,enemy,{turn:s.turn}).allowed);action={...action,orders:[{attackerId:flight.id,targetId:enemy.id}]};}
  try{s=executeBattle(roundTrip(s),actor,action,die);}catch(error){throw Error('Tishat turn '+s.turn+' '+s.phase+' '+JSON.stringify(action),{cause:error});}
  journal.push(...s.journal);
 }
 assert.equal(s.turn,3);assert.ok(steps<600);
 assert.ok(journal.some(e=>e.type==='fighter_flight_launched'&&e.count===6));
 const attacks=journal.filter(e=>e.type==='fighter_ship_attacks').flatMap(e=>e.attacks);const attack=attacks.find(a=>a.flight?.flightType===id);assert.ok(attack,'Actual Tishat attack');assert.ok(attack.result.hits>0);assert.equal(attack.result.gunHits,attack.result.hits*2);assert.ok(attack.shots.every(g=>g.volleys.length===2&&g.volleys[0].locationRoll===g.volleys[1].locationRoll&&g.volleys.every(v=>v.damage===6)));
 assert.ok(journal.some(e=>e.type==='fighters_recovered'&&e.count===6));assert.equal(s.fighterFlights.filter(f=>f.flightType===id&&f.status==='aboard').reduce((n,f)=>n+f.fighters.length,0),6);
 t.diagnostic(JSON.stringify({steps,hits:attack.result.hits,gunHits:attack.result.gunHits,recovered:6}));
});

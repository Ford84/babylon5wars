import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {setClientBattleHulls,hullProfile} from '../shared/hull-registry.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {cssOwnerProgramming,cssStagingShips,programCSSStagedShip} from '../shared/chameleon-programming.mjs';
import {buildCSSPrivatePreview} from '../shared/chameleon-privacy.mjs';
import {applyHangar,hangarOptions} from '../shared/carrier-operations.mjs';
import {shipWeapon} from '../shared/weapon-catalog.mjs';
import {newVorchanTrialState,VORCHAN_LIBRARY_RECORD as fake} from '../shared/vorchan-trial-library.mjs';
import {createBattle,requiredActors,battleView} from '../shared/automated-battle.mjs';
import {cssResearchInteractive,cssResearchView,executeCSSResearchCommand} from '../shared/chameleon-interactive-research.mjs';
import {refreshBattleChameleons} from '../shared/battle-chameleon.mjs';
import {effectiveCondition} from '../shared/ship-condition.mjs';
import {chameleonEquipmentIssues} from '../shared/chameleon-sensors.mjs';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {observerSheet,observerSheetKey,observerShipSummary} from '../shared/observer-ship.mjs';
import {hullAssets,hullModel} from '../shared/ship-assets.mjs';
import {scsDamageMarkers} from '../shared/scs-markers.mjs';
const source=JSON.parse(readFileSync(new URL('../docs/import-drafts/centauri-core/bundles/centauri-dargan-v2-2e-sf/ship.json',import.meta.url)));
// Isolated test registry only; the original draft is not selectable in production.
const id='custom-test:dargan-source-integration';
const real={...source,id,weapons:source.weapons.map(w=>shipWeapon(w.id,w.mounts))};
const members=[{user_id:'p1',role:'host'},{user_id:'p2',role:'player'}];
const trial=u=>u.private_state.trial;
function fresh(t,options={}){
 setClientBattleHulls([real]);t.after(()=>setClientBattleHulls());
 const {fighters=false,fleet=false,pods=false,assault=false,missiles=false,piercing=false,razarik=false,...battleOptions}=options;
 const mk=(uid,owner,h,q,r,facing)=>({id:uid,game_id:'g',owner_id:owner,label:h.name,q,r,facing,private_state:{trial:{...newVorchanTrialState(uid,owner,q,r,facing),libraryId:h.id,shipDataRevision:h.dataRevision,fighterFlights:h.id===id&&fighters?{'centauri-rutarian-v2-2e-sf':2}:razarik&&uid==='a'?{'centauri-razarik-v2-2e-sf':1}:{},...(razarik&&uid==='a'?{fighterAmmo:{loadedPerFighter:2,reserve:2}}:{}),...(pods&&uid==='a'?{boarding:{shuttles:1}}:{}),...(assault&&uid==='a'?{combatFlyers:1}:{}),...(missiles&&uid==='a'?{missileLoadout:{w_07:piercing?{P:1,F:1}:{B:1,H:2,F:1},w_08:{A:2,L:1}}}:{})}}});
 const rows=[mk('a','p1',assault?hullProfile('centauri-decurion-v2-2e-sf'):missiles?hullProfile('earth-olympus-v3-2e-sf'):razarik?PRIMUS:fake,3,14,0),mk('b','p2',real,9,8,3),...(fleet?[mk('c','p1',fake,2,14,0),mk('d','p2',fake,10,8,3)]:[])];
 const game={id:'g',status:'setup',turn:1,revision:0},catalogue=[getBuiltinShip(fake.id)],command={shipId:'b',expectedRevision:0,disguiseHullId:fake.id,preferences:['sensors']};
 assert.equal(cssOwnerProgramming(rows,'p1',hullProfile,catalogue).length,0);
 assert.throws(()=>programCSSStagedShip({game,row:rows[1],actorId:'p1',command,lookup:hullProfile,catalogue}));
 rows[1].private_state=programCSSStagedShip({game,row:rows[1],actorId:'p2',command,lookup:hullProfile,catalogue});
 assert.ok(!JSON.stringify(cssStagingShips(rows,'p1')).includes(id));
 const s=createBattle(rows,members,'standard',{combatFlow:'automatic',...battleOptions});
 return {...s,cssInteractiveResearch:fleet?2:1};
}
const act=(s,p,c,die=()=>5)=>executeCSSResearchCommand(s,p,c,die);
const marked=d=>Object.values(d.tracks).reduce((n,t)=>n+t.marked,0);
test('actual Dargan source installation creates a private disguise through ordinary battle initialisation',t=>{
 assert.deepEqual(chameleonEquipmentIssues(real),[]);
 assert.equal(real.chameleonSensors.sensorSystemId,'sensors');assert.equal(real.scs.systems.find(x=>x.id==='sensors').boxes,20);
 assert.equal(validateShipRecord(real).valid,true);
 const s=fresh(t);assert.equal(cssResearchInteractive(s),true);
 const owner=cssResearchView(s,'p2'),enemy=cssResearchView(s,'p1');
 assert.equal(owner.ships[1].public_state.libraryId,id);assert.equal(enemy.ships[1].public_state.libraryId,fake.id);
 assert.deepEqual(Object.keys(trial(s.ships[1]).chameleon.apparentDamage.tracks).sort(),hullProfile(fake.id).scs.systems.map(x=>x.id).sort());
 assert.deepEqual(Object.keys(trial(s.ships[1]).condition.damage.tracks).sort(),real.scs.systems.map(x=>x.id).sort());
 assert.equal(enemy.ships[1].private_state,undefined);assert.ok(!JSON.stringify(enemy).includes(id));assert.ok(!JSON.stringify(enemy).includes(source.name));
 assert.throws(()=>battleView(s,'p1'),/Chameleon/);
});
test('actual Dargan survives a complete CSS automatic turn with separately recorded damage',t=>{
 let s=fresh(t);for(const p of ['p1','p2'])s=act(s,p,{type:'power'});
 s=act(s,'p1',{type:'initiative'},()=>19);s=act(s,'p2',{type:'initiative'},()=>1);
 for(const p of ['p1','p2'])s=act(s,p,{type:'ew',offensive:p==='p1'?{b:8}:{}});
 for(const p of s.moveOrder)s=act(s,p,{type:'movement-done'});
 assert.equal(s.phase,'fire_commit');
 s=act(s,'p1',{type:'fire',fire:{shots:[{shipId:'a',targetId:'b',mountId:'twin_nose_port',gun:1,role:'offensive',mode:'Standard',order:1}]}});
 const values=[1,12,1,9];let i=0;const roll=sides=>Math.min(sides,values[i++]??1);
 s=act(s,'p2',{type:'fire',fire:{shots:[]}},roll);
 for(let n=0;s.phase==='fire_resolution'&&n<12;n++){
  const actor=requiredActors(s)[0],v=cssResearchView(s,actor);
  if(v.privatePhase)s=act(s,actor,{type:'private-phase-complete',taskId:v.privatePhase.id,value:v.privatePhase.choices[0]},roll);
  else if(v.damageChoice)s=act(s,actor,{type:'damage-choice',attackId:v.damageChoice.attackId,value:v.damageChoice.choices[0]},roll);
  else s=act(s,actor,{type:'defence',assignments:[],directions:Object.fromEntries(v.researchDefence.directions.map(d=>[d.id,d.choices[0]]))},roll);
 }
 assert.equal(s.turn,2);assert.equal(s.phase,'power');
 const actual=trial(s.ships[1]);assert.equal(actual.chameleon.revealed,false);assert.ok(actual.chameleon.combatJournal.length>0);
 assert.ok(marked(actual.condition.damage)>0);assert.ok(marked(actual.chameleon.apparentDamage)>0);
 const enemy=cssResearchView(s,'p1');assert.ok(!JSON.stringify(enemy).includes(id));assert.ok(!JSON.stringify(enemy).includes(source.name));
});
test('actual Dargan sensor deactivation and damage reveal; range detection is irreversible',t=>{
 let s=fresh(t);s=act(s,'p2',{type:'power',deactivated:['sensors']});
 assert.equal(trial(s.ships[1]).chameleon.revealed,true);
 assert.equal(cssResearchView(s,'p1').ships[1].public_state.libraryId,id);
 s=fresh(t);trial(s.ships[1]).condition.damage.tracks.sensors.marked=20;refreshBattleChameleons(s,effectiveCondition);
 assert.equal(trial(s.ships[1]).chameleon.reveal.reason,'sensor-destroyed');
 s=fresh(t);refreshBattleChameleons(s,effectiveCondition,{id:'a',q:8,r:8});
 assert.equal(trial(s.ships[1]).chameleon.reveal.reason,'proximity');
 refreshBattleChameleons(s,effectiveCondition);assert.equal(trial(s.ships[1]).chameleon.revealed,true);
});

test('actual Dargan Rutarian carrier launches and recovers using private craft projection',t=>{
 const s=fresh(t,{operations:true,fighters:true}),carrier=s.ships[1];
 const view=p=>buildCSSPrivatePreview(s,p,{lookup:hullProfile,condition:effectiveCondition,requiredActors});
 assert.equal(s.fighterFlights.filter(x=>x.carrierId==='b').length,2);
 assert.equal(s.shuttles.filter(x=>x.carrierId==='b').length,2);
 assert.equal(view('p1').fighterFlights.length,0);
 assert.equal(view('p1').shuttles.some(x=>x.carrierId==='b'),false);
 s.phase='hangar';
 assert.equal(view('p2').hangars.b.rate,6);assert.equal(view('p2').hangars.b.fighterAboard.length,2);
 assert.equal(view('p1').hangars.b,undefined);
 const o=hangarOptions(s,carrier),flight=o.fighterAboard[0].id;
 applyHangar(s,carrier,{launchFighters:[flight]});
 const enemy=view('p1');assert.equal(enemy.fighterFlights.length,1);
 assert.equal(enemy.fighterFlights[0].flightType,'centauri-rutarian-v2-2e-sf');assert.equal(enemy.fighterFlights[0].fighters.length,6);
 assert.equal(enemy.fighterFlights[0].carrierId,undefined);
 assert.ok(!JSON.stringify(enemy).includes(id));assert.ok(!JSON.stringify(enemy).includes(source.name));
 // Shuttle labels in the normal engine include the real Dargan name. The
 // observer projection must not return that label or the unlaunched craft.
 s.turn=2;const shuttle=o.aboard[0];applyHangar(s,carrier,{launch:[shuttle]});
 const opponent=view('p1');assert.equal(opponent.shuttles.find(x=>x.id===shuttle).label,'Shuttle');
 assert.ok(!JSON.stringify(opponent).includes(source.name));
 assert.equal(opponent.shuttles.filter(x=>x.owner_id==='p2').length,1);
 s.turn=3;const recover=hangarOptions(s,carrier).fighterSupport.recover;
 assert.equal(recover.length,6);applyHangar(s,carrier,{recoverFighters:recover.map(x=>x.id)});
 assert.equal(view('p1').fighterFlights.length,0);
 assert.equal(cssResearchInteractive(s),false,'Private projection is not a release of the full operations coordinator');
});

test('observer identity drives summary, tactical model, SCS and damage; revelation switches the same ship',t=>{
 const s=fresh(t),actual=trial(s.ships[1]),apparentHull=hullProfile(fake.id);
 const realSystem=real.scs.systems.find(x=>x.kind==='sensor'),fakeSystem=apparentHull.scs.systems.find(x=>x.kind==='sensor');
 actual.condition.damage.tracks[realSystem.id].marked=2;
 actual.chameleon.apparentDamage.tracks[fakeSystem.id].marked=1;
 const enemy=cssResearchView(s,'p1').ships[1],own=cssResearchView(s,'p2').ships[1];
 const summary=observerShipSummary(enemy),sheet=observerSheet(enemy,'p1',true);
 assert.equal(summary.libraryId,fake.id);assert.equal(summary.label,apparentHull.name);
 assert.deepEqual(summary.defence,apparentHull.defence);
 assert.equal(observerSheetKey(sheet),'b:'+fake.id);
 assert.deepEqual(hullAssets(sheet.public_state.libraryId),hullAssets(fake.id));
 assert.deepEqual(hullModel(sheet.public_state.libraryId),hullModel(fake.id));
 assert.equal(scsDamageMarkers(sheet.public_state.damage,sheet.public_state.libraryId).length,1);
 assert.equal(observerSheet(own,'p2',true).public_state.libraryId,fake.id);
 assert.deepEqual(observerSheet(own,'p2',true).public_state.damage,sheet.public_state.damage);
 assert.equal(scsDamageMarkers(observerSheet(own,'p2').public_state.damage,id).length,2);
 assert.equal(enemy.private_state,undefined);
 refreshBattleChameleons(s,effectiveCondition,{id:'a',q:8,r:8});
 const revealed=cssResearchView(s,'p1').ships[1],revealedOwn=cssResearchView(s,'p2').ships[1];
 assert.equal(revealed.id,enemy.id);assert.equal(observerShipSummary(revealed).libraryId,id);
 assert.equal(observerSheetKey(revealed),'b:'+id);
 assert.equal(scsDamageMarkers(revealed.public_state.damage,id).length,2);
 assert.equal(revealedOwn.private_state.apparentShip,undefined);
});

import {privateMultiplayerView} from '../shared/private-multiplayer-view.mjs';
test('four-ship operations coordinator owns every ship and safely projects Rutarian launch/recovery',t=>{
 let s=fresh(t,{operations:true,fighters:true,fleet:true});
 assert.equal(cssResearchInteractive(s),true);
 assert.equal(s.ships.length,4);
 assert.throws(()=>act(s,'p1',{type:'power',shipId:'b'}));
 s=act(s,'p1',{type:'power',shipId:'a'});assert.equal(s.phase,'power');assert.equal(s.locks.p1,undefined);
 s=act(s,'p2',{type:'power',shipId:'b'});
 s=act(s,'p1',{type:'power',shipId:'c'});
 s=act(s,'p2',{type:'power',shipId:'d'});assert.equal(s.phase,'initiative');
 assert.equal(privateMultiplayerView(s,'p1').ships.length,4);
 assert.equal(privateMultiplayerView(s,'p1').fighterFlights.length,0);
 assert.equal(privateMultiplayerView(s,'p2').fighterFlights.length,2);
 assert.ok(!JSON.stringify(privateMultiplayerView(s,'p1')).includes(id));
 // A prepared hangar phase isolates the actual carrier command and projection.
 // Whole multi-turn acceptance remains a distinct test.
 s.phase='hangar';s.locks={};s.unitPhaseLocks={};s.unitPhaseStamp=s.turn+':hangar';
 const options=privateMultiplayerView(s,'p2').hangars.b;
 assert.equal(options.rate,6);assert.equal(options.fighterAboard.length,2);
 assert.ok(options.fighterSupport);assert.equal(privateMultiplayerView(s,'p1').hangars.b,undefined);
 const flight=options.fighterAboard[0].id;
 assert.throws(()=>act(s,'p1',{type:'hangar',shipId:'b',launchFighters:[flight]}));
 s=act(s,'p2',{type:'hangar',shipId:'b',launchFighters:[flight]});
 const enemy=privateMultiplayerView(s,'p1'),own=privateMultiplayerView(s,'p2');
 assert.equal(enemy.fighterFlights.length,1);assert.equal(enemy.fighterFlights[0].fighters.length,6);
 assert.equal(enemy.fighterFlights[0].carrierId,undefined);assert.equal(enemy.fighterFlights[0].weaponHistory,undefined);
 assert.equal(own.fighterFlights.filter(f=>f.status==='deployed').length,1);
 // A Vorchan cannot launch Rutarian fighters. Once the validated launch
 // is observed the apparent identity must be replaced, but aboard craft
 // and weapon history must still remain private.
 assert.equal(trial(s.ships.find(u=>u.id==='b')).chameleon.reveal.reason,'incompatible-action');
 assert.equal(enemy.ships.find(u=>u.id==='b').public_state.libraryId,id);
});

import {fighterShipPreview} from '../shared/fighter-ship-combat.mjs';
import {currentMover} from '../shared/vorchan-operations.mjs';
test('actual Dargan four-ship battle advances three turns with Rutarian launch, fire and recovery through coordinator',t=>{
 let s=fresh(t,{operations:true,fighters:true,fleet:true}),n=0,launched=false,recovered=false,shot=false,grouped=false;
 const phases=new Set(),events=[],roll=sides=>1+(n++%sides);
 for(let step=0;step<350&&s.turn<4&&s.status==='active';step++){
  phases.add(s.phase);
  const p=requiredActors(s)[0];assert.ok(p,'No actor in '+s.phase);
  const v=cssResearchView(s,p),own=s.ships.filter(u=>u.owner_id===p&&!u.withdrawn&&!effectiveCondition(trial(u),s.turn).shipDestroyed),ship=own.find(u=>!s.unitPhaseLocks?.[u.id])??own[0];
  let cmd;
  if(v.privatePhase)cmd={type:'private-phase-complete',taskId:v.privatePhase.id,value:v.privatePhase.choices[0]};
  else if(v.damageChoice)cmd={type:'damage-choice',attackId:v.damageChoice.attackId,value:v.damageChoice.choices[0]};
  else switch(s.phase){
   case 'power':cmd={type:'power',shipId:ship.id};break;
   case 'initiative':{const unit=[...own,...(s.fighterFlights??[]).filter(f=>f.owner_id===p&&f.status==='deployed'),...(s.shuttles??[]).filter(f=>f.owner_id===p&&f.status==='deployed')].find(u=>(u.private_state?trial(u).initiative:u.initiative)?.turn!==s.turn);assert.ok(unit);cmd={type:'initiative',unitId:unit.id};break;}
   case 'ew_commit':cmd={type:'ew',shipId:ship.id};break;
   case 'jump_formation':cmd={type:'jump',shipId:ship.id,open:false};break;
   case 'movement':{const mover=currentMover(s);assert.equal(mover.owner_id,p);const remaining=mover.movement?.remaining??trial(mover)?.movement?.state?.remaining??0;cmd=remaining?{type:'move',action:{type:'advance'}}:{type:'movement-done'};break;}
   case 'combat_pivot':cmd={type:'combat-pivot-done'};break;
   case 'fighter_orders':{const flight=s.fighterFlights.find(f=>f.owner_id===p&&f.status==='deployed'),targets=s.ships.filter(u=>u.owner_id!==p&&!effectiveCondition(trial(u),s.turn).shipDestroyed);const target=flight&&targets.find(u=>fighterShipPreview(flight,u,{turn:s.turn}).allowed);const orders=target&&!shot?[{attackerId:flight.id,targetId:target.id,weaponId:'primary'}]:[];if(orders.length)shot=true;cmd={type:'fighter-orders',orders,flyerOrders:[]};break;}
   case 'close_combat_ew':cmd={type:'close-combat-ew',shipId:v.closeCombatOptions[0].shipId,allocation:{}};break;
   case 'fire_commit':cmd={type:'fire',shipId:ship.id,fire:{shots:[]}};break;
   case 'fire_resolution':assert.ok(v.researchDefence,'Missing defence in fire resolution');cmd={type:'defence',assignments:[],directions:Object.fromEntries(v.researchDefence.directions.map(d=>[d.id,d.choices[0]]))};break;
   case 'fighter_aspect':cmd={type:'fighter-aspect',direction:v.fighterAspect.choices[0]};break;
   case 'fighter_damage':cmd={type:'fighter-damage',slot:v.fighterDamage.slots[0]};break;
   case 'vortex_closure':cmd={type:'vortex',shipId:ship.id,maintain:false};break;
   case 'hangar':{const o=v.hangars[ship.id];cmd={type:'hangar',shipId:ship.id};if(ship.id==='b'&&!launched){cmd.launchFighters=[o.fighterAboard[0].id];launched=true;}else if(ship.id==='b'&&s.turn>=2&&shot&&!recovered&&o.fighterSupport.recover.length){cmd.recoverFighters=o.fighterSupport.recover.map(f=>f.id);recovered=true;}break;}
   default:assert.fail('Unreviewed phase '+s.phase);
  }
  try{s=act(s,p,cmd,roll);}catch(e){throw new Error('Turn '+s.turn+' '+s.phase+' '+p+' '+JSON.stringify(cmd)+': '+e.message,{cause:e});}
  events.push(...s.journal.map(e=>e.type));if(s.journal.some(e=>e.type==='css_grouped_fire'&&e.kind==='fighter'&&e.attacks.length))grouped=true;
  if(!trial(s.ships.find(u=>u.id==='b')).chameleon.revealed)assert.ok(!JSON.stringify(privateMultiplayerView(s,'p1')).includes(id));
  if(step%7===0)s=JSON.parse(JSON.stringify(s));
 }
 assert.equal(s.turn,4,'Battle must reach turn four through real commands');
 assert.ok(launched&&shot&&grouped&&recovered,'Expected actual launch, fighter attack, grouped resolution and recovery: '+JSON.stringify({launched,shot,grouped,recovered,phases:[...phases],events}));
 assert.ok(events.includes('fighter_flight_launched'));assert.ok(events.includes('fighters_recovered'));
 assert.equal(s.fighterFlights.filter(f=>f.carrierId==='b'&&f.status==='deployed').length,0);
});

test('normal public hangar barrier conceals individual ship decisions and roster',t=>{
 let s=fresh(t,{operations:true,fighters:true,fleet:true});
 s.phase='hangar';s.locks={};s.unitPhaseLocks={};s.unitPhaseStamp=s.turn+':hangar';
 // Both owners commit one normal phase even for ships with no usable hangar.
 s=act(s,'p1',{type:'hangar',shipId:'a'});
 s=act(s,'p1',{type:'hangar',shipId:'c'});
 const before=privateMultiplayerView(s,'p1');
 assert.equal(before.phase.id,'hangar');assert.equal(before.needsAction,false);
 s=act(s,'p2',{type:'hangar',shipId:'b'});
 const after=privateMultiplayerView(s,'p1');
 assert.equal(after.phase.id,before.phase.id);assert.equal(after.needsAction,before.needsAction);
 assert.deepEqual(after.unitPhaseLocks,before.unitPhaseLocks);
 assert.deepEqual(after.ships,before.ships);
 assert.deepEqual(after.hangars,before.hangars);
 assert.equal(after.fighterFlights.length,0);
 assert.ok(!JSON.stringify(after).includes(id));
 s=act(s,'p2',{type:'hangar',shipId:'d'});
 assert.equal(s.turn,2);assert.equal(s.phase,'power');
});

import {observeCSSJump} from '../shared/battle-chameleon.mjs';
import {cssPublicEvents,cssJumpPointView} from '../shared/chameleon-privacy.mjs';
test('Dargan opens an ordinary jump point through the fleet coordinator without revealing engine damage or real name',t=>{
 let s=fresh(t,{operations:true,fighters:true,fleet:true}),n=0;
 for(let i=0;s.phase!=='jump_formation'&&i<50;i++){
  const p=requiredActors(s)[0],own=s.ships.filter(u=>u.owner_id===p),ship=own.find(u=>!s.unitPhaseLocks?.[u.id])??own[0];
  if(s.phase==='power'||s.phase==='ew_commit')s=act(s,p,{type:s.phase==='power'?'power':'ew',shipId:ship.id});
  else if(s.phase==='initiative'){const unit=own.find(u=>trial(u).initiative?.turn!==s.turn);s=act(s,p,{type:'initiative',unitId:unit.id},()=>++n);}
  else assert.fail('Unexpected phase '+s.phase);
 }
 assert.equal(s.phase,'jump_formation');
 const carrier=s.ships.find(u=>u.id==='b'),engine=real.scs.systems.find(x=>x.kind==='jump-engine');
 trial(carrier).condition.damage.tracks[engine.id].marked=1;
 const before=privateMultiplayerView(s,'p1');
 assert.equal(before.jumpStatus.b,undefined);
 assert.equal(privateMultiplayerView(s,'p2').jumpStatus.b.ready,true);
 assert.throws(()=>act(s,'p1',{type:'jump',shipId:'b',open:true,q:carrier.q,r:carrier.r,facing:0}));
 s=act(s,'p2',{type:'jump',shipId:'b',open:true,q:carrier.q,r:carrier.r,facing:0},sides=>sides);
 const owner=privateMultiplayerView(s,'p2'),enemy=privateMultiplayerView(s,'p1'),point=enemy.jumpPoints[0];
 assert.equal(point.status,'forming');assert.equal(point.activeTurn,2);assert.equal(point.label,'Jump Point');
 assert.equal(owner.jumpPoints[0].id,point.id);
 assert.equal(enemy.jumpStatus.b,undefined);
 assert.equal(enemy.ships.find(u=>u.id==='b').public_state.libraryId,fake.id);
 assert.ok(!JSON.stringify(enemy).includes(id));assert.ok(!JSON.stringify(enemy).includes(source.name));
 const events=cssPublicEvents(s.journal);assert.ok(events.some(e=>e.type==='jump_point_opened'));
 assert.ok(!events.some(e=>e.type==='jump_engine_check'));
 assert.ok(!JSON.stringify(events).includes(source.name));
 assert.deepEqual(cssPublicEvents(events),events);
 assert.equal(trial(s.ships.find(u=>u.id==='b')).jump.lastCheck.risk>0,true);
 // Observed closure sets the apparent engine's own recharge clock.
 const u=s.ships.find(u=>u.id==='b'),saved=structuredClone(s),point2=s.jumpPoints[0];
 observeCSSJump(s,u,point2,'close',hullProfile);
 assert.equal(trial(u).chameleon.apparentJump.readyTurn,s.turn+fake.jumpDelay);
 observeCSSJump(s,u,point2,'open',hullProfile);
 assert.equal(trial(u).chameleon.reveal.reason,'incompatible-action');
 // Apparent engine absent: an observed opening is impossible.
 const v=saved.ships.find(x=>x.id==='b');
 observeCSSJump(saved,v,point2,'open',()=>({...hullProfile(fake.id),jumpDelay:0}));
 assert.equal(trial(v).chameleon.reveal.reason,'incompatible-action');
});
test('vortex projection never exports real creator label, recharge or forced closure',()=>{
 const raw={id:'jump',kind:'jump-point',shipId:'b',owner_id:'p2',label:'Actual Secret Hull · Jump Point',q:4,r:4,facing:1,openedTurn:1,activeTurn:2,status:'open',sourceEnvironment:'normal-space',destinationEnvironment:'hyperspace',forcedClose:true,readyTurn:17};
 const projected=cssJumpPointView(raw);
 assert.equal(projected.label,'Jump Point');assert.equal(projected.forcedClose,undefined);assert.equal(projected.readyTurn,undefined);
 const e=cssPublicEvents([{type:'jump_point_closed',turn:3,phase:'vortex_closure',shipId:'b',pointId:'jump',readyTurn:17}]);
 assert.equal(e[0].readyTurn,undefined);assert.deepEqual(cssPublicEvents(e),e);
});

import {BALLISTIC_TORPEDO} from '../shared/ballistic-weapons.mjs';
test('four-ship CSS battle launches ship torpedoes, preserves aliases, intercepts and resolves both Dargan damage tracks',t=>{
 // Synthetic opposing launcher fixture, as in ballistic-integration.test:
 // actual Dargan record unchanged; no invented selectable Demos profile.
 const h=hullProfile(fake.id),mounts=h.weaponMounts,weapons=h.weapons;
 h.weaponMounts=mounts.map(m=>m.id==='plasma_forward'?{...m,weaponId:'ballistic-torpedo'}:m);
 h.weapons=weapons.map(w=>w.id==='plasma-accelerator'?{...BALLISTIC_TORPEDO,modes:['Standard'],firingOptions:[{turns:1,shots:1,damageDice:BALLISTIC_TORPEDO.damageDice}]}:w);
 t.after(()=>{h.weaponMounts=mounts;h.weapons=weapons;});
 let s=fresh(t,{operations:true,fleet:true}),n=0,launched=false,assigned=false,grouped=false,privateSteps=0,rawId,alias;
 const events=[];
 for(let i=0;i<170&&s.turn===1&&s.status==='active';i++){
  const p=requiredActors(s)[0];assert.ok(p,'Missing actor in '+s.phase);
  const v=cssResearchView(s,p),own=s.ships.filter(u=>u.owner_id===p&&!u.withdrawn&&!effectiveCondition(trial(u),s.turn).shipDestroyed),ship=own.find(u=>!s.unitPhaseLocks?.[u.id])??own[0];
  let cmd,die=sides=>sides===20?6:Math.min(sides,10);
  if(v.privatePhase){
   privateSteps++;const other=cssResearchView(s,p==='p1'?'p2':'p1');assert.equal(other.privatePhase,undefined);
   cmd={type:'private-phase-complete',taskId:v.privatePhase.id,value:v.privatePhase.choices[0]};
   assert.throws(()=>act(s,p==='p1'?'p2':'p1',cmd));s=JSON.parse(JSON.stringify(s));
  }else if(v.damageChoice)cmd={type:'damage-choice',attackId:v.damageChoice.attackId,value:v.damageChoice.choices[0]};
  else switch(s.phase){
   case 'power':cmd={type:'power',shipId:ship.id};break;
   case 'initiative':cmd={type:'initiative',unitId:own.find(u=>trial(u).initiative?.turn!==s.turn).id};die=()=>++n;break;
   case 'ballistic_launch':{
    const o=v.ballisticOptions[0];assert.ok(o);
    const target=o.targets.find(x=>x.id==='b');
    if(o.shipId==='a'&&!launched){
     assert.ok(target);assert.equal(target.label,fake.name);assert.equal(o.stored,6);
     assert.throws(()=>act(s,p,{type:'ballistic-launch',shipId:o.shipId,orders:[{mountId:o.mountId,salvos:[{targetId:'b',count:1,mode:'normal',missileType:'X'}]}]}));
     cmd={type:'ballistic-launch',shipId:o.shipId,orders:[{mountId:o.mountId,salvos:[{targetId:'b',count:3,mode:'saturation'}]}]};launched=true;
    }else cmd={type:'ballistic-launch',shipId:o.shipId,orders:[]};
    break;
   }
   case 'ew_commit':cmd={type:'ew',shipId:ship.id,...(ship.id==='a'?{offensive:{b:8}}:{})};break;
   case 'jump_formation':cmd={type:'jump',shipId:ship.id,open:false};break;
   case 'movement':cmd={type:'movement-done'};break;
   case 'fire_commit':cmd={type:'fire',shipId:ship.id,fire:{shots:ship.id==='b'?['w_06','w_08'].map(mountId=>({shipId:'b',mountId,gun:1,role:'defensive',mode:'Standard'})):[]}};break;
   case 'fire_resolution':{
    const d=v.researchDefence;assert.ok(d);
    const incoming=d.ballisticIncoming[0],a=incoming&&d.reserves.find(r=>incoming.allowedGuns.includes([r.shipId,r.mountId,r.gun].join(':')));
    if(incoming){
     assert.ok(a,'Expected legal reserved gun');assert.equal(incoming.id,alias);
     assert.throws(()=>act(s,p,{type:'defence',assignments:[],directions:{},ballisticAssignments:[{...a,attackId:rawId}]}));
     assigned=true;
    }
    cmd={type:'defence',assignments:[],directions:Object.fromEntries(d.directions.map(x=>[x.id,x.choices[0]])),ballisticDirections:Object.fromEntries(d.ballisticIncoming.filter(x=>x.requiresAspect).map(x=>[x.id,x.aspectChoices[0]])),ballisticAssignments:a?[{...a,attackId:incoming.id}]:[]};
    die=sides=>sides===20?1:Math.min(sides,10);
    break;
   }
   case 'vortex_closure':cmd={type:'vortex',shipId:ship.id,maintain:false};break;
   case 'hangar':cmd={type:'hangar',shipId:ship.id};break;
   default:assert.fail('Unexpected '+s.phase);
  }
  try{s=act(s,p,cmd,die);}catch(e){throw new Error('Phase '+s.phase+' '+p+' '+JSON.stringify(cmd)+': '+e.message,{cause:e});}
  if(s.phase==='ballistic_launch'&&launched){assert.equal(cssResearchView(s,'p2').ballisticSalvos.length,0);assert.equal(cssResearchView(s,'p2').ballisticMarkers.length,0);}
  if(s.ballisticSalvos?.length){
   rawId=s.ballisticSalvos[0].id;alias=s.ballisticSalvos[0].publicCSSId;
   for(const who of ['p1','p2']){
    const view=cssResearchView(s,who);assert.match(alias,/^salvo-/);assert.equal(view.ballisticSalvos[0].id,alias);assert.equal(view.ballisticSalvos[0].mountId,undefined);assert.ok(!JSON.stringify(view.ballisticSalvos).includes(rawId));assert.equal(view.ballisticMarkers[0]?.id??alias,alias);
   }
  }
  const pub=cssPublicEvents(s.journal);events.push(...pub);
  if(pub.some(e=>e.type==='css_grouped_fire'&&e.kind==='ballistic'&&e.attacks.length))grouped=true;
 }
 assert.equal(s.turn,2);assert.ok(launched&&assigned&&grouped,'Missing torpedo lifecycle '+JSON.stringify({launched,assigned,grouped,privateSteps,events}));
 const d=trial(s.ships.find(u=>u.id==='b'));assert.ok(marked(d.condition.damage)>0);assert.ok(marked(d.chameleon.apparentDamage)>0);
 assert.equal(d.chameleon.disguiseHullId,fake.id);assert.equal(d.libraryId,id);
 // The historical Vorchan damage record may omit libraryId. Verify the
 // actual printed system inventories instead of assuming optional metadata.
 assert.deepEqual(Object.keys(d.chameleon.apparentDamage.tracks).sort(),hullProfile(fake.id).scs.systems.map(x=>x.id).sort());
 assert.deepEqual(Object.keys(d.condition.damage.tracks).sort(),real.scs.systems.map(x=>x.id).sort());
 assert.ok(events.some(e=>e.type==='ballistic_launches_revealed'&&e.salvos[0].id===alias));
 assert.ok(!JSON.stringify(events).includes(rawId));
});

import {isBreachingPod} from '../shared/breaching-pod-rules.mjs';
test('actual Dargan: purchased hostile pod is concealed aboard, reveals on contact and uses shared Marine mission rules',t=>{
 let s=fresh(t,{operations:true,fleet:true,pods:true});
 const carrier=s.ships.find(u=>u.id==='a'),target=s.ships.find(u=>u.id==='b'),pod=s.shuttles.find(isBreachingPod),pid=pod.id;
 assert.ok(pid);assert.equal(pod.status,'aboard');
 assert.ok(!cssResearchView(s,'p2').shuttles.some(x=>x.id===pid));
 assert.equal(cssResearchView(s,'p1').shuttles.find(x=>x.id===pid).marineLoaded,true);
 s.phase='hangar';s.locks={};s.unitPhaseLocks={};s.unitPhaseStamp=s.turn+':hangar';
 s=act(s,'p1',{type:'hangar',shipId:'a',launch:[pid]});
 const contact=cssResearchView(s,'p2').shuttles.find(x=>x.id===pid);
 assert.equal(contact.craftType,'centauri-breaching-pod');
 assert.equal(contact.marineLoaded,undefined);assert.equal(contact.originalCarrierId,undefined);assert.equal(contact.carrierId,undefined);
 assert.equal(contact.label,'Centauri Breaching Pod');assert.ok(!JSON.stringify(contact).includes(carrier.label+' ·'));
 // Stage the later approach at the end of a completed legal movement step,
 // as in the shared pod lifecycle tests; not an artificial attachment.
 s.turn=3;s.phase='boarding_approach';s.locks={};s.unitPhaseLocks={};s.unitPhaseStamp='3:boarding_approach';
 const b=s.ships.find(u=>u.id==='b'),p=s.shuttles.find(x=>x.id===pid);
 Object.assign(p,{q:b.q,r:b.r,facing:b.facing,speed:b.speed,movement:{turn:3,remaining:0,spent:0}});
 refreshBattleChameleons(s,effectiveCondition);
 assert.equal(trial(b).chameleon.reveal.reason,'proximity');
 const view=cssResearchView(s,'p1'),opt=view.pods.options.find(x=>x.podId===pid&&x.targetId==='b');
 assert.ok(opt);assert.equal(opt.targetLabel,source.name);
 assert.throws(()=>act(s,'p2',{type:'pod-attach',podId:pid,targetId:'b'}));
 s=act(s,'p1',{type:'pod-attach',podId:pid,targetId:'b'});
 assert.equal(s.shuttles.find(x=>x.id===pid).podAttachment.targetId,'b');
 const visible=cssResearchView(s,'p2').shuttles.find(x=>x.id===pid);
 assert.equal(visible.podAttachment.targetId,'b');assert.equal(visible.podAttachment.structureId,undefined);
 assert.equal(visible.podAttachment.sectionAlreadyDestroyed,undefined);
 assert.equal(visible.marineLoaded,undefined);
 const e=cssPublicEvents(s.journal).find(x=>x.type==='pod_attachment');
 assert.ok(e?.attached);assert.equal(e.targetLabel,undefined);assert.equal(e.structureId,undefined);
 // Replay after reconnection at the next turn's movement initiative.
 s=JSON.parse(JSON.stringify(s));s.turn=4;s.phase='movement';s.unitPhaseStamp='4:movement';s.locks={};s.unitPhaseLocks={};s.unitLocks={};s.unitMoveOrder=[pid,'a','b','c','d'];
 assert.equal(cssResearchView(s,'p1').pods.movement.canDeliver,true);
 assert.equal(cssResearchView(s,'p2').pods.movement,null);
 s=act(s,'p1',{type:'pod-deliver'},()=>1);
 assert.equal(s.shuttles.find(x=>x.id===pid).marineLoaded,false);
 const party=s.boardingParties.find(x=>x.podId===pid);
 assert.equal(party.status,'aboard');
 s.phase='marine_attack';s.unitPhaseStamp='4:marine_attack';s.locks={};
 const mission=cssResearchView(s,'p1').boarding.missions.find(x=>x.partyId===party.id);
 assert.ok(mission?.systems.length);assert.equal(cssResearchView(s,'p2').boarding.missions.length,0);
 const systemId=mission.systems[0].id,before=trial(s.ships.find(x=>x.id==='b')).condition.damage.tracks[systemId].marked;
 assert.throws(()=>act(s,'p2',{type:'marine-sabotage',partyId:party.id,systemId}));
 s=act(s,'p1',{type:'marine-sabotage',partyId:party.id,systemId},()=>1);
 assert.ok(trial(s.ships.find(x=>x.id==='b')).condition.damage.tracks[systemId].marked>before);
 assert.equal(s.boardingParties.find(x=>x.id===party.id).lastMissionTurn,4);
 assert.ok(!cssPublicEvents(s.journal).some(x=>x.type==='marine_security_decision'));
});

import {LARISI,armedShuttleProfile} from '../shared/combat-flyers.mjs';
import {combatFlyerTargeting,flyerAttackId} from '../shared/flyer-fire.mjs';
test('reviewed Decurion Larisi launches, fires at disguised Dargan and spends its single gun through ordinary commands',t=>{
 let s=fresh(t,{operations:true,fleet:true,assault:true});
 const craft=s.shuttles.find(x=>armedShuttleProfile(x)===LARISI),cid=craft.id;
 assert.equal(cssResearchInteractive(s),true);
 const blocked=structuredClone(s);trial(blocked.ships[0]).advancedSystems.tractorReservations={hidden:1};assert.equal(cssResearchInteractive(blocked),false);
 assert.equal(cssResearchView(s,'p2').shuttles.some(x=>x.id===cid),false);
 s.phase='hangar';s.locks={};s.unitPhaseLocks={};s.unitPhaseStamp='1:hangar';
 s=act(s,'p1',{type:'hangar',shipId:'a',launch:[cid],marineLoad:[cid]});
 const visible=cssResearchView(s,'p2').shuttles.find(x=>x.id===cid);
 assert.equal(visible.label,LARISI.name);assert.equal(visible.stats.boxes,9);assert.equal(visible.marineLoaded,undefined);assert.equal(visible.weaponHistory,undefined);
 // Completed movement checkpoint: three hexes from target, outside CSS
 // small-craft reveal radius. Use the real shared targeting and order rules.
 s.turn=2;s.phase='fighter_orders';s.unitPhaseStamp='2:fighter_orders';s.locks={};s.unitPhaseLocks={};s.fighterOrders={};s.flyerOrders={};
 const f=s.shuttles.find(x=>x.id===cid),target=s.ships.find(x=>x.id==='b');
 Object.assign(f,{q:target.q-3,r:target.r,facing:1,motionFacing:1,speed:0,movement:{turn:2,remaining:0,spent:0}});
 assert.equal(combatFlyerTargeting(f,target,{gun:1,turn:2}).ready,true);
 const order={attackerId:cid,targetId:'b',gun:1};
 assert.throws(()=>act(s,'p2',{type:'fighter-orders',orders:[],flyerOrders:[order]}));
 assert.throws(()=>act(s,'p1',{type:'fighter-orders',orders:[],flyerOrders:[order,order]}));
 s=act(s,'p1',{type:'fighter-orders',orders:[],flyerOrders:[order]});
 assert.equal(s.phase,'fire_commit');
 for(const ship of s.ships){const tr=trial(ship);tr.ewAllocation={turn:2,offensive:{},defensive:0,elint:{}};tr.powerAllocation={turn:2,deactivated:[],reactorShutdown:false};}
 for(const ship of s.ships)s=act(s,ship.owner_id,{type:'fire',shipId:ship.id,fire:{shots:[]}});
 const incoming=cssResearchView(s,'p2').researchDefence.incoming.find(x=>x.shipId===cid);
 assert.equal(incoming.mode,'Individual');assert.match(incoming.id,/^craft-decl-/);assert.equal(incoming.weaponId,LARISI.weapon.id);
 assert.ok(!JSON.stringify(incoming).includes(flyerAttackId(cid,2,1)));
 const events=[];
 for(let i=0;i<60&&s.turn===2&&s.status==='active';i++){
  const p=requiredActors(s)[0],v=cssResearchView(s,p),own=s.ships.filter(u=>u.owner_id===p&&!u.withdrawn&&!effectiveCondition(trial(u),s.turn).shipDestroyed),ship=own.find(u=>!s.unitPhaseLocks?.[u.id])??own[0];
  let cmd;
  if(v.privatePhase)cmd={type:'private-phase-complete',taskId:v.privatePhase.id,value:v.privatePhase.choices[0]};
  else if(v.damageChoice)cmd={type:'damage-choice',attackId:v.damageChoice.attackId,value:v.damageChoice.choices[0]};
  else if(s.phase==='fire_resolution')cmd={type:'defence',assignments:[],directions:Object.fromEntries(v.researchDefence.directions.map(d=>[d.id,d.choices[0]]))};
  else if(s.phase==='fighter_aspect')cmd={type:'fighter-aspect',direction:v.fighterAspect.choices[0]};
  else if(s.phase==='vortex_closure')cmd={type:'vortex',shipId:ship.id,maintain:false};
  else if(s.phase==='hangar')cmd={type:'hangar',shipId:ship.id};
  else assert.fail('Unexpected '+s.phase);
  s=act(s,p,cmd,sides=>sides===20?1:sides);
  events.push(...cssPublicEvents(s.journal));
 }
 assert.equal(s.turn,3);
 assert.ok(events.some(e=>e.type==='css_grouped_fire'&&e.attacks.some(x=>x.shipId===cid&&x.hits===1)));
 const final=s.shuttles.find(x=>x.id===cid);assert.equal(final.weaponHistory[1],2);
 assert.equal(cssResearchView(s,'p2').shuttles.find(x=>x.id===cid).weaponHistory,undefined);
 const damage=trial(s.ships.find(u=>u.id==='b'));assert.ok(marked(damage.condition.damage)>0);assert.ok(marked(damage.chameleon.apparentDamage)>0);
});

test('reviewed Olympus magazines launch direct warheads privately and reveal the type only on apparent impact',t=>{
 let s=fresh(t,{operations:true,fleet:true,missiles:true}),n=0,launched=false,seen=[];
 for(let i=0;i<160&&s.turn===1&&s.status==='active';i++){
  const p=requiredActors(s)[0],v=cssResearchView(s,p),own=s.ships.filter(u=>u.owner_id===p&&!u.withdrawn&&!effectiveCondition(trial(u),s.turn).shipDestroyed),ship=own.find(u=>!s.unitPhaseLocks?.[u.id])??own[0];
  let cmd,die=sides=>sides===20?1:sides;
  if(v.privatePhase)cmd={type:'private-phase-complete',taskId:v.privatePhase.id,value:v.privatePhase.choices[0]};
  else if(v.damageChoice)cmd={type:'damage-choice',attackId:v.damageChoice.attackId,value:v.damageChoice.choices[0]};
  else switch(s.phase){
   case 'power':cmd={type:'power',shipId:ship.id};break;
   case 'initiative':cmd={type:'initiative',unitId:own.find(u=>trial(u).initiative?.turn!==s.turn).id};die=()=>++n;break;
   case 'ballistic_launch':{
    const options=v.ballisticOptions.filter(o=>o.shipId==='a');
    assert.ok(options.length>=2);const a=options.find(o=>o.mountId==='w_07').targets.find(t=>t.id==='b'),b=options.find(o=>o.mountId==='w_08').targets.find(t=>t.id==='b');
    assert.equal(a.label,fake.name);assert.deepEqual(a.missileChoices.map(x=>x.code).sort(),['B','F','H']);assert.deepEqual(b.missileChoices.map(x=>x.code).sort(),['A','L']);
    assert.throws(()=>act(s,p,{type:'ballistic-launch',shipId:'a',orders:[{mountId:'w_07',salvos:[{targetId:'b',count:1,mode:'normal',missileType:'M'}]}]}));
    cmd={type:'ballistic-launch',shipId:'a',orders:[{mountId:'w_07',salvos:[{targetId:'b',count:1,mode:'normal',missileType:'H'}]},{mountId:'w_08',salvos:[{targetId:'b',count:1,mode:'normal',missileType:'L'}]}]};launched=true;break;
   }
   case 'ew_commit':cmd={type:'ew',shipId:ship.id};break;
   case 'jump_formation':cmd={type:'jump',shipId:ship.id,open:false};break;
   case 'movement':cmd={type:'movement-done'};break;
   case 'fire_commit':cmd={type:'fire',shipId:ship.id,fire:{shots:[]}};break;
   case 'fire_resolution':assert.ok(v.researchDefence.ballisticIncoming.every(x=>x.munitionLabel==='Missile'&&!Object.hasOwn(x,'missileType')));cmd={type:'defence',assignments:[],directions:Object.fromEntries(v.researchDefence.directions.map(x=>[x.id,x.choices[0]])),ballisticAssignments:[],ballisticDirections:Object.fromEntries(v.researchDefence.ballisticIncoming.filter(x=>x.requiresAspect).map(x=>[x.id,x.aspectChoices[0]]))};break;
   case 'vortex_closure':cmd={type:'vortex',shipId:ship.id,maintain:false};break;
   case 'hangar':cmd={type:'hangar',shipId:ship.id};break;
   default:assert.fail('Unexpected '+s.phase);
  }
  try{s=act(s,p,cmd,die);}catch(e){throw new Error('Phase '+s.phase+' '+p+' '+JSON.stringify(cmd)+': '+e.message,{cause:e});}
  const events=cssPublicEvents(s.journal);seen.push(...events);
  if(cmd.type==='ballistic-launch'){
   assert.deepEqual(cssResearchView(s,'p1').ballisticSalvos.map(x=>x.missileType),['H','L']);
   assert.ok(cssResearchView(s,'p2').ballisticSalvos.every(x=>!Object.hasOwn(x,'missileType')&&!Object.hasOwn(x,'maximumTravelRange')&&!Object.hasOwn(x,'mountId')));
   const launchedEvent=events.find(e=>e.type==='ballistic_launches_revealed');assert.equal(launchedEvent.salvos.length,2);assert.ok(launchedEvent.salvos.every(x=>!Object.hasOwn(x,'missileType')));
   assert.deepEqual(cssPublicEvents(events),events);
   assert.equal(trial(s.ships.find(u=>u.id==='a')).ballisticLaunchers.w_07.missileCounts.H,1);
   assert.equal(trial(s.ships.find(u=>u.id==='a')).ballisticLaunchers.w_07.missileCounts.F,1);
  }
 }
 assert.equal(s.turn,2);assert.ok(launched);
 const impact=seen.find(e=>e.type==='css_grouped_fire'&&e.kind==='ballistic'&&e.attacks.length);
 assert.ok(impact);assert.deepEqual(impact.attacks.filter(x=>x.hits>0).map(x=>x.missileType).sort(),['H','L']);
 assert.ok(impact.attacks.every(x=>/^salvo-/.test(x.salvoId)));
 const d=trial(s.ships.find(u=>u.id==='b'));assert.ok(marked(d.condition.damage)>0);assert.ok(marked(d.chameleon.apparentDamage)>0);
});

test('reviewed Olympus launches piercing missile against actual Dargan through private commands',t=>{
 let s=fresh(t,{operations:true,fleet:true,missiles:true,piercing:true}),n=0,launched=false,seen=[],location=0;
 for(let i=0;i<170&&s.turn===1&&s.status==='active';i++){
  const p=requiredActors(s)[0],v=cssResearchView(s,p),own=s.ships.filter(u=>u.owner_id===p&&!u.withdrawn&&!effectiveCondition(trial(u),s.turn).shipDestroyed),ship=own.find(u=>!s.unitPhaseLocks?.[u.id])??own[0];
  let cmd,die=(sides,ctx={})=>sides===20&&/Location/i.test(ctx.label??'')?1+(location++%20):1;
  if(v.privatePhase){assert.equal(cssResearchView(s,p==='p1'?'p2':'p1').privatePhase,undefined);cmd={type:'private-phase-complete',taskId:v.privatePhase.id,value:v.privatePhase.choices[0]};s=JSON.parse(JSON.stringify(s));}
  else if(v.damageChoice)cmd={type:'damage-choice',attackId:v.damageChoice.attackId,value:v.damageChoice.choices[0]};
  else switch(s.phase){
   case 'power':cmd={type:'power',shipId:ship.id};break;
   case 'initiative':cmd={type:'initiative',unitId:own.find(u=>trial(u).initiative?.turn!==s.turn).id};die=()=>++n;break;
   case 'ballistic_launch':{
    const a=v.ballisticOptions.find(o=>o.shipId==='a'&&o.mountId==='w_07'),target=a?.targets.find(t=>t.id==='b');
    assert.ok(target?.missileChoices.some(x=>x.code==='P'));assert.equal(target.label,fake.name);
    cmd={type:'ballistic-launch',shipId:'a',orders:[{mountId:'w_07',salvos:[{targetId:'b',count:1,mode:'normal',missileType:'P'}]}]};launched=true;break;
   }
   case 'ew_commit':cmd={type:'ew',shipId:ship.id,...(ship.id==='a'?{offensive:{b:4}}:{})};break;
   case 'jump_formation':cmd={type:'jump',shipId:ship.id,open:false};break;
   case 'movement':cmd={type:'movement-done'};break;
   case 'fire_commit':cmd={type:'fire',shipId:ship.id,fire:{shots:[]}};break;
   case 'fire_resolution':cmd={type:'defence',assignments:[],directions:Object.fromEntries(v.researchDefence.directions.map(x=>[x.id,x.choices[0]])),ballisticAssignments:[],ballisticDirections:Object.fromEntries(v.researchDefence.ballisticIncoming.filter(x=>x.requiresAspect).map(x=>[x.id,x.aspectChoices[0]]))};break;
   case 'vortex_closure':cmd={type:'vortex',shipId:ship.id,maintain:false};break;
   case 'hangar':cmd={type:'hangar',shipId:ship.id};break;
   default:assert.fail('Unexpected '+s.phase);
  }
  s=act(s,p,cmd,die);seen.push(...cssPublicEvents(s.journal));
  if(cmd.type==='ballistic-launch'){
   assert.equal(cssResearchView(s,'p1').ballisticSalvos[0].missileType,'P');
   assert.equal(cssResearchView(s,'p2').ballisticSalvos[0].missileType,undefined);
  }
 }
 assert.equal(s.turn,2);assert.ok(launched);
 const attack=seen.find(e=>e.type==='css_grouped_fire'&&e.kind==='ballistic'&&e.attacks.some(a=>a.missileType==='P'));
 assert.ok(attack);const d=trial(s.ships.find(u=>u.id==='b'));
 assert.ok(marked(d.condition.damage)>0);assert.ok(marked(d.chameleon.apparentDamage)>0);
});


test('reviewed Olympus launches Flash missile against actual Dargan through private commands',t=>{
 let s=fresh(t,{operations:true,fleet:true,missiles:true}),n=0,launched=false,seen=[],location=0;
 for(let i=0;i<160&&s.turn===1&&s.status==='active';i++){
  const p=requiredActors(s)[0],v=cssResearchView(s,p),own=s.ships.filter(u=>u.owner_id===p&&!u.withdrawn&&!effectiveCondition(trial(u),s.turn).shipDestroyed),ship=own.find(u=>!s.unitPhaseLocks?.[u.id])??own[0];
  let cmd,die=(sides,ctx={})=>sides===20&&/Location/i.test(ctx.label??'')?1+(location++%20):1;
  if(v.privatePhase)cmd={type:'private-phase-complete',taskId:v.privatePhase.id,value:v.privatePhase.choices[0]};
  else if(v.damageChoice)cmd={type:'damage-choice',attackId:v.damageChoice.attackId,value:v.damageChoice.choices[0]};
  else switch(s.phase){
   case 'power':cmd={type:'power',shipId:ship.id};break;
   case 'initiative':cmd={type:'initiative',unitId:own.find(u=>trial(u).initiative?.turn!==s.turn).id};die=()=>++n;break;
   case 'ballistic_launch':{
    const options=v.ballisticOptions.filter(o=>o.shipId==='a');
    assert.ok(options.length>=2);const a=options.find(o=>o.mountId==='w_07').targets.find(t=>t.id==='b'),b=options.find(o=>o.mountId==='w_08').targets.find(t=>t.id==='b');
    assert.equal(a.label,fake.name);assert.deepEqual(a.missileChoices.map(x=>x.code).sort(),['B','F','H']);assert.deepEqual(b.missileChoices.map(x=>x.code).sort(),['A','L']);
    assert.throws(()=>act(s,p,{type:'ballistic-launch',shipId:'a',orders:[{mountId:'w_07',salvos:[{targetId:'b',count:1,mode:'normal',missileType:'M'}]}]}));
    cmd={type:'ballistic-launch',shipId:'a',orders:[{mountId:'w_07',salvos:[{targetId:'b',count:1,mode:'normal',missileType:'F'}]}]};launched=true;break;
   }
   case 'ew_commit':cmd={type:'ew',shipId:ship.id};break;
   case 'jump_formation':cmd={type:'jump',shipId:ship.id,open:false};break;
   case 'movement':cmd={type:'movement-done'};break;
   case 'fire_commit':cmd={type:'fire',shipId:ship.id,fire:{shots:[]}};break;
   case 'fire_resolution':assert.ok(v.researchDefence.ballisticIncoming.every(x=>x.munitionLabel==='Missile'&&!Object.hasOwn(x,'missileType')));cmd={type:'defence',assignments:[],directions:Object.fromEntries(v.researchDefence.directions.map(x=>[x.id,x.choices[0]])),ballisticAssignments:[],ballisticDirections:Object.fromEntries(v.researchDefence.ballisticIncoming.filter(x=>x.requiresAspect).map(x=>[x.id,x.aspectChoices[0]]))};break;
   case 'vortex_closure':cmd={type:'vortex',shipId:ship.id,maintain:false};break;
   case 'hangar':cmd={type:'hangar',shipId:ship.id};break;
   default:assert.fail('Unexpected '+s.phase);
  }
  try{s=act(s,p,cmd,die);}catch(e){throw new Error('Phase '+s.phase+' '+p+' '+JSON.stringify(cmd)+': '+e.message,{cause:e});}
  const events=cssPublicEvents(s.journal);seen.push(...events);
  if(cmd.type==='ballistic-launch'){
   assert.deepEqual(cssResearchView(s,'p1').ballisticSalvos.map(x=>x.missileType),['F']);
   assert.ok(cssResearchView(s,'p2').ballisticSalvos.every(x=>!Object.hasOwn(x,'missileType')&&!Object.hasOwn(x,'maximumTravelRange')&&!Object.hasOwn(x,'mountId')));
   const launchedEvent=events.find(e=>e.type==='ballistic_launches_revealed');assert.equal(launchedEvent.salvos.length,1);assert.ok(launchedEvent.salvos.every(x=>!Object.hasOwn(x,'missileType')));
   assert.deepEqual(cssPublicEvents(events),events);
   assert.equal(trial(s.ships.find(u=>u.id==='a')).ballisticLaunchers.w_07.missileCounts.H,2);
   assert.equal(trial(s.ships.find(u=>u.id==='a')).ballisticLaunchers.w_07.missileCounts.F,undefined);
  }
 }
 assert.equal(s.turn,2);assert.ok(launched);
 const impact=seen.find(e=>e.type==='css_grouped_fire'&&e.kind==='ballistic'&&e.attacks.length);
 assert.ok(impact);assert.deepEqual(impact.attacks.filter(x=>x.hits>0).map(x=>x.missileType).sort(),['F']);
 assert.ok(impact.attacks.every(x=>/^salvo-/.test(x.salvoId)));
 const d=trial(s.ships.find(u=>u.id==='b'));assert.ok(marked(d.condition.damage)>0);assert.ok(marked(d.chameleon.apparentDamage)>0);
});

import {PRIMUS} from '../shared/primus.mjs';
import {RAZARIK_FLIGHT_DATA} from '../shared/fighter-catalog.mjs';
import {incomingBallisticShips,resolveBallisticShipTier} from '../shared/ballistic-ship-tier.mjs';
import {activeSmallCraft} from '../shared/small-craft-state.mjs';
import {completeCSSGroupedDamage} from '../shared/chameleon-private-phase.mjs';
test('purchased Razarik flight launches through CSS commands and resolves independent torpedoes against actual Dargan',t=>{
 let s=fresh(t,{operations:true,fleet:true,razarik:true}),carrier=s.ships.find(u=>u.id==='a');
 const f=s.fighterFlights.find(u=>u.carrierId==='a'),weapon=RAZARIK_FLIGHT_DATA.ammunitionWeapon.id;
 assert.ok(f);applyHangar(s,carrier,{launchFighters:[f.id]});
 // Verified completed launch checkpoint, after the next turn's power and
 // initiative; exercise the ordinary server launch command and impact tier.
 s.turn=2;s.phase='ballistic_launch';s.unitPhaseStamp='2:ballistic_launch';s.unitPhaseLocks={};s.locks={};s.ballisticSalvos=[];s.ballisticOrders=[];
 for(const u of s.ships){trial(u).ewAllocation={turn:2,offensive:{},defensive:0,elint:{}};trial(u).powerAllocation={turn:2,deactivated:[],reactorShutdown:false};}
 const target=s.ships.find(u=>u.id==='b');
 Object.assign(f,{q:target.q-4,r:target.r,facing:1,motionFacing:1,status:'deployed',speed:0});
 assert.equal(cssResearchInteractive(s),true);
 const launch=cssResearchView(s,'p1').ballisticOptions.find(o=>o.shipId===f.id&&o.mountId===weapon);
 assert.ok(launch?.targets.some(x=>x.id==='b'&&x.label===fake.name));
 const before=f.fighters.reduce((n,x)=>n+(x.ammunition?.[weapon]??0),0);
 const cmd={type:'ballistic-launch',shipId:f.id,orders:[{mountId:weapon,salvos:[{targetId:'b',count:2,mode:'normal'}]}]};
 assert.throws(()=>act(s,'p2',cmd));
 s=act(s,'p1',cmd);
 const fired=s.fighterFlights.find(u=>u.id===f.id);
 assert.equal(fired.fighters.reduce((n,x)=>n+(x.ammunition?.[weapon]??0),0),before-2);
 assert.equal(s.ballisticSalvos.length,2);
 const own=cssResearchView(s,'p1'),enemy=cssResearchView(s,'p2');
 assert.equal(own.ballisticSalvos.length,2);assert.equal(enemy.ballisticSalvos.length,2);
 assert.ok(enemy.ballisticSalvos.every(x=>x.weaponId===weapon&&/^salvo-/.test(x.id)&&!Object.hasOwn(x,'mountId')&&!Object.hasOwn(x,'sourceSnapshot')));
 assert.ok(enemy.fighterFlights.find(u=>u.id===f.id).fighters.every(x=>!Object.hasOwn(x,'ammunition')));
 s.phase='fire_resolution';s.defences=[{playerId:'p1',defence:{assignments:[]},ballistic:{assignments:[],directions:{}}},{playerId:'p2',defence:{assignments:[]},ballistic:{assignments:[],directions:{}}}];s.declarations=[];s.fighterOrders={};s.lastHexEntry={};
 const units=()=>[...s.ships,...activeSmallCraft(s)];
 for(const e of incomingBallisticShips(s,units(),'p2'))if(e.aspect.requiresChoice)s.defences[1].ballistic.directions[e.salvo.id]=e.aspect.choices[0];
 const dice=sides=>sides===20?1:sides;
 let done=false;
 for(let k=0;k<20&&!done;k++){
  done=resolveBallisticShipTier(s,units(),dice);
  if(!done){const task=s.privatePhaseTask;s=JSON.parse(JSON.stringify(s));completeCSSGroupedDamage(s,task.actorId,{type:'private-phase-complete',taskId:task.id,value:task.choices[0]});}
 }
 assert.equal(done,true);
 const d=trial(s.ships.find(u=>u.id==='b'));
 assert.ok(marked(d.condition.damage)>0);assert.ok(marked(d.chameleon.apparentDamage)>0);
 const event=cssPublicEvents(s.journal).find(e=>e.type==='css_grouped_fire'&&e.kind==='ballistic');
 assert.equal(event.attacks.length,2);assert.ok(event.attacks.every(a=>a.shipId===f.id&&a.hits===1));
 assert.ok(!JSON.stringify(event).includes(id));assert.ok(!JSON.stringify(event).includes('sourceSnapshot'));
});

import {cssRealEquipmentSupported} from '../shared/chameleon-equipment-scope.mjs';
import {initialiseAdvancedState} from '../shared/advanced-ship-state.mjs';
import {initialiseCSSDefences,recordCSSAdaptiveExposures} from '../shared/chameleon-defences.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
test('CSS stage 3 admits reviewed real adaptive state and protects independent apparent state',t=>{
 const s=fresh(t,{operations:true,fleet:true}),h=hullProfile('minbari-white-star-v3-2e-sf');
 assert.ok(h.adaptiveArmour);
 const advanced=initialiseAdvancedState(h);
 assert.equal(cssRealEquipmentSupported(h,advanced),true);
 assert.equal(cssRealEquipmentSupported(h,{...advanced,tractorReservations:{forged:1}}),false);
 // Use actual reviewed equipment state for the independent apparent record.
 const d=trial(s.ships.find(x=>x.id==='b'));
 d.chameleon=initialiseCSSDefences({...d.chameleon,disguiseHullId:h.id,apparentDamage:newCondition(h.id).damage},h);
 d.chameleon=recordCSSAdaptiveExposures(d.chameleon,[{attackId:'stage3-private-exposure',weaponCategory:'particle',damageBeforeArmour:5}],1);
 s.turn=2;s.phase='ew_commit';
 assert.equal(cssResearchInteractive(s),true);
 const enemy=cssResearchView(s,'p1'),owner=cssResearchView(s,'p2');
 assert.ok(enemy.ships.find(x=>x.id==='b').public_state.advancedDefence);
 assert.equal(enemy.ships.find(x=>x.id==='b').private_state,undefined);
 assert.ok(!JSON.stringify(enemy).includes('stage3-private-exposure'));
 assert.ok(JSON.stringify(owner).includes('stage3-private-exposure'));
});

import {tractorOptions,commitTractorOrders,resolveTractorOrders} from '../shared/battle-tractors.mjs';
test('CSS tractor options use ordinary mechanics but never offer a concealed endpoint',t=>{
 const s=fresh(t,{operations:true,fleet:true}),source=s.ships.find(x=>x.id==='a'),visible=s.ships.find(x=>x.id==='c'),hidden=s.ships.find(x=>x.id==='b');
 // A source with a verified installed tractor, with a generous test reserve.
 const h=hullProfile('minbari-white-star-v3-2e-sf'),a=trial(source);
 Object.assign(a,{libraryId:h.id,condition:newCondition(h.id),advancedSystems:initialiseAdvancedState(h),powerAllocation:{turn:1,deactivated:[],reactorShutdown:false}});
 a.advancedSystems.tractorReservations={tractor:100};
 Object.assign(trial(visible),{libraryId:h.id,condition:newCondition(h.id),advancedSystems:initialiseAdvancedState(h),powerAllocation:{turn:1,deactivated:[],reactorShutdown:false}});
 Object.assign(source,{q:4,r:4,facing:0,speed:0});Object.assign(visible,{q:4,r:4,facing:0,speed:0});Object.assign(hidden,{q:4,r:4,facing:0,speed:0});
 s.phase='link_unlink';s.tractorOrders={};
 const option=tractorOptions(s,'p1').find(x=>x.sourceId==='a');
 assert.ok(option);assert.ok(option.choices.some(x=>x.targetId==='c'));assert.ok(!option.choices.some(x=>x.targetId==='b'));
 assert.throws(()=>commitTractorOrders(s,'p1',{attach:[{sourceId:'a',beamId:'tractor',targetId:'b'}]}));
 commitTractorOrders(s,'p1',{attach:[{sourceId:'a',beamId:'tractor',targetId:'c'}],consent:['c']});
 if(tractorOptions(s,'p2').length)commitTractorOrders(s,'p2',{});
 resolveTractorOrders(s);
 assert.equal(s.tractorLinks[0].targetId,'c');
 assert.equal(s.tractorLinks[0].requiredPower,Math.ceil(hullProfile(trial(visible).libraryId).rammingFactor/4));
 const view=cssResearchView(s,'p2');
 assert.ok(view.tractorLinks.some(l=>l.sourceId==='a'&&l.targetId==='c'));
 assert.ok(view.tractorLinks.every(l=>!Object.hasOwn(l,'allocatedPower')&&!Object.hasOwn(l,'requiredPower')));
});

import {prepareCSSPrivateStart} from '../worker/chameleon-admission.mjs';
import {CSS_PRIVATE_START_ENABLED} from '../worker/chameleon-release-policy.mjs';
import {validatePrivateFleet} from '../shared/private-fleet.mjs';
test('server admission preflights actual Dargan without activating production or allowing hidden client state',t=>{
 // Source record is verified for this test only; no catalogue or production
 // activation modification is made. Purchase checks use the real validators.
 const candidate={...real,selectable:true,automaticCombatReady:true};
 setClientBattleHulls([candidate]);t.after(()=>setClientBattleHulls());
 const game={id:'g',status:'setup',turn:1,revision:3,host_id:'p1',private_fleets:1,mode:'multiplayer',map_preset:'standard',map_environment:'normal-space',terrain_type:'clear-space',terrain_hazards:[]};
 const mk=(uid,owner,h,q,r,facing,programmed=false)=>({id:uid,game_id:'g',owner_id:owner,label:h.name,q,r,facing,speed:0,public_state_json:'{}',private_state_json:JSON.stringify({trial:{...newVorchanTrialState(uid,owner,q,r,facing),libraryId:h.id,shipDataRevision:h.dataRevision,fighterFlights:{},...(programmed?{chameleonDisguiseHullId:fake.id,chameleonDefenderPreferences:['sensors']}: {})}})});
 const rows=[mk('a','p1',fake,3,14,0),mk('b','p2',candidate,9,8,3,true),mk('c','p1',fake,2,14,0),mk('d','p2',fake,10,8,3)];
 const body={expectedRevision:3},input={rows,members,game,body,actorId:'p1'};
 assert.equal(CSS_PRIVATE_START_ENABLED,false);
 assert.throws(()=>prepareCSSPrivateStart({...input,actorId:'p2'}));
 assert.throws(()=>prepareCSSPrivateStart({...input,game:{...game,private_fleets:0}}));
 assert.throws(()=>prepareCSSPrivateStart({...input,body:{...body,cssInteractiveResearch:2}}));
 assert.throws(()=>prepareCSSPrivateStart({...input,rows:rows.map(r=>r.id==='b'?mk('b','p2',candidate,9,8,3):r)}));
 const entry={ownerId:'p2',catalogId:candidate.id,q:9,r:8,facing:3,speed:0,fighterFlights:{}};
 assert.throws(()=>validatePrivateFleet([entry],members,'p2','standard','free'));
 assert.throws(()=>validatePrivateFleet([{...entry,chameleon:{}}],members,'p2','standard','free',{allowCSS:true}));
 const s=prepareCSSPrivateStart(input);
 assert.equal(s.cssInteractiveResearch,2);assert.equal(cssResearchInteractive(s),true);
 assert.equal(cssResearchView(s,'p1').ships.find(x=>x.id==='b').public_state.libraryId,fake.id);
 assert.ok(!JSON.stringify(cssResearchView(s,'p1')).includes(id));
 assert.equal(cssResearchView(s,'p2').ships.find(x=>x.id==='b').private_state.trial.libraryId,id);
});

test('apparent defensive power on the next turn is visible without consulting stale EW or real equipment',t=>{
 const s=fresh(t,{operations:true,fleet:true}),h=hullProfile('minbari-white-star-v3-2e-sf'),d=trial(s.ships.find(x=>x.id==='b'));
 d.chameleon=initialiseCSSDefences({...d.chameleon,disguiseHullId:h.id,apparentDamage:newCondition(h.id).damage},h);
 d.ewAllocation={turn:1,offensive:{},defensive:0,elint:{}};
 d.powerAllocation={turn:2,deactivated:[],reactorShutdown:false};
 d.chameleon.apparentDefences.powerTurn=2;
 d.chameleon.apparentDefences.deactivated=['shield_port'];
 s.turn=2;s.phase='initiative';
 const shown=cssResearchView(s,'p1').ships.find(x=>x.id==='b');
 assert.equal(shown.public_state.libraryId,h.id);
 assert.equal(shown.public_state.advancedDefence.shields.find(x=>x.id==='shield_port').strength,0);
 assert.ok(shown.public_state.advancedDefence.shields.find(x=>x.id==='shield_starboard').strength>0);
 assert.equal(shown.private_state,undefined);
});

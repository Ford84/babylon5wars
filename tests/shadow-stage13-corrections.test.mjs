import test from 'node:test';
import assert from 'node:assert/strict';
import {createBattle,battleView} from '../shared/automated-battle.mjs';
import {SCENARIOS,seededDie} from '../scripts/ai-battle-simulation.mjs';
import {hullModel,hullAssets,tacticalHullModel,SHOWCASE_MODELS} from '../shared/ship-assets.mjs';
import {validateTelepathyScenario,shadowTelepathOptions,commitShadowTelepath,refreshShadowTelepathy} from '../shared/shadow-special-battle.mjs';
import {launchFighterGroup} from '../shared/partial-fighter-launch.mjs';
import {newFighterMovement,moveFighter,fighterCombatPivot} from '../shared/small-craft-movement.mjs';
import {newAncientTelepathState,ancientTelepathCommandDamage,effectivePsi,telepathAttack,telepathControl,updateTelepathLock} from '../shared/telepathic-attacks.mjs';
import {shadowTargetProfile} from '../shared/shadow-special-scenarios.mjs';
const players=['red','blue'].map(user_id=>({user_id,role:'player'})),type='centauri-sentri-v3-2e-sf';
const cfg={agreed:true,telepaths:[],pilots:[{unitId:'r1',compatible:true,nativeShadowCPU:false,rating:2}],fighterTelepaths:[{carrierId:'b1',flightType:type,flightNumber:1,slot:2,kind:'ordinary',rating:8,location:'cockpit'}]};
function make(c=cfg){const rows=SCENARIOS['shadow-carrier'].rows();rows[1].private_state.trial.fighterFlights={[type]:1};return createBattle(rows,players,'standard',{operations:true,combatFlow:'automatic',initialDie:seededDie(57),scenario:{shadowTelepathyScenario:c}});}
test('Dreadnoughts use Double Cruiser, Carriers use the enlarged Cruiser mesh',()=>{
 const url='/models/ships/shadow-cruiser.glb.gz';for(const id of ['shadow-dreadnought-v2-2e-sf','shadow-dreadnought-v2-2e-sf-primordial']){assert.equal(hullModel(id).url,url);assert.equal(hullModel(id).assembly.length,2);assert.equal(hullAssets(id).modelUrl,url);assert.equal(tacticalHullModel({public_state:{libraryId:id}}).url,url);assert.equal(hullModel(id).mapSize,17.5);assert.equal(hullModel(id).previewSize,35);assert.ok(SHOWCASE_MODELS.some(x=>x.id===id&&x.url===url));}
 for(const id of ['shadow-carrier-v2-2e-sf','shadow-carrier-v2-2e-sf-primordial']){const m=hullModel(id);assert.equal(m.url,'/models/ships/shadow-cruiser.glb.gz');assert.equal(m.mapSize,21.875);assert.equal(m.previewSize,43.75);}
});
test('purchased fighter telepath stays with airframe through partial launch, preserves hidden identity, locks and loses lock on damage',()=>{
 const s=make(),f=s.fighterFlights.find(x=>x.carrierId==='b1'&&x.flightType===type),carrier=s.ships.find(x=>x.id==='b1'),id=f.fighters.find(x=>x.slot===2).shadowTelepathId;
 assert.equal(s.shadowTelepaths.scenarioPoints.blue,400);assert.equal(s.scenario.shadowTelepathyScenario,undefined);
 s.phase='telepathic_attacks';assert.deepEqual(shadowTelepathOptions(s,'blue'),[]);
 const deployed=launchFighterGroup(s,carrier,{flightId:f.id,slots:[2]},()=>{});assert.notEqual(deployed.id,f.id);assert.equal(deployed.fighters[0].shadowTelepathId,id);
 const options=shadowTelepathOptions(s,'blue');assert.equal(options[0].unitId,id);assert.equal(options[0].targets[0].threshold,6);assert.deepEqual(shadowTelepathOptions(s,'red'),[]);
 assert.equal(battleView(s,'red').fighterFlights.find(x=>x.id===deployed.id).fighters[0].shadowTelepathId,undefined);
 commitShadowTelepath(s,'blue',{unitId:id,targetId:'r1'},()=>1);
 assert.equal(s.shadowTelepaths.states[id].lock.psi,6);
 assert.equal(s.ships[0].private_state.trial.condition.damage.shadowTelepathy.weaponsBlocked,true);
 deployed.fighters[0].damage=1;refreshShadowTelepathy(s);assert.equal(s.shadowTelepaths.states[id].status,'disabled');
 assert.equal(s.ships[0].private_state.trial.condition.damage.shadowTelepathy.weaponsBlocked,true);
 s.turn=2;refreshShadowTelepathy(s);assert.equal(s.ships[0].private_state.trial.condition.damage.shadowTelepathy.weaponsBlocked,false);
});
test('invalid fighter slot, duplicate purchase, navigator without seat and forged Vorlon rejected',()=>{
 for(const patch of [{slot:7},{flightNumber:2},{location:'navigator'},{kind:'vorlon',rating:15}])assert.throws(()=>make({...cfg,fighterTelepaths:[{...cfg.fighterTelepaths[0],...patch}]}));
 assert.throws(()=>make({...cfg,fighterTelepaths:[...cfg.fighterTelepaths,...cfg.fighterTelepaths]}));
 assert.throws(()=>validateTelepathyScenario({...cfg,telepaths:[{unitId:'b1',kind:'triad',rating:20,location:'off-board'}]}));
});
test('fighter straight-line control rejects movement manoeuvres and combat pivots only for attacking turn',()=>{
 const f=make().fighterFlights.find(x=>x.carrierId==='b1');f.status='deployed';f.speed=1;f.motionFacing=f.facing;newFighterMovement(f,1);f.shadowTelepathControl={turn:1,straightLineOnly:true};assert.throws(()=>moveFighter(f,{type:'speed',change:1}));assert.throws(()=>moveFighter(f,{type:'pivot',steps:1}));const n=moveFighter(f,{type:'advance'});assert.equal(n.movement.remaining,0);assert.throws(()=>fighterCombatPivot(n,1));newFighterMovement(n,2);assert.doesNotThrow(()=>moveFighter(n,{type:'speed',change:1}));
});
test('source-specific Ancient profiles preserve normal immunity and apply actual exception ratings',()=>{
 const ancient=shadowTargetProfile({integratedPilot:true,telepathyCompatible:true,pilotPsi:0}),native=shadowTargetProfile({integratedPilot:true,primordial:true});
 assert.throws(()=>newAncientTelepathState({kind:'triad',scenarioAuthorised:true}));
 const tri=newAncientTelepathState({kind:'triad',scenarioAuthorised:true,reviewedSource:true});
 assert.equal(effectivePsi(tri,ancient),20);assert.equal(effectivePsi(tri,native),10);assert.equal(effectivePsi(tri,{integratedPilot:false}),0);
 const source={id:'offboard',owner_id:'red'},target={id:'shadow',owner_id:'blue',q:900,r:900,facing:1};
 const result=telepathAttack({state:tri,source,target,targetProfile:ancient,turn:1,phase:'telepathic_attacks',actorId:'red',scenarioAuthorised:true,roll:20});
 assert.equal(result.state.lock.psi,20);assert.ok(updateTelepathLock({state:result.state,source,target,turn:1}).lock);
 const mind=newAncientTelepathState({kind:'mindrider',scenarioAuthorised:true,reviewedSource:true,primordialRating:5});
 assert.equal(effectivePsi(mind,ancient),15);assert.equal(effectivePsi(mind,native),5);
 assert.throws(()=>newAncientTelepathState({kind:'mindrider',scenarioAuthorised:true,reviewedSource:true,primordialRating:6}));
 const attack=(state)=>telepathAttack({state,source:{...source,q:0,r:0,facing:1},target:{...target,q:2,r:0},targetProfile:ancient,turn:1,phase:'telepathic_attacks',actorId:'red',scenarioAuthorised:true,roll:1});
 assert.equal(telepathControl(attack(mind).state,1).autonomous,false);assert.equal(telepathControl(attack(ancientTelepathCommandDamage(mind,true)).state,1).autonomous,true);
});

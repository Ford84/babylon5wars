import test from 'node:test';
import assert from 'node:assert/strict';
import {createBattle,executeBattle,requiredActors} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {aiObservation,decideBasicAI,AI_LIMITS} from '../shared/battle-ai.mjs';
import {opponentBehaviour,isOpponentBehaviour} from '../shared/opponent-behaviour.mjs';
import {lobbyRoute} from '../worker/lobby-routes.mjs';
import {gameBoard} from '../worker/game-access.mjs';
const players=[{user_id:'p1',role:'host'},{user_id:'bot',role:'passive'}];
function rows(){return [{id:'a',owner_id:'p1',label:'Alpha',q:3,r:10,facing:0},{id:'b',owner_id:'bot',label:'Beta',q:6,r:7,facing:3}].map(x=>({...x,private_state:{trial:newVorchanTrialState(x.id,x.owner_id,x.q,x.r,x.facing)}}));}
const fresh=opponentBehaviour=>createBattle(rows(),players,'standard',{passivePlayerId:'bot',combatFlow:'automatic',opponentBehaviour});
const sequence=values=>{let i=0;return()=>values[i++]??5;};
function comparable(s){const {opponentBehaviour,aiTargets,journal,...rest}=s;return {...rest,journal:journal.filter(e=>e.type!=='ai_decision')};}
test('basic stage 3 preserves passive setup and initiative before tactical EW is enabled',()=>{
 let passive=fresh('passive'),basic=fresh('basic');
 assert.equal(basic.opponentBehaviour,'basic');assert.equal(basic.aiTargets.b,'a');assert.equal(passive.opponentBehaviour,undefined);
 assert.deepEqual(comparable(basic),comparable(passive));
 assert.ok(basic.journal.some(e=>e.type==='ai_decision'&&e.reason==='select-target'));
 assert.throws(()=>executeBattle(basic,'bot',{type:'power'}),/controlled/);
 const apply=(c,values=[])=>{passive=executeBattle(passive,'p1',c,sequence(values));basic=executeBattle(basic,'p1',c,sequence(values));assert.deepEqual(comparable(basic),comparable(passive));};
 apply({type:'power'});
 // Initiative completion automatically enters EW and may commit the AI's
 // tactical allocation. Compare the initial baseline, then test divergence.
 passive=executeBattle(passive,'p1',{type:'initiative'},sequence([2,1,20]));
 basic=executeBattle(basic,'p1',{type:'initiative'},sequence([2,1,20]));
 assert.equal(basic.phase,passive.phase);assert.deepEqual(basic.moveOrder,passive.moveOrder);
 assert.ok(basic.ships.find(x=>x.id==='b').private_state.trial.ewAllocation.offensive.a>0);
 assert.ok(basic.journal.some(e=>e.type==='ai_decision'));
 assert.equal(passive.journal.some(e=>e.type==='ai_decision'),false);
});
test('production observation exposes only own state and allowlisted visible enemy facts',()=>{
 const s=fresh('basic'),own=s.ships[1],enemy=s.ships[0];
 enemy.private_state.trial.ewAllocation={secret:'private-ew'};
 s.declarations=[{privateOrder:'secret-fire'}];
 s.fighterOrders={p1:[{privateOrder:'secret-fighter'}]};
 s.ewSnapshot=[{secret:'secret-snapshot'}];
 const view=aiObservation(s,'bot',own,'fire');
 assert.equal(view.ownShip.id,'b');assert.notEqual(view.ownShip,own);
 assert.equal(view.enemies[0].id,'a');
 assert.equal(view.enemies[0].private_state,undefined);
 assert.equal(view.enemies[0].public_state,undefined);
 assert.doesNotMatch(JSON.stringify(view),/private-ew|secret-fire|secret-fighter|secret-snapshot/);
 view.ownShip.q=99;assert.notEqual(own.q,99);
 assert.equal(aiObservation(s,'bot',enemy,'fire').ownShip,null);
 assert.deepEqual(decideBasicAI(view),{command:null,targetId:'a',reason:'retain-target'});
 assert.equal(AI_LIMITS.actionsPerCompletion,500);
});
test('dark matter contacts disclose remembered positions rather than hidden live coordinates',()=>{
 const s=fresh('basic'),own=s.ships[1],enemy=s.ships[0];
 s.scenario.terrainHazards=[{type:'dark-matter-cloud',hexes:[{q:enemy.q,r:enemy.r}]}];
 assert.equal(aiObservation(s,'bot',own,'move').enemies.length,0);
 s.darkMatterContacts={bot:{a:{q:1,r:2,unitClass:'capital',lastSeenTurn:1,current:false}}};
 const contact=aiObservation(s,'bot',own,'move').enemies[0];
 assert.equal(contact.contactOnly,true);assert.equal(contact.q,1);assert.equal(contact.r,2);
 assert.equal(contact.facing,undefined);assert.equal(contact.libraryId,undefined);
});
test('legacy defaults and invalid modes remain safe',()=>{
 assert.equal(opponentBehaviour(undefined),'passive');assert.equal(gameBoard({map_preset:'standard'}).opponent_behaviour,'passive');
 assert.equal(isOpponentBehaviour('basic'),true);assert.equal(isOpponentBehaviour('constructor'),false);
 assert.throws(()=>fresh('unknown'),/Invalid opponent behaviour/);
 assert.throws(()=>createBattle(rows(),players,'standard',{opponentBehaviour:'basic'}),/Invalid opponent behaviour/);
});
test('lobby accepts basic only for solo battles and persists its selection with server-controlled membership',async()=>{
 const batches=[];
 const db={prepare:sql=>({bind:(...args)=>({sql,args})}),batch:async statements=>{batches.push(statements);return [];}};
 const post=body=>lobbyRoute({req:new Request('https://example.test/api/games',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}),db,path:'/api/games',user:{id:'p1'}});
 assert.equal((await post({mode:'multiplayer',opponentBehaviour:'basic'})).status,400);
 assert.equal((await post({mode:'solo-test',opponentBehaviour:'invalid'})).status,400);
 assert.equal(batches.length,0);
 const result=await post({mode:'solo-test',opponentBehaviour:'basic'});
 assert.equal(result.status,201);assert.equal((await result.json()).opponentBehaviour,'basic');
 assert.match(batches[0][0].sql,/opponent_behaviour/);assert.equal(batches[0][0].args.at(-2),'basic');
 assert.equal(batches[0][3].args.at(-1),'passive');assert.equal(batches[0][2].args.at(-1),'disabled:passive');
 const legacy=await post({mode:'solo-test'});assert.equal(legacy.status,201);assert.equal(batches[1][0].args.at(-2),'passive');assert.equal(batches[1][0].args.at(-1),null);
 const dated=await post({mode:'solo-test',opponentBehaviour:'basic',battleYear:2258});assert.equal(dated.status,201);assert.equal((await dated.json()).battleYear,2258);assert.match(batches[2][0].sql,/battle_year/);assert.deepEqual(batches[2][0].args.slice(-2),['basic',2258]);
 assert.equal((await post({mode:'solo-test',battleYear:0})).status,400);assert.equal(batches.length,3);
});

import {validateNpcScenario,npcRelationship,npcHostile,advanceNpcObjectives,assertNpcHostileTargets,npcScenarioStatus,npcHostilePairs,npcMissionGoal,npcScenarioOutcome} from '../shared/battle-ai-scenario.mjs';
const npcMembers=[{user_id:'p1',role:'host'},{user_id:'p2',role:'player'},{user_id:'escort',role:'passive'},{user_id:'raider',role:'passive'}];
const npcShips=[{id:'convoy',owner_id:'p1',q:3,r:10},{id:'guard',owner_id:'escort',q:3,r:11},{id:'escapee',owner_id:'raider',q:6,r:7}];
const npcDraft=()=>({agreed:true,relationships:[{a:'escort',b:'p1',relation:'allied'},{a:'p2',b:'escort',relation:'neutral'}],objectives:[{id:'protect-convoy',ownerId:'escort',type:'protect',shipId:'convoy',untilTurn:3},{id:'escort-convoy',ownerId:'escort',type:'escort',shipId:'convoy',escortId:'guard',destination:{q:5,r:10}},{id:'escape-raiders',ownerId:'raider',type:'escape',shipId:'escapee',destination:{q:6,r:9}}]});
test('NPC scenario relationships are symmetric, non-transitive and hostile by default',()=>{
 const scenario=validateNpcScenario(npcDraft(),npcMembers,npcShips,'standard');
 assert.equal(npcRelationship(scenario,'p1','escort'),'allied');
 assert.equal(npcRelationship(scenario,'escort','p1'),'allied');
 assert.equal(npcRelationship(scenario,'escort','p2'),'neutral');
 assert.equal(npcRelationship(scenario,'p1','p2'),'hostile');
 assert.equal(npcRelationship(scenario,'escort','escort'),'own');
 assert.equal(npcHostile(scenario,'raider','escort'),true);
 assert.equal(npcHostile(scenario,'p1','escort'),false);
 assert.equal(npcHostile(null,'p1','escort'),true);
 assert.equal(validateNpcScenario(undefined,npcMembers,npcShips,'standard'),null);
});
test('NPC scenario rejects duplicate pairs, unknown owners, forged objectives and invalid destinations',()=>{
 const validate=x=>validateNpcScenario(x,npcMembers,npcShips,'standard');
 let d=npcDraft();d.relationships.push({a:'p1',b:'escort',relation:'hostile'});assert.throws(()=>validate(d),/Duplicate/);
 d=npcDraft();d.relationships[0].a='intruder';assert.throws(()=>validate(d),/relationship/);
 d=npcDraft();d.relationships[0].relation='neutral';assert.throws(()=>validate(d),/allied/);
 d=npcDraft();d.objectives[0].ownerId='p1';assert.throws(()=>validate(d),/owner/);
 d=npcDraft();d.objectives[1].escortId='convoy';assert.throws(()=>validate(d),/distinct/);
 d=npcDraft();d.objectives[2].destination.q=-1;assert.throws(()=>validate(d),/destination/);
 d=npcDraft();d.agreed=false;assert.throws(()=>validate(d),/agreed/);
 d=npcDraft();d.objectives[0].untilTurn=0;assert.throws(()=>validate(d),/deadline/);
});
test('NPC objectives evaluate completed turns, escort proximity, arrival and irreversible outcomes',()=>{
 const scenario=validateNpcScenario(npcDraft(),npcMembers,npcShips,'standard');
 const result=(units,completedTurn,previous=[])=>advanceNpcObjectives(scenario,{units,completedTurn},previous);
 const pending=result(npcShips,2);assert.deepEqual(pending.map(x=>x.status),['pending','pending','pending']);
 const arrival=[{...npcShips[0],q:5,r:10},{...npcShips[1],q:5,r:11},{...npcShips[2],q:6,r:9}];
 assert.deepEqual(result([{...arrival[0]},npcShips[1],arrival[2]],2).map(x=>x.status),['pending','pending','achieved']);
 const achieved=result(arrival,3,pending);assert.deepEqual(achieved.map(x=>x.status),['achieved','achieved','achieved']);
 assert.deepEqual(result(arrival.map(u=>({...u,destroyed:true})),4,achieved),achieved);
 const lost=result([{...npcShips[0],public_state:{condition:{shipDestroyed:true}}},npcShips[1],{...npcShips[2],withdrawn:true}],3);
 assert.deepEqual(lost.map(x=>x.status),['failed','failed','failed']);
 assert.deepEqual(result(npcShips,4,lost),lost);
 assert.deepEqual(result(npcShips.slice(1),3).map(x=>x.status),['pending','pending','pending']);
 const captured=result([{...npcShips[0],owner_id:'raider'},...npcShips.slice(1)],3);
 assert.deepEqual(captured.map(x=>x.status),['failed','failed','pending']);
});

test('NPC direct attacks reject allies, neutrals and unknown targets while retaining legacy behaviour',()=>{
 const scenario=validateNpcScenario(npcDraft(),npcMembers,npcShips,'standard');
 assert.doesNotThrow(()=>assertNpcHostileTargets(scenario,'escort',['escapee'],npcShips));
 assert.throws(()=>assertNpcHostileTargets(scenario,'escort',['escapee','convoy'],npcShips),/hostile/);
 assert.throws(()=>assertNpcHostileTargets(scenario,'escort',['unknown'],npcShips),/hostile/);
 assert.throws(()=>assertNpcHostileTargets(scenario,'p2',['guard'],npcShips),/hostile/);
 assert.doesNotThrow(()=>assertNpcHostileTargets(null,'escort',['convoy'],npcShips));
 assert.deepEqual(npcHostilePairs(scenario,['p1','escort']),[]);
 assert.deepEqual(npcHostilePairs(scenario,['p1','raider']),[['p1','raider']]);
});
test('NPC mission goal is separate from enemy targeting and finished objectives are not replanned',()=>{
 const scenario=validateNpcScenario(npcDraft(),npcMembers,npcShips,'standard');
 assert.deepEqual(npcMissionGoal(scenario,'raider',npcShips[2],npcShips),{objectiveId:'escape-raiders',type:'escape',q:6,r:9,radius:0});
 assert.deepEqual(npcMissionGoal(scenario,'escort',npcShips[1],npcShips),{objectiveId:'escort-convoy',type:'escort',q:3,r:10,radius:1});
 assert.equal(npcMissionGoal(scenario,'escort',npcShips[1],[]),null);
 assert.equal(npcMissionGoal(scenario,'p1',npcShips[1],npcShips),null);
 assert.equal(npcMissionGoal(scenario,'raider',npcShips[2],npcShips,[{id:'escape-raiders',status:'achieved'}]),null);
 const result=npcScenarioStatus(scenario,npcShips,3);
 assert.deepEqual(result.changes.map(x=>x.id),['protect-convoy']);
 assert.deepEqual(npcScenarioStatus(scenario,npcShips,4,result.objectives).changes,[]);
});
test('AI observation excludes allied and neutral ships from target ranking, retaining only public positions',()=>{
 const participants=[{user_id:'p1',role:'host'},{user_id:'bot',role:'passive'},{user_id:'neutral',role:'passive'}];
 const fleet=rows(),extra={...structuredClone(fleet[1]),id:'c',owner_id:'neutral',q:8,r:8,label:'Neutral',private_state:{trial:newVorchanTrialState('c','neutral',8,8,3)}};
 const state=createBattle([...fleet,extra],participants,'standard',{operations:true,aiPlayers:{bot:'passive',neutral:'passive'}});
 state.scenario.npcScenario=validateNpcScenario({agreed:true,relationships:[{a:'bot',b:'p1',relation:'allied'},{a:'bot',b:'neutral',relation:'neutral'}],objectives:[]},participants,state.ships,'standard');
 const bot=state.ships.find(s=>s.owner_id==='bot'),o=aiObservation(state,'bot',bot,'fire');
 assert.deepEqual(o.enemies,[]);
 assert.deepEqual(new Set(o.nonHostilePositions.map(x=>x.id)),new Set(['a','c']));
 assert.ok(o.nonHostilePositions.every(x=>!Object.hasOwn(x,'private_state')));
});

test('NPC victory excludes non-combatant neutrals and mission scoring observes its deadline',()=>{
 const draft=npcDraft(),cfg=validateNpcScenario(draft,npcMembers,npcShips,'standard');
 assert.equal(npcScenarioOutcome(cfg,npcMembers.map(m=>m.user_id),['p1','raider'],[],1),null);
 assert.deepEqual(npcScenarioOutcome(cfg,npcMembers.map(m=>m.user_id),['p1','escort'],[],1),{reason:'hostilities-ended',winners:['p1','escort']});
 const missions=validateNpcScenario({...draft,victoryMode:'objectives',turnLimit:5},npcMembers,npcShips,'standard');
 const pending=advanceNpcObjectives(missions,{units:npcShips,completedTurn:2});
 assert.equal(npcScenarioOutcome(missions,npcMembers.map(m=>m.user_id),['p1','escort','raider'],pending,2),null);
 const success=pending.map(x=>({...x,status:x.ownerId==='escort'?'achieved':'failed'}));
 assert.deepEqual(npcScenarioOutcome(missions,npcMembers.map(m=>m.user_id),['p1','escort','raider'],success,4),{reason:'missions-resolved',winners:['escort']});
 assert.deepEqual(npcScenarioOutcome(missions,npcMembers.map(m=>m.user_id),['p1','escort','raider'],pending,5),{reason:'mission-deadline',winners:[]});
 assert.throws(()=>validateNpcScenario({...draft,victoryMode:'objectives',turnLimit:0},npcMembers,npcShips,'standard'),/turn limit/);
});

import {advanceHex} from '../shared/movement-rules.mjs';
test('basic NPC navigates an actual movement phase to an escape destination without attacking its ally',()=>{
 const fleet=rows(),destination=advanceHex(fleet[1],fleet[1].facing);
 let state=createBattle(fleet,players,'standard',{operations:true,combatFlow:'automatic',aiPlayers:{bot:'basic'},scenario:{npcScenario:{agreed:true,relationships:[{a:'p1',b:'bot',relation:'allied'}],objectives:[{id:'leave',ownerId:'bot',type:'escape',shipId:'b',destination}],victoryMode:'objectives',turnLimit:3}}});
 const events=[];let rolls=0;const die=sides=>++rolls%sides+1;
 const act=command=>{state=executeBattle(state,'p1',command,die);events.push(...state.journal);};
 act({type:'power'});act({type:'initiative'});act({type:'ew',defensive:8});
 if(state.phase==='jump_formation')act({type:'jump',open:false});
 if(state.phase==='movement')act({type:'movement-done'});
 // An achieved waypoint is latched during movement, but the engine may
 // still require the ordinary human fire, hangar or other end-of-turn
 // decisions before the next safe victory checkpoint. Drive those real
 // commands rather than assuming a single fire submission ends the turn.
 const finish={
  fire_commit:{type:'fire',fire:{shots:[]}},
  fire_resolution:{type:'defence',assignments:[],directions:{}},
  vortex_closure:{type:'vortex',maintain:false},
  hangar:{type:'hangar'},
  link_unlink:{type:'tractor-orders',attach:[],release:[],consent:[]},
  adjust:{type:'self-repair',shipId:'a',allocations:[]}
 };
 for(let step=0;state.status==='active'&&step<12;step++){
  const command=finish[state.phase];
  assert.ok(command,'Unexpected phase while completing escape mission: '+state.phase);
  act(command);
 }
 assert.ok(events.some(e=>e.type==='ai_decision'&&e.reason==='npc-escape-waypoint'),JSON.stringify(events));
 assert.equal(state.npcObjectiveStatus[0].status,'achieved');
 assert.equal(events.filter(e=>e.type==='npc_objective_resolved'&&e.id==='leave'&&e.status==='achieved').length,1);
 assert.ok(events.filter(e=>e.type==='fire_revealed').every(e=>e.declarations.every(d=>d.fire.shots.every(s=>s.role!=='offensive'))));
 assert.equal(state.status,'finished',JSON.stringify({phase:state.phase,turn:state.turn,required:requiredActors(state),objectives:state.npcObjectiveStatus}));
 assert.deepEqual(state.npcOutcome,{reason:'missions-resolved',winners:['bot']});
 assert.equal(state.winner,'bot');
 assert.equal(state.turn,1);
});
test('objective deadline latches unresolved missions as failed',()=>{
 const scenario=validateNpcScenario({...npcDraft(),victoryMode:'objectives',turnLimit:1},npcMembers,npcShips,'standard');
 const before=npcScenarioStatus(scenario,npcShips,0);
 const after=npcScenarioStatus(scenario,npcShips,1,before.objectives);
 assert.deepEqual(after.objectives.map(o=>o.status),['failed','failed','failed']);
 assert.equal(after.changes.length,3);
});

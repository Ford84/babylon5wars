import test from 'node:test';
import assert from 'node:assert/strict';
import {createBattle,executeBattle,battleView} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {aiObservation,rankAITargets} from '../shared/battle-ai.mjs';
import {aiEWCommand,aiFireCommand,aiReserveBallisticDefence} from '../shared/battle-ai-combat.mjs';
import {validateFireDeclaration} from '../shared/fire-orders.mjs';
import {weaponReadiness} from '../shared/weapon-readiness.mjs';
import {projectTrial} from '../shared/ship-condition.mjs';
const players=[{user_id:'p1',role:'host'},{user_id:'bot',role:'passive'}];
const rows=()=>[{id:'a',owner_id:'p1',q:3,r:10,facing:0},{id:'b',owner_id:'bot',q:6,r:7,facing:3}].map(x=>({...x,label:x.id,private_state:{trial:newVorchanTrialState(x.id,x.owner_id,x.q,x.r,x.facing)}}));
const sequence=values=>{let i=0;return()=>values[i++]??5;};
const fresh=(behaviour='basic')=>createBattle(rows(),players,'standard',{passivePlayerId:'bot',opponentBehaviour:behaviour,combatFlow:'automatic'});
const own=s=>s.ships.find(x=>x.id==='b');
const fire={type:'fire',shipId:'b',fire:{shots:[]}};
const ew={type:'ew',shipId:'b',defensive:0,offensive:{}};
function plan(s,validateShot){
 const o=aiObservation(s,'bot',own(s),'fire');
 return aiFireCommand(o,fire,rankAITargets(o),'a',validateShot?{validateShot}:{}).fire.shots;
}
function ready(behaviour='basic'){
 let s=fresh(behaviour);
 s=executeBattle(s,'p1',{type:'power'});
 s=executeBattle(s,'p1',{type:'initiative'},sequence([2,1,20]));
 s=executeBattle(s,'p1',{type:'ew',defensive:8,offensive:{}});
 if(s.phase==='movement')s=executeBattle(s,'p1',{type:'movement-done'});
 assert.equal(s.phase,'fire_commit');return s;
}
test('EW spends the available pool legally and does not see concealed EW',()=>{
 const s=fresh(),o=aiObservation(s,'bot',own(s),'ew'),command=aiEWCommand(o,ew,'a');
 assert.deepEqual(command.offensive,{a:6});assert.equal(command.defensive,2);
 s.phase='ew_commit';s.ships[0].private_state.trial.ewAllocation={turn:1,defensive:7,offensive:{b:1}};
 assert.equal(aiObservation(s,'bot',own(s),'ew').enemies[0].defensiveEW,undefined);
 s.phase='fire_commit';assert.equal(aiObservation(s,'bot',own(s),'fire').enemies[0].defensiveEW,7);
 assert.deepEqual(aiEWCommand({...o,terrainType:'nebula'},ew,'a').offensive,{});
 assert.equal(aiEWCommand({...o,enemies:[]},ew,'a').defensive,8);
});
test('AI commits all five ready Vorchan guns against a visible forward enemy; passive remains silent',()=>{
 const s=ready(),p=ready('passive');
 const shots=s.declarations.find(x=>x.playerId==='bot').fire.shots;
 assert.equal(shots.length,5);assert.equal(new Set(shots.map(x=>x.mountId+':'+x.gun)).size,5);
 assert.ok(shots.every(x=>x.targetId==='a'&&x.role==='offensive'));
 assert.equal(shots.find(x=>x.mountId==='plasma_forward').rateOfFireTurns,3);
 assert.equal(p.declarations.find(x=>x.playerId==='bot').fire.shots.length,0);
 assert.equal(battleView(s,'p1').declarations.some(x=>x.playerId==='bot'),false);
 const trial=projectTrial(own(s).private_state.trial,s.turn);
 for(const shot of shots)assert.equal(weaponReadiness({trial,turn:s.turn,...shot}).ready,true);
 assert.equal(validateFireDeclaration({playerId:'bot',ships:s.ships,turn:s.turn,fire:{shots}}).shots.length,5);
});
test('damaged, deactivated, uncharged and rear-arc weapons do not fire; validator can reject a candidate',()=>{
 const s=fresh(),t=own(s).private_state.trial;
 assert.equal(plan(s).length,5);
 t.condition.damage.tracks.twin_nose_port.marked=6;
 t.powerAllocation.deactivated=['twin_nose_starboard'];
 t.weaponReadiness.plasma_forward[1].lastFiredTurn=1;
 assert.deepEqual(plan(s),[]);
 const rear=fresh();own(rear).facing=0;assert.deepEqual(plan(rear),[]);
 const rejected=plan(fresh(),shot=>shot.mountId==='plasma_forward');
 assert.equal(rejected.length,1);assert.equal(rejected[0].mountId,'plasma_forward');
});
test('stationary AI attacks resolve through the normal engine and complete the turn',()=>{
 let s=ready();const before=s.turn;
 s=executeBattle(s,'p1',{type:'fire',fire:{shots:[]}},()=>20);
 // No AI action is supplied by the human. Ordinary defence prompts, if any,
 // are still required of the player, as in multiplayer.
 if(s.phase==='fire_resolution'&&s.pending?.length){
  for(let i=0;i<40&&s.phase==='fire_resolution'&&s.pending?.length;i++){
   const p=s.pending[0];s=executeBattle(s,'p1',{type:'damage-choice',attackId:p.attackId,value:p.choices[0]},()=>1);
  }
 }
 assert.ok(s.turn>before||s.status==='finished');
 assert.ok(s.journal.some(e=>e.type==='fire_revealed'));
});

test('committed piercing missile retains visible target EW even when conventional preference changes',()=>{
 const o=aiObservation(fresh(),'bot',own(fresh()),'ew');
 const other={...o.enemies[0],id:'other'};
 const observation={...o,enemies:[...o.enemies,other],ownBallistics:[{targetId:'a',missileType:'P',count:1,origin:{q:6,r:7}}]};
 const command=aiEWCommand(observation,ew,'other');
 assert.ok(command.offensive.a>=4);
 assert.equal(command.offensive.other,undefined);
 assert.equal(command.offensive.a+command.defensive,8);
 const hidden=aiEWCommand({...observation,enemies:[{...o.enemies[0],contactOnly:true},other]},ew,'other');
 assert.equal(hidden.offensive.a,undefined);
 assert.deepEqual(aiEWCommand({...observation,terrainType:'nebula'},ew,'other').offensive,{});
});

import {stationaryFireScore} from '../shared/battle-ai-combat.mjs';
test('stationary batteries prefer effective fire and reduce concentration as expected damage accumulates',()=>{
 const healthy={damageFraction:0},damaged={damageFraction:.8};
 assert.ok(stationaryFireScore(15,20,healthy)>stationaryFireScore(10,20,healthy));
 assert.ok(stationaryFireScore(15,20,healthy,40)<stationaryFireScore(10,20,healthy,0));
 assert.ok(stationaryFireScore(15,20,damaged,40)<stationaryFireScore(15,20,healthy,40));
});

import {stationaryDefencePriority,stationaryScreenDemand} from '../shared/battle-ai-combat.mjs';
test('stationary defence prioritises flak even over unused dual-purpose interceptors',()=>{
 assert.ok(stationaryDefencePriority({id:'flak-cannon'},{intercept:-3},true)>stationaryDefencePriority({id:'standard-particle-beam'},{intercept:-3},false));
 assert.ok(stationaryDefencePriority({id:'standard-particle-beam'},{intercept:-3},false)>stationaryDefencePriority({id:'standard-particle-beam'},{intercept:-3},true));
});
test('stationary conventional screen uses only nearby visible armed enemies',()=>{
 const o=aiObservation(fresh(),'bot',own(fresh()),'fire');
 assert.equal(stationaryScreenDemand(o),2);
 assert.equal(stationaryScreenDemand({...o,enemies:o.enemies.map(e=>({...e,contactOnly:true}))}),0);
 assert.equal(stationaryScreenDemand({...o,enemies:[]}),0);
 assert.equal(stationaryScreenDemand({...o,enemies:o.enemies.map(e=>({...e,q:100,r:100}))}),0);
});

import {stationaryFighterTargets} from '../shared/battle-ai-combat.mjs';
test('stationary fighter target selection excludes friendly, concealed and landed flights',()=>{
 const o={actorId:'bot',ownShip:{q:0,r:0},enemyFighters:[{id:'friendly',kind:'fighter-flight',status:'deployed',owner_id:'bot'},{id:'hidden',kind:'fighter-flight',status:'deployed',owner_id:'p1',contactOnly:true},{id:'landed',kind:'fighter-flight',status:'landed',owner_id:'p1'}]};
 assert.deepEqual(stationaryFighterTargets(o),[]);
});

import {stationaryEWAllocation} from '../shared/battle-ai-combat.mjs';
test('stationary EW distributes locks and retains defensive points under pressure',()=>{
 const targets=[{id:'a',weight:10},{id:'b',weight:8}];
 const normal=stationaryEWAllocation(16,16,targets,2),siege=stationaryEWAllocation(16,16,targets,3);
 assert.ok(normal.offensive.a>0&&normal.offensive.b>0);
 assert.equal(normal.defensive+Object.values(normal.offensive).reduce((a,b)=>a+b,0),16);
 assert.ok(siege.defensive>normal.defensive);
 assert.equal(stationaryEWAllocation(16,3,targets,0).defensive,13);
 assert.deepEqual(stationaryEWAllocation(16,16,[],0),{offensive:{},defensive:16});
 assert.ok(stationaryEWAllocation(16,16,[{id:'p',weight:1,piercing:true},...targets],1).offensive.p>=4);
});

import {stationaryBlastAmmo} from '../shared/battle-ai-combat.mjs';
test('stationary blast batteries conserve scarce rounds and never invent ammunition',()=>{
 assert.equal(stationaryBlastAmmo({ammo:{basic:20}},{chance:7}),null);
 assert.equal(stationaryBlastAmmo({ammo:{basic:20}},{chance:8}),'basic');
 assert.equal(stationaryBlastAmmo({ammo:{basic:5}},{chance:11}),null);
 assert.equal(stationaryBlastAmmo({ammo:{basic:5}},{chance:12}),'basic');
 assert.equal(stationaryBlastAmmo({ammo:{basic:0,penetrating:1}},{chance:14}),'penetrating');
 assert.equal(stationaryBlastAmmo({ammo:{basic:0,cluster:1}},{defensive:true}),null);
 assert.equal(stationaryBlastAmmo({ammo:{basic:0}},{chance:20}),null);
});

import {incomingBallisticThreats} from '../shared/battle-ai-combat.mjs';
test('revealed saturation salvos retain independent launcher identity and projectile counts',()=>{
 const a={turn:1,targetId:'station',mode:'saturation',count:6,weaponId:'ballistic-torpedo',mountId:'w1',origin:{q:1,r:2}};
 const threats=incomingBallisticThreats([{...a,id:'a',sourceId:'demos1'},{...a,id:'b',sourceId:'demos2'},{...a,id:'c',mode:'normal',count:1},{...a,id:'d',cancelled:true},{...a,id:'e',resolved:true},{...a,id:'f',proximity:true},{...a,id:'g',turn:2},{...a,id:'h',targetId:'other'}],1,'station');
 assert.equal(threats.projectiles,13);assert.equal(threats.saturationSalvos,2);
 assert.deepEqual(threats.attacks.map(x=>[x.id,x.saturation,x.count]),[['a',true,6],['b',true,6],['c',false,1]]);
 assert.equal(threats.attacks[1].sourceId,'demos2');
 assert.deepEqual(incomingBallisticThreats([],1,'station'),{attacks:[],projectiles:0,saturationSalvos:0});
});

import {expectedSaturationHits,saturationInterceptionValue} from '../shared/ballistic-ship-tier.mjs';
test('saturation defence uses exact D20 expectation and marginal damage prevention',()=>{
 assert.equal(expectedSaturationHits(3,16),1.8);
 assert.equal(expectedSaturationHits(6,24),4);
 assert.equal(expectedSaturationHits(6,0),0);
 assert.equal(expectedSaturationHits(0,24),0);
 const a={count:6,targetNumber:24,damage:11,gain:2};
 assert.ok(saturationInterceptionValue(a)>0);
 assert.ok(saturationInterceptionValue({...a,modifier:8})>0);
 assert.equal(saturationInterceptionValue({...a,modifier:24}),0);
 assert.equal(saturationInterceptionValue({...a,automatic:6}),0);
});

import {ballisticInterceptionValue} from '../shared/ai-ballistic-value.mjs';
test('ballistic interception has no artificial six point cap',()=>{
 const a={count:1,targetNumber:16,damage:11};
 assert.ok(ballisticInterceptionValue(a,{modifier:8,gain:2})>0);
 assert.equal(ballisticInterceptionValue(a,{modifier:16,gain:2}),0);
 assert.ok(ballisticInterceptionValue({count:3},{modifier:8,gain:2})>0);
 assert.equal(ballisticInterceptionValue({count:3},{automatic:3,gain:2}),0);
 assert.ok(ballisticInterceptionValue({count:3},{modifier:0,gain:2})>ballisticInterceptionValue({count:3},{modifier:8,gain:2}));
});

import {stationaryOpeningBallisticPressure} from '../shared/battle-ai-combat.mjs';
test('opening ballistic pressure shifts station EW towards defence without exceeding sensor budget',()=>{
 const targets=[{id:'a',weight:10},{id:'b',weight:8}];
 assert.equal(stationaryEWAllocation(16,16,targets,3,12).defensive,12);
 assert.equal(stationaryEWAllocation(16,16,targets,3,0).defensive,10);
 assert.equal(stationaryEWAllocation(8,8,targets,3,12).defensive,6);
 assert.equal(stationaryEWAllocation(16,2,targets,3,12).defensive,14);
 const o=aiObservation(fresh(),'bot',own(fresh()),'ew');
 assert.equal(stationaryOpeningBallisticPressure({...o,turn:2}),0);
 assert.equal(stationaryOpeningBallisticPressure({...o,turn:1,enemies:[]}),0);
 assert.equal(stationaryOpeningBallisticPressure({...o,turn:1,enemies:o.enemies.map(e=>({...e,contactOnly:true}))}),0);
});

import {stationarySalvoBenefit,stationaryNetDefenceValue} from '../shared/battle-ai-combat.mjs';
test('SA10.2B.1 marginal saturation defence uses exact D20 expectation and opportunity cost',()=>{
 const attack={weaponId:'ballistic-torpedo',count:3,targetNumber:12};
 assert.ok(Math.abs(stationarySalvoBenefit(attack,0,4)-6.6)<1e-9);
 assert.equal(stationarySalvoBenefit(attack,12,4),0);
 assert.ok(stationaryNetDefenceValue(6.6,2)>stationaryNetDefenceValue(6.6,12));
 assert.ok(stationaryNetDefenceValue(6.6,12)<0);
 const unknown={weaponId:'ballistic-torpedo',count:3};
 assert.ok(stationarySalvoBenefit(unknown,0,4)>stationarySalvoBenefit(unknown,16,4));
});

import {stationaryHoldValue,projectedStationTarget} from '../shared/battle-ai-combat.mjs';
import {rateReadiness} from '../shared/weapon-rate-of-fire.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
test('SA10.2C: Freedom compares an extra turn of waiting with the printed recharge cycle',()=>{
 const station=hullProfile('civilian-freedom-station-2258');
 const history={lastFiredTurn:1,lastActivatedTurn:1};
 for(const id of ['medium-laser-cannon','heavy-pulse-cannon']){
  const weapon=station.weapons.find(w=>w.id===id);
  const ready=turn=>rateReadiness({weapon,history,turn});
  assert.equal(ready(2).ready,false);
  assert.equal(ready(3).ready,false);
  assert.equal(ready(4).ready,true);
  const turns=ready(4).option.turns;
  assert.equal(stationaryHoldValue(turns,12),9);
  assert.ok(stationaryHoldValue(turns,12)>8);
  assert.ok(stationaryHoldValue(turns,10)<8);
 }
 assert.equal(stationaryHoldValue(1,12),0);
});
test('SA10.2C: only closing visible motion in arc justifies waiting',()=>{
 const shooter={id:'r1',q:0,r:0,facing:0,libraryId:'civilian-freedom-station-2258'};
 const mount=hullProfile(shooter.libraryId).weaponMounts.find(m=>m.id==='w_01');
 const target={id:'b1',q:9,r:-9,facing:3,travelFacing:3,speed:6};
 const project=changes=>projectedStationTarget(shooter,{...target,...changes},mount,[]);
 assert.equal(project({}).q,6);
 assert.equal(project({travelFacing:0}),null);
 assert.equal(project({travelFacing:null}),null);
 assert.equal(project({speed:0}),null);
 assert.equal(project({q:-9,r:9,travelFacing:0}),null);
});

import {stationaryJointEWAllocation} from '../shared/battle-ai-combat.mjs';
test('SA10.2E.5A: crossfire defensive floor survives joint EW allocation',()=>{
 const targets=[{id:'a',weight:100},{id:'b',weight:80}];
 const threats=[{targetNumber:10,damage:2}];
 const plan=stationaryJointEWAllocation(16,16,targets,threats,10);
 assert.ok(plan.defensive>=10);
 assert.equal(plan.defensive+Object.values(plan.offensive).reduce((a,b)=>a+b,0),16);
 assert.ok(Object.values(plan.offensive).every(Number.isInteger));
 const piercing=stationaryJointEWAllocation(16,16,[{id:'p',weight:10,piercing:true}],threats,10);
 assert.ok(piercing.offensive.p>=4);
 assert.ok(piercing.defensive>=10);
 assert.deepEqual(stationaryJointEWAllocation(8,8,[],[],10),{offensive:{},defensive:8});
});

import {setClientBattleHulls} from '../shared/hull-registry.mjs';
import {shipWeapon} from '../shared/weapon-catalog.mjs';
test('mobile AI selects remaining heavy blast special ammunition rather than attempting empty basic rounds',()=>{
 const s=fresh(),ship=own(s),t=ship.private_state.trial,base=hullProfile(t.libraryId);
 const mount=base.weaponMounts.find(m=>m.id==='plasma_forward');
 const custom={...base,id:'custom-test:ai-heavy-blast',weaponMounts:[{...mount,weaponId:'heavy-blast-cannon'}],weapons:[shipWeapon('heavy-blast-cannon',1)]};
 setClientBattleHulls([custom]);
 try{
  t.libraryId=custom.id;ship.public_state.libraryId=custom.id;
  t.weaponReadiness.plasma_forward[1]={lastFiredTurn:-3,lastActivatedTurn:-3,ammo:{basic:0,penetrating:1,cluster:0}};
  const shots=plan(s);
  assert.equal(shots.length,1);assert.equal(shots[0].ammoType,'penetrating');
  assert.equal(validateFireDeclaration({playerId:'bot',ships:s.ships,turn:s.turn,fire:{shots}}).shots.length,1);
  const o=aiObservation(s,'bot',ship,'fire');
  const defence=aiReserveBallisticDefence(o,fire,1,()=>true);
  assert.equal(defence.fire.shots[0]?.ammoType,'penetrating');
  assert.equal(defence.fire.shots[0]?.role,'defensive');
  t.weaponReadiness.plasma_forward[1].ammo.penetrating=0;
  assert.deepEqual(plan(s),[]);
 }finally{setClientBattleHulls([]);}
});

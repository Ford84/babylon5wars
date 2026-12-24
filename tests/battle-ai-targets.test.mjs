import test from 'node:test';
import assert from 'node:assert/strict';
import {rankAITargets,selectAITarget,aiObservation,AI_LIMITS} from '../shared/battle-ai.mjs';
import {createBattle,executeBattle} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
const ship={id:'bot-ship',owner_id:'bot',q:0,r:0,facing:0};
const target=(id,q,r,extra={})=>({id,ownerId:'p1',q,r,facing:3,speed:0,...extra});
const view=(enemies,previousTargetId=null)=>({actorId:'bot',turn:1,ownShip:ship,enemies,previousTargetId});
test('nearest eligible target wins and ties are deterministic independent of order',()=>{
 const a=target('a',3,0),b=target('b',3,0),c=target('c',5,0);
 for(const list of [[b,c,a],[c,a,b]])assert.equal(selectAITarget(view(list)).targetId,'a');
});
test('target remains selected for a minor advantage but switches for a substantial one',()=>{
 const old=target('old',4,0);
 assert.deepEqual(selectAITarget(view([old,target('new',3,0)],'old')),{targetId:'old',reason:'retain-target'});
 assert.deepEqual(selectAITarget(view([old,target('new',1,0)],'old')),{targetId:'new',reason:'select-target'});
});
test('destroyed, withdrawn, friendly and unidentified contacts never become primary targets',()=>{
 const bad=[target('dead',1,0,{destroyed:true}),target('gone',1,0,{withdrawn:true}),target('friend',1,0,{ownerId:'bot'}),target('contact',1,0,{contactOnly:true})];
 const live=target('live',7,0);
 assert.equal(selectAITarget(view([...bad,live],'dead')).targetId,'live');
 assert.equal(selectAITarget(view(bad,'dead')).targetId,null);
});
test('visible motion affects priority without consulting future orders',()=>{
 const approaching=target('approaching',4,0,{speed:2,travelFacing:4});
 const fleeing=target('fleeing',4,0,{speed:2,travelFacing:1});
 const ranked=rankAITargets(view([fleeing,approaching]));
 assert.equal(ranked[0].targetId,'approaching');assert.ok(ranked[0].retreat<ranked[1].retreat);
});
test('target candidate limit is enforced',()=>{
 const enemies=Array.from({length:100},(_,i)=>target('e'+i,i+1,0));
 assert.equal(rankAITargets(view(enemies)).length,AI_LIMITS.candidatesPerDecision);
});
test('real battle selects a target, replaces a destroyed target and persists choice across JSON save',()=>{
 const players=[{user_id:'p1',role:'host'},{user_id:'bot',role:'passive'}];
 const rows=[{id:'a',owner_id:'p1',q:3,r:10,facing:0},{id:'b',owner_id:'p1',q:9,r:10,facing:0},{id:'bot-ship',owner_id:'bot',q:4,r:10,facing:4}].map(x=>({...x,label:x.id,private_state:{trial:newVorchanTrialState(x.id,x.owner_id,x.q,x.r,x.facing)}}));
 let s=createBattle(rows,players,'standard',{passivePlayerId:'bot',opponentBehaviour:'basic',combatFlow:'automatic'});
 assert.equal(s.aiTargets['bot-ship'],'a');
 s=JSON.parse(JSON.stringify(s));const destroyed=s.ships.find(x=>x.id==='a');destroyed.private_state.trial.condition.damage.shipDestroyed=true;
 const own=s.ships.find(x=>x.id==='bot-ship');
 const obs=aiObservation(s,'bot',own,'ew');
 assert.equal(obs.enemies.find(e=>e.id==='a').destroyed,true);
 assert.equal(selectAITarget(obs).targetId,'b');
 assert.equal(s.aiTargets['bot-ship'],'a','read-only decision does not change authoritative state');
});

test('fleet pressure rewards moderate concentration but redirects excessive fire against weakened targets',()=>{
 const a=target('a',3,0,{damageFraction:.8}),b=target('b',3,0);
 const o=view([a,b]);
 assert.equal(rankAITargets({...o,fleetPressure:{a:2}})[0].targetId,'a');
 assert.equal(rankAITargets({...o,fleetPressure:{a:15}})[0].targetId,'b');
 assert.equal(rankAITargets({...o,fleetPressure:{a:15},enemies:[a,{...b,contactOnly:true}]})[0].targetId,'a');
});

test('concealed enemy ballistic commitments, ammunition, readiness and EW do not change AI observations',()=>{
 const players=[{user_id:'p1'},{user_id:'bot'}];
 const rows=[{id:'a',owner_id:'p1',q:3,r:10,facing:0},{id:'b',owner_id:'bot',q:6,r:7,facing:3}].map(x=>({...x,label:x.id,private_state:{trial:newVorchanTrialState(x.id,x.owner_id,x.q,x.r,x.facing)}}));
 const s=createBattle(rows,players,'standard',{combatFlow:'automatic'});
 s.phase='ew_commit';
 const before=aiObservation(s,'bot',s.ships[1],'ew');
 const enemy=s.ships[0].private_state.trial;
 enemy.ewAllocation={turn:s.turn,defensive:7,offensive:{b:1}};
 enemy.weaponReadiness={secret:{1:{lastFiredTurn:s.turn}}};
 enemy.ballisticLaunchers={secret:{stored:99}};
 s.ballisticSalvos=[{ownerId:'p1',sourceId:'a',targetId:'b',turn:s.turn,count:5,missileType:'P',origin:{q:3,r:10}},{ownerId:'p1',sourceId:'a',turn:s.turn,proximity:true,target:{q:6,r:7}}];
 s.declarations=[{playerId:'p1',fire:{shots:[{shipId:'a',role:'offensive',targetId:'b'}]}}];
 assert.deepEqual(aiObservation(s,'bot',s.ships[1],'ew'),before);
 assert.deepEqual(rankAITargets(aiObservation(s,'bot',s.ships[1],'ew')),rankAITargets(before));
});

 test('own ballistic commitments coordinate target ranking only within travel range',()=>{
 const o=view([target('a',3,0),target('b',3,0)]);
 const salvo={targetId:'b',count:10,origin:{q:0,r:0},maximumTravelRange:3};
 const ranked=rankAITargets({...o,ownBallistics:[salvo]});
 assert.equal(ranked[0].targetId,'b');assert.equal(ranked[0].ballisticCoordination,8);
 assert.equal(rankAITargets({...o,ownBallistics:[{...salvo,maximumTravelRange:2}]})[0].targetId,'a');
 assert.equal(rankAITargets({...o,enemies:[o.enemies[0],{...o.enemies[1],destroyed:true}],ownBallistics:[salvo]})[0].targetId,'a');
 });

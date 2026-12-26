import test from 'node:test';
import assert from 'node:assert/strict';
import {createBattle,executeBattle,battleView,completePassiveActions,requiredActors} from '../shared/automated-battle.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {BALLISTIC_TORPEDO} from '../shared/ballistic-weapons.mjs';
import {ballisticShipPreview} from '../shared/ballistic-ship-impact.mjs';
const hull=hullProfile('centauri-vorchan-v3-2e-sf');
const players=[{user_id:'p1'},{user_id:'p2'}];
const sequence=(values,tail=1)=>{let i=0;return()=>values[i++]??tail;};
const exec=(s,p,c,die=()=>1)=>executeBattle(s,p,c,die);
test('integrated ballistic launch, reveal, reserve assignment, dice and early damage suppress a destroyed ship gun',()=>{
 // Replace one existing mount in an isolated synthetic test fixture. The Demos
 // is not registered and production hulls are not modified.
 const oldMounts=hull.weaponMounts,oldWeapons=hull.weapons;
 hull.weaponMounts=oldMounts.map(m=>m.id==='plasma_forward'?{...m,weaponId:'ballistic-torpedo'}:m);
 hull.weapons=oldWeapons.map(w=>w.id==='plasma-accelerator'?{...BALLISTIC_TORPEDO,modes:['Standard'],firingOptions:[{turns:1,shots:1,damageDice:BALLISTIC_TORPEDO.damageDice}]}:w);
 try{
  const rows=[{id:'a',owner_id:'p1',label:'A',q:3,r:10,facing:0},{id:'b',owner_id:'p2',label:'B',q:6,r:7,facing:3}].map(x=>({...x,private_state:{trial:newVorchanTrialState(x.id,x.owner_id,x.q,x.r,x.facing)}}));
  let s=createBattle(rows,players,'standard',{combatFlow:'automatic'});
  for(const p of ['p1','p2'])s=exec(s,p,{type:'power'});
  s=exec(s,'p1',{type:'initiative'},()=>2);s=exec(s,'p2',{type:'initiative'},()=>7);
  assert.equal(s.phase,'ballistic_launch');
  assert.equal(battleView(s,'p1').ballisticOptions[0].stored,6);
  s=exec(s,'p1',{type:'ballistic-launch',shipId:'a',orders:[{mountId:'plasma_forward',salvos:[{targetId:'b',count:1,mode:'normal'}]}]});
  assert.equal(battleView(s,'p2').ballisticSalvos.length,0);
  assert.equal(s.ships[0].private_state.trial.ballisticLaunchers.plasma_forward.stored,5);
  assert.throws(()=>exec(s,'p1',{type:'ballistic-launch',shipId:'a',orders:[]}),/Wait/);
  s=exec(s,'p2',{type:'ballistic-launch',shipId:'b',orders:[]});
  assert.equal(s.phase,'ew_commit');assert.equal(battleView(s,'p2').ballisticMarkers.length,1);
  const attackerView=battleView(s,'p1'),defenderView=battleView(s,'p2');
  assert.deepEqual(attackerView.ballisticMarkers,defenderView.ballisticMarkers);
  assert.deepEqual(battleView(JSON.parse(JSON.stringify(s)),'p2').ballisticMarkers,defenderView.ballisticMarkers);
  assert.equal(defenderView.ships.find(x=>x.id==='a').private_state,undefined);
  assert.equal(attackerView.ships.find(x=>x.id==='b').private_state,undefined);
  s=exec(s,'p1',{type:'ew',offensive:{b:8}});s=exec(s,'p2',{type:'ew',defensive:0,offensive:{a:8}});
  for(const p of s.moveOrder)s=exec(s,p,{type:'movement-done'});
  assert.equal(s.phase,'fire_commit');
  assert.throws(()=>exec(s,'p1',{type:'fire',fire:{shots:[{shipId:'a',mountId:'plasma_forward',gun:1,role:'offensive',targetId:'b',order:1}]}}),/before movement/);
  s=exec(s,'p1',{type:'fire',fire:{shots:[]}});
  s=exec(s,'p2',{type:'fire',fire:{shots:[{shipId:'b',mountId:'twin_nose_port',gun:1,role:'offensive',targetId:'a',order:1},{shipId:'b',mountId:'twin_nose_starboard',gun:1,role:'defensive'}]}});
  assert.equal(s.phase,'fire_resolution');
  const v=battleView(s,'p2').ballisticDefence[0];
  assert.equal(v.count,1);assert.ok(v.allowedGuns.includes('b:twin_nose_starboard:1'));
  const assignment={shipId:'b',mountId:'twin_nose_starboard',gun:1,attackId:v.id};
  const coverage=new Map();
  const planned=aiBallisticDefenceAssignments(s,s.ships,'p2',[],coverage);
  // A guaranteed hit may not be reduced by one interceptor; the AI may
  // retain that gun rather than spend it on zero marginal benefit.
  const preview=ballisticShipPreview({salvo:s.ballisticSalvos[0],source:s.ships[0],target:s.ships[1],units:s.ships,turn:s.turn});
  assert.deepEqual(planned,preview.targetNumber>=22?[]:[assignment]);
  assert.equal(validateBallisticDefence(s,s.ships,'p2',{assignments:planned}).assignments.length,planned.length);
  assert.deepEqual(aiBallisticDefenceAssignments(s,s.ships,'p2',[assignment]),[]);
  assert.deepEqual(aiBallisticDefenceAssignments(s,s.ships,'p2',[],new Map([[v.id,{automatic:1,modifier:0}]])),[]);
  assert.deepEqual(aiBallisticDefenceAssignments(s,s.ships,'p2',[],new Map([[v.id,{automatic:0,modifier:100}]])),[]);
  assert.throws(()=>validateBallisticDefence(s,s.ships,'p2',{assignments:[assignment,assignment]}),/unique/);
  // Attack roll=1, damage 10+10, location 6 (twin array). No primary roll needed.
  s=exec(s,'p2',{type:'defence',ballisticAssignments:[assignment]},sequence([1,10,10,6]));
  assert.equal(s.journal.filter(e=>e.type==='ballistic_salvo_disposition').length,0);
  assert.equal(s.ballisticPending.actorId,'p2');assert.equal(s.ballisticPending.choiceType,'system');
  assert.throws(()=>exec(s,'p1',{type:'ballistic-choice',attackId:v.id,hitIndex:0,value:'twin_nose_port'}),/Wait/);
  const ai=completePassiveActions({...structuredClone(s),passivePlayerId:'p2'},()=>1);
  assert.equal(ai.ballisticPending==null,true);
  assert.ok(ai.journal.some(e=>e.type==='passive_action_completed'&&e.action==='ballistic-choice'));
  assert.ok(!requiredActors(ai).includes('p2')||ai.turn>1);
  // Reload the real ballistic checkpoint with interactive dice enabled.
  let saved=JSON.parse(JSON.stringify({...s,interactiveDice:true,combatFlow:'guided'}));
  const choice={type:'ballistic-choice',attackId:v.id,hitIndex:0,value:'twin_nose_port'};
  saved=exec(saved,'p2',choice,()=>1);
  for(let i=0;saved.diceRequest&&i<100;i++){
   saved=JSON.parse(JSON.stringify(saved));
   const request=saved.diceRequest;
   assert.deepEqual(requiredActors(saved),[request.actorId]);
   assert.equal(battleView(saved,request.actorId).ballisticPending,null);
   assert.equal(battleView(saved,request.actorId).needsAction,true);
   saved=exec(saved,request.actorId,{type:request.values?'dice-ok':'dice-roll',requestId:request.id},()=>1);
  }
  assert.equal(saved.diceRequest??null,null);
  assert.equal(saved.ballisticPending??null,null);
  assert.equal(saved.ships[1].private_state.trial.condition.damage.tracks.twin_nose_port.marked,6);
  assert.equal(saved.ships[0].private_state.trial.ballisticLaunchers.plasma_forward.stored,5);
  s=exec(s,'p2',{type:'ballistic-choice',attackId:v.id,hitIndex:0,value:'twin_nose_port'},()=>1);
  assert.equal(s.ships[1].private_state.trial.condition.damage.tracks.twin_nose_port.marked,6);
  assert.equal(s.turn,2);
  assert.equal(s.ships[1].private_state.trial.weaponReadiness.twin_nose_starboard[1].lastFiredTurn,1);
  assert.equal(s.journal.some(e=>e.type==='ballistic_damage_resolved'),true);
  const dispositions=s.journal.filter(e=>e.type==='ballistic_salvo_disposition');
  assert.equal(dispositions.length,1);assert.equal(dispositions[0].disposition,'hit');assert.equal(dispositions[0].hits,1);
  assert.deepEqual(dispositions[0].origin,{q:3,r:10});
  assert.deepEqual(dispositions[0].targetAtResolution,{q:6,r:7});
  assert.equal(s.ships[0].private_state.trial.ballisticLaunchers.plasma_forward.stored,5);
  const playback=weaponEffects({id:'acceptance-hit',event_type:'ballistic_salvo_disposition',public:dispositions[0]});
  assert.ok(playback.some(e=>e.hit&&e.from.q===3&&e.from.r===10&&e.to.q===6&&e.to.r===7));
  for(const actor of ['p1','p2'])assert.equal(battleView(s,actor).ballisticMarkers.length,0);
  assert.deepEqual(weaponEffects(JSON.parse(JSON.stringify({id:'acceptance-hit',event_type:'ballistic_salvo_disposition',public:dispositions[0]}))),playback);
  assert.equal(s.journal.filter(e=>e.type==='weapons_fired').flatMap(e=>e.attacks).some(a=>a.mountId==='twin_nose_port'),false);
 }finally{hull.weaponMounts=oldMounts;hull.weapons=oldWeapons;}
});

import {recordBallisticDispositions,aiBallisticDefenceAssignments,validateBallisticDefence} from '../shared/ballistic-ship-tier.mjs';
test('automatic ballistic misses record range and unavailable targets once per original salvo',()=>{
 const target={id:'b',owner_id:'p2',q:30,r:10,facing:3,private_state:{trial:newVorchanTrialState('b','p2',30,10,3)}};
 const base={turn:1,sourceId:'a',targetId:'b',weaponId:'ballistic-torpedo',origin:{q:3,r:10},maximumTravelRange:5,count:1};
 const s={turn:1,phase:'fire_resolution',journal:[],ballisticSalvos:[
  {...base,id:'range'},
  {...base,id:'withdrawn',targetId:'c'},
  {...base,id:'missing',targetId:'d'},
  {...base,id:'cancelled',cancelled:true},
  {...base,id:'old',turn:0}
 ]};
 const units=[target,{...target,id:'c',withdrawn:true}];
 recordBallisticDispositions(s,units);
 recordBallisticDispositions(s,units);
 assert.deepEqual(s.journal.map(e=>[e.salvoId,e.disposition,e.hits]),[
  ['range','out_of_range',0],['withdrawn','target_unavailable',0],
  ['missing','target_unavailable',0],['cancelled','cancelled',0]
 ]);
});
test('automatic CSS miss uses public identity without revealing warhead',()=>{
 const s={turn:1,phase:'fire_resolution',journal:[],ballisticSalvos:[{id:'private-rack',publicCSSId:'salvo-1-1',turn:1,sourceId:'a',targetId:'missing',count:1,missileType:'X'}]};
 recordBallisticDispositions(s,[],[],true);
 assert.equal(s.journal.length,1);
 assert.equal(s.journal[0].salvoId,'salvo-1-1');
 assert.equal(s.journal[0].disposition,'target_unavailable');
 assert.equal(s.journal[0].missileType,undefined);
 assert.ok(!JSON.stringify(s.journal).includes('private-rack'));
});

test('ballistic report exposes geometry but not concealed missile range or CSS mount',()=>{
 const target={id:'b',owner_id:'p2',q:30,r:10,facing:3,private_state:{trial:newVorchanTrialState('b','p2',30,10,3)}};
 const salvo={id:'private-rack',publicCSSId:'salvo-1-1',turn:1,sourceId:'a',targetId:'b',mountId:'private-mount',weaponId:'ballistic-torpedo',origin:{q:3,r:10},targetAtLaunch:{q:4,r:10},maximumTravelRange:5,count:1,missileType:'X',cancelled:true};
 const state=()=>({turn:1,phase:'fire_resolution',journal:[],ballisticSalvos:[salvo]});
 const ordinary=state();recordBallisticDispositions(ordinary,[target]);
 const row=ordinary.journal[0];assert.deepEqual(row.origin,{q:3,r:10});assert.deepEqual(row.targetAtLaunch,{q:4,r:10});assert.deepEqual(row.targetAtResolution,{q:30,r:10});assert.equal(row.distance,27);assert.equal(row.maximumTravelRange,undefined);assert.equal(row.missileType,undefined);
 const css=state();recordBallisticDispositions(css,[target],[],true);
 assert.equal(css.journal[0].mountId,undefined);assert.equal(css.journal[0].maximumTravelRange,undefined);assert.equal(css.journal[0].salvoId,'salvo-1-1');assert.ok(!JSON.stringify(css.journal).includes('private-mount'));
});

test('ballistic reporting identifies a miss caused by interception without rerolling',()=>{
 const salvo={id:'test',turn:1,sourceId:'a',targetId:'b',count:1};
 const report=(roll,interception)=>{const s={turn:1,journal:[],ballisticSalvos:[salvo]};recordBallisticDispositions(s,[],[{salvo,result:{roll,hits:0},preview:{targetNumber:8,breakdown:{interception}}}]);return s.journal[0];};
 assert.equal(report(10,-3).missReason,'interception_modifier');
 assert.equal(report(15,-3).missReason,undefined);
 assert.equal(report(10,0).missReason,undefined);
});

test('CSS terminal report uses public interception attribution only',()=>{
 const s={turn:1,journal:[],ballisticSalvos:[{id:'private',publicCSSId:'salvo-1-1',turn:1,sourceId:'a',targetId:'b',count:1}]};
 recordBallisticDispositions(s,[],[{salvoId:'salvo-1-1',hits:0,missReason:'interception_modifier'}],true);
 assert.equal(s.journal[0].missReason,'interception_modifier');
 assert.equal(s.journal[0].salvoId,'salvo-1-1');
 assert.ok(!JSON.stringify(s.journal).includes('private'));
});

import {aiBallisticReadiness,aiBallisticLaunchCommand,aiBallisticSalvoPlan,ballisticLaunchActors} from '../shared/ballistic-battle.mjs';
test('AI launch readiness matches authoritative options and commits without spending during planning',()=>{
 const oldMounts=hull.weaponMounts,oldWeapons=hull.weapons;
 hull.weaponMounts=oldMounts.map(m=>m.id==='plasma_forward'?{...m,weaponId:'ballistic-torpedo'}:m);
 hull.weapons=oldWeapons.map(w=>w.id==='plasma-accelerator'?{...BALLISTIC_TORPEDO,modes:['Standard'],firingOptions:[{turns:1,shots:1,damageDice:BALLISTIC_TORPEDO.damageDice}]}:w);
 try{
  const rows=[{id:'a',owner_id:'p1',label:'A',q:3,r:10,facing:0},{id:'b',owner_id:'p2',label:'B',q:6,r:7,facing:3}].map(x=>({...x,private_state:{trial:newVorchanTrialState(x.id,x.owner_id,x.q,x.r,x.facing)}}));
  let s=createBattle(rows,players,'standard',{combatFlow:'automatic'});
  for(const p of ['p1','p2'])s=exec(s,p,{type:'power'});
  s=exec(s,'p1',{type:'initiative'},()=>2);s=exec(s,'p2',{type:'initiative'},()=>7);
  assert.equal(s.phase,'ballistic_launch');
  const before=structuredClone(s);
  const ready=aiBallisticReadiness(s,'p1',s.ships);
  assert.equal(ready[0].unitId,'a');
  assert.deepEqual(ready[0].mounts.map(m=>m.mountId),battleView(s,'p1').ballisticOptions.map(m=>m.mountId));
  assert.ok(ballisticLaunchActors(s,s.ships).includes('p1'));
  const command=aiBallisticLaunchCommand(s,'p1',s.ships);
  assert.ok(command.orders.length);
  assert.deepEqual(s,before);
  const hidden=aiBallisticLaunchCommand(s,'p1',s.ships,{targetPolicy:()=>({visibleIds:[]})});
  assert.deepEqual(hidden.orders,[]);
  const declined=exec(structuredClone(s),'p1',hidden);
  assert.equal(declined.ships[0].private_state.trial.ballisticLaunchers.plasma_forward.stored,6);
  s=exec(s,'p1',command);
  assert.equal(s.ships[0].private_state.trial.ballisticLaunchers.plasma_forward.stored,6-command.orders[0].salvos[0].count);
  assert.deepEqual(aiBallisticReadiness(s,'p1',s.ships),[]);
  assert.equal(aiBallisticLaunchCommand(s,'p1',s.ships),null);
  s=exec(s,'p2',{type:'ballistic-launch',shipId:'b',orders:[]});
  assert.equal(s.phase,'ew_commit');
 }finally{hull.weaponMounts=oldMounts;hull.weapons=oldWeapons;}
});
test('AI salvo policy respects empty stores, cadence, magazine and independent attack limits',()=>{
 const target={kind:'ship',distance:5,limit:25},mount={stored:6,capacity:6,aiSaturationAllowed:true};
 assert.equal(aiBallisticSalvoPlan({...mount,stored:0},target,'ship'),null);
 assert.deepEqual(aiBallisticSalvoPlan({...mount,aiSalvoLimit:1},target,'ship'),{count:1,mode:'normal'});
 assert.deepEqual(aiBallisticSalvoPlan({...mount,magazineRemaining:4},target,'ship'),{count:1,mode:'normal'});
 assert.deepEqual(aiBallisticSalvoPlan({...mount,independent:true},target,'ship'),{count:2,mode:'normal'});
 assert.deepEqual(aiBallisticSalvoPlan(mount,target,'ship'),{count:3,mode:'saturation'});
 assert.equal(aiBallisticSalvoPlan({...mount,stored:1,aiFiniteAmmo:true},{...target,distance:24},'ship'),null);
});

test('AI conservation distinguishes magazine stock from single-shot capacity and selected warhead range',()=>{
 const m={stored:1,capacity:1,aiFiniteAmmo:true,magazineRemaining:4};
 const target={kind:'ship',distance:19,limit:30,missileChoices:[{code:'H',limit:20}]};
 assert.deepEqual(aiBallisticSalvoPlan(m,target,'ship'),{count:1,mode:'normal'});
 assert.equal(aiBallisticSalvoPlan({...m,magazineRemaining:1},target,'ship'),null);
 assert.deepEqual(aiBallisticSalvoPlan({...m,magazineRemaining:1},{...target,distance:10},'ship'),{count:1,mode:'normal'});
 const rechargeable={stored:6,capacity:6,aiSaturationAllowed:true};
 assert.deepEqual(aiBallisticSalvoPlan(rechargeable,{kind:'fighter-flight',distance:5,limit:25},'ship'),{count:1,mode:'normal'});
 assert.deepEqual(aiBallisticSalvoPlan(rechargeable,{kind:'ship',distance:5,limit:25},'ship'),{count:3,mode:'saturation'});
});

import {weaponEffects} from '../shared/weapon-effects.mjs';

 test('human declines launch while basic AI commits its own legal ballistic attack',()=>{
 const oldMounts=hull.weaponMounts,oldWeapons=hull.weapons;
 hull.weaponMounts=oldMounts.map(m=>m.id==='plasma_forward'?{...m,weaponId:'ballistic-torpedo'}:m);
 hull.weapons=oldWeapons.map(w=>w.id==='plasma-accelerator'?{...BALLISTIC_TORPEDO,modes:['Standard'],firingOptions:[{turns:1,shots:1,damageDice:BALLISTIC_TORPEDO.damageDice}]}:w);
 try{
 const rows=[{id:'a',owner_id:'p1',label:'A',q:3,r:10,facing:0},{id:'b',owner_id:'p2',label:'B',q:6,r:7,facing:3}].map(x=>({...x,private_state:{trial:newVorchanTrialState(x.id,x.owner_id,x.q,x.r,x.facing)}}));
 let s=createBattle(rows,players,'standard',{combatFlow:'automatic'});
 for(const p of ['p1','p2'])s=exec(s,p,{type:'power'});
 s=exec(s,'p1',{type:'initiative'},()=>2);s=exec(s,'p2',{type:'initiative'},()=>7);
 s=exec(s,'p1',{type:'ballistic-launch',shipId:'a',orders:[]});
 s=completePassiveActions({...s,passivePlayerId:'p2',opponentBehaviour:'basic'},()=>1);
 assert.ok(s.ballisticSalvos.some(a=>a.sourceId==='b'&&a.targetId==='a'&&a.count>0));
 assert.equal(s.ships[0].private_state.trial.ballisticLaunchers.plasma_forward.stored,6);
 assert.ok(s.ships[1].private_state.trial.ballisticLaunchers.plasma_forward.stored<6);
 assert.ok(requiredActors(s).includes('p1'));
 assert.ok(!requiredActors(s).includes('p2'));
 }finally{hull.weaponMounts=oldMounts;hull.weapons=oldWeapons;}
 });

 test('specialist terminal journal and playback agree on revealed identity and conceal unrevealed warheads',()=>{
 const target={id:'b',owner_id:'p2',q:6,r:7,facing:3,private_state:{trial:newVorchanTrialState('b','p2',6,7,3)}};
 for(const [code,name] of Object.entries({F:'flash',H:'heavy',A:'anti-fighter',L:'long-range',P:'piercing',X:'harm',M:'multiwarhead',C:'chaff'})){
  for(const revealed of [false,true]){
   const salvo={id:'special',turn:1,sourceId:'a',targetId:'b',weaponId:'class-s-missile-rack',count:1,origin:{q:3,r:10},missileType:code,missileRevealed:revealed};
   const s={turn:1,journal:[],ballisticSalvos:[salvo]};
   recordBallisticDispositions(s,[target],[{salvo,result:{hits:1}}]);
   const row=s.journal[0];assert.equal(row.missileType,revealed?code:undefined);
   const effects=weaponEffects({id:'special',event_type:'ballistic_salvo_disposition',public:row});
   assert.ok(effects.length);assert.equal(effects[0].specialist,revealed?name:null);
  }
 }
 });

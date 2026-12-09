import test from 'node:test';
import assert from 'node:assert/strict';
import {createBattle,requiredActors} from '../shared/automated-battle.mjs';
import {newVorchanTrialState,VORCHAN_LIBRARY_RECORD as fake} from '../shared/vorchan-trial-library.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
import {initialiseChameleon} from '../shared/chameleon-sensors.mjs';
import {cssResearchInteractive,cssResearchView,executeCSSResearchCommand} from '../shared/chameleon-interactive-research.mjs';
import {apparentAccelerationUpperBound,apparentWeaponsCompatible} from '../shared/chameleon-observation.mjs';
import {cssBattleInspection} from '../worker/chameleon-inspection.mjs';
const real=hullProfile('centauri-centurion-v2-2e-sf'),members=[{user_id:'p1',role:'host'},{user_id:'p2',role:'player'}];
function fresh(){
 const mk=(id,owner,h,q,r,facing)=>({id,owner_id:owner,label:h.name,q,r,facing,private_state:{trial:{...newVorchanTrialState(id,owner,q,r,facing),libraryId:h.id,shipDataRevision:h.dataRevision}}});
 const s=createBattle([mk('a','p1',fake,3,14,0),mk('b','p2',real,9,8,3)],members,'standard',{combatFlow:'automatic'});
 const h={...real,elint:true,chameleonSensors:{sensorSystemId:real.scs.systems.find(x=>x.kind==='sensor').id}};
 s.ships[1].private_state.trial.chameleon=initialiseChameleon(h,fake,newCondition(fake.id).damage);
 return {...s,cssInteractiveResearch:1};
}
const act=(s,p,c,die=()=>5)=>executeCSSResearchCommand(s,p,c,die);
function toFire(){
 let s=fresh();assert.equal(cssResearchInteractive(s),true);
 for(const p of ['p1','p2'])s=act(s,p,{type:'power'});
 s=act(s,'p1',{type:'initiative',voluntaryPenalty:-2},()=>19);s=act(s,'p2',{type:'initiative'},()=>1);
 assert.equal(s.ships[0].private_state.trial.initiative.modifiers.voluntary,-2);
 for(const p of ['p1','p2'])s=act(s,p,{type:'ew',offensive:p==='p1'?{b:8}:{}});
 for(const p of s.moveOrder)s=act(s,p,{type:'movement-done'});
 assert.equal(s.phase,'fire_commit');return s;
}
test('restricted authenticated engine executes a whole turn with a hidden hull and separate damage records',()=>{
 let s=toFire();
 const own=cssResearchView(s,'p2'),enemy=cssResearchView(s,'p1');
 assert.equal(own.ships[1].public_state.libraryId,real.id);
 assert.equal(enemy.ships[1].public_state.libraryId,fake.id);
 assert.ok(!JSON.stringify(enemy).includes(real.id));
 assert.throws(()=>act(s,'p1',{type:'fire',shipId:'b',fire:{shots:[]}}));
 assert.throws(()=>act(s,'p1',{type:'fire',fire:{shots:[{shipId:'a',mountId:'twin_nose_port',gun:1,role:'offensive',mode:'Flash'}]}}));
 s=act(s,'p1',{type:'fire',fire:{shots:[{shipId:'a',targetId:'b',mountId:'twin_nose_port',gun:1,role:'offensive',mode:'Standard',order:1}]}});
 assert.equal(cssResearchView(s,'p2').researchDefence,null);
 const values=[1,12,1,9];let i=0;
 s=act(s,'p2',{type:'fire',fire:{shots:[]}},sides=>Math.min(sides,values[i++]??1));
 for(let n=0;s.phase==='fire_resolution'&&n<12;n++){
  const actor=requiredActors(s)[0],v=cssResearchView(s,actor);
  if(v.privatePhase)s=act(s,actor,{type:'private-phase-complete',taskId:v.privatePhase.id,value:v.privatePhase.choices[0]},()=>1);
  else if(v.damageChoice)s=act(s,actor,{type:'damage-choice',attackId:v.damageChoice.attackId,value:v.damageChoice.choices[0]},()=>1);
  else s=act(s,actor,{type:'defence',assignments:[],directions:Object.fromEntries(v.researchDefence.directions.map(d=>[d.id,d.choices[0]]))},sides=>Math.min(sides,values[i++]??1));
 }
 assert.equal(s.turn,2);assert.equal(s.phase,'power');
 assert.equal(s.ships[1].private_state.trial.chameleon.revealed,false);
 assert.ok(s.ships[1].private_state.trial.chameleon.combatJournal.length>0);
 assert.ok(!JSON.stringify(cssResearchView(s,'p1')).includes(real.id));
});
test('research view and command boundary do not expose an opposing trial or enable an ordinary saved snapshot',async()=>{
 const s=fresh(),game={id:'g',title:'Test',revision:0,status:'active'},url='https://test.invalid/games/g/battle-command';
 assert.throws(()=>act({...s,cssInteractiveResearch:undefined},'p1',{type:'power'}));
 assert.throws(()=>act(s,'p1',{type:'power',shipId:'b'}));
 assert.throws(()=>act(s,'not-member',{type:'power'}));
 const db={prepare:sql=>({bind:(...args)=>({sql,args})}),batch:async stmts=>{assert.ok(stmts[0].sql.includes('UPDATE battle_states'));assert.ok(stmts.slice(1).every(x=>!JSON.stringify(x).includes(real.id)));}};
 const run=(state,body,user='p1')=>cssBattleInspection({req:new Request(url,{method:'POST',body:JSON.stringify(body)}),db,game,members,user:{id:user},route:'battle-command',state});
 assert.equal((await run(s,{expectedRevision:9,command:{type:'power'}})).status,409);
 assert.equal((await run(s,{expectedRevision:0,command:{type:'power',shipId:'b'}})).status,400);
 assert.equal((await run({...s,cssInteractiveResearch:undefined},{expectedRevision:0,command:{type:'power'}})).status,409);
 assert.equal((await run(s,{expectedRevision:0,command:{type:'power'}},'outsider')).status,403);
 const r=await run(s,{expectedRevision:0,command:{type:'power'}});
 assert.equal(r.status,200);assert.equal((await r.json()).events,undefined);
});
test('apparent acceleration bound and gun count are based on reviewed hull data',()=>{
 const profile=hullProfile(fake.id);
 assert.equal(profile.scs.systems.find(s=>s.kind==='engine').iconValue,10);
 assert.ok(Number.isInteger(apparentAccelerationUpperBound(profile)));
 const shots=Array.from({length:4},()=>({weaponId:'twin-array',mode:'Standard'}));
 assert.equal(apparentWeaponsCompatible(fake,shots),true);
 assert.equal(apparentWeaponsCompatible(fake,[...shots,...shots]),false);
 assert.equal(apparentWeaponsCompatible(fake,[{weaponId:'uninstalled'}]),false);
});

test('false weapon announcement is owner-controlled, validated, persistent and independent of actual power',()=>{
 let s=fresh();
 const apparent=hullProfile(fake.id),ids=apparent.weaponMounts.map(m=>m.id);
 const status=Object.fromEntries(ids.map((id,i)=>[id,i!==0]));
 const ordinary=cssResearchView(s,'p2').ships[0].public_state.weaponStatus;
 assert.ok(ordinary&&Object.keys(ordinary).length===ids.length);
 assert.throws(()=>act(s,'p1',{type:'power',apparentWeaponStatus:status}));
 assert.throws(()=>act(s,'p2',{type:'power',apparentWeaponStatus:{...status,forged:true}}));
 assert.throws(()=>act(s,'p2',{type:'power',apparentWeaponStatus:{}}));
 s=act(s,'p1',{type:'power'});
 s=act(s,'p2',{type:'power',apparentWeaponStatus:status});
 s=JSON.parse(JSON.stringify(s));
 assert.deepEqual(cssResearchView(s,'p1').ships[1].public_state.weaponStatus,status);
 assert.deepEqual(cssResearchView(s,'p2').ships[1].private_state.trial.chameleon.apparentWeaponStatus,status);
 assert.deepEqual(s.ships[1].private_state.trial.powerAllocation.deactivated,[]);
 assert.ok(!JSON.stringify(cssResearchView(s,'p1')).includes(real.id));
 const t=s.ships[1].private_state.trial;
 t.chameleon.revealed=true;
 assert.equal(cssResearchView(s,'p1').ships[1].public_state.weaponStatus,null);
 t.powerAllocation.deactivated=[t.chameleon.sensorSystemId];
 assert.ok(cssResearchView(s,'p1').ships[1].public_state.weaponStatus);
});

test('interactive research fire uses owner-only saved public dice, never a raw replay or private roll',()=>{
 let s=toFire();s.interactiveDice=true;
 s=act(s,'p1',{type:'fire',fire:{shots:[{shipId:'a',targetId:'b',mountId:'twin_nose_port',gun:1,role:'offensive',mode:'Standard',order:1}]}});
 s=act(s,'p2',{type:'fire',fire:{shots:[]}});
 const random=sides=>1;let requests=0;
 for(let n=0;(s.diceRequest||s.phase==='fire_resolution')&&n<100;n++){
  if(s.diceRequest){
   const r=s.diceRequest,other=r.actorId==='p1'?'p2':'p1';
   if(!r.values)requests++;
   const projected=cssResearchView(s,'p1');
   assert.equal(projected.diceRequest.id,r.id);
   assert.equal(projected.diceRequest.presentation,undefined);
   assert.equal(projected.diceTransaction,undefined);
   assert.ok(!JSON.stringify(projected).includes(real.id));
   assert.doesNotMatch(r.label,/Private CSS|End Of Turn Check/);
   assert.throws(()=>act(s,other,{type:'dice-roll',requestId:r.id},random));
   assert.throws(()=>act(s,r.actorId,{type:'dice-roll',requestId:r.id,values:[20]},random));
   s=act(JSON.parse(JSON.stringify(s)),r.actorId,{type:r.values?'dice-ok':'dice-roll',requestId:r.id},random);
  }else{
   const actor=requiredActors(s)[0],v=cssResearchView(s,actor);
   if(v.privatePhase)s=act(s,actor,{type:'private-phase-complete',taskId:v.privatePhase.id,value:v.privatePhase.choices[0]},()=>1);
  else if(v.damageChoice)s=act(s,actor,{type:'damage-choice',attackId:v.damageChoice.attackId,value:v.damageChoice.choices[0]},random);
   else s=act(s,actor,{type:'defence',assignments:[],directions:Object.fromEntries(v.researchDefence.directions.map(d=>[d.id,d.choices[0]]))},random);
  }
 }
 assert.ok(requests>=1);
 assert.equal(s.turn,2);assert.equal(s.diceRequest,null);
 assert.ok(!JSON.stringify(cssResearchView(s,'p1')).includes(real.id));
});

import {initialiseCSSDefences,recordCSSAdaptiveExposures,apparentAdaptiveArmour} from '../shared/chameleon-defences.mjs';
test('provisioned adaptive CSS research EW validates owner choice and publishes only committed apparent allocations',()=>{
 let s=fresh(),h=hullProfile('minbari-white-star-v3-2e-sf'),t=s.ships[1].private_state.trial;
 t.chameleon=initialiseCSSDefences({...t.chameleon,disguiseHullId:h.id,apparentDamage:newCondition(h.id).damage},h);
 // Earlier-turn exposure; no actual armour exists on this Centurion fixture.
 t.chameleon=recordCSSAdaptiveExposures(t.chameleon,[{attackId:'previous-hit',weaponCategory:'particle',damageBeforeArmour:5}],1);
 s.turn=2;
 for(const p of ['p1','p2'])s=act(s,p,{type:'power'});
 s=act(s,'p1',{type:'initiative'},()=>19);s=act(s,'p2',{type:'initiative'},()=>1);
 assert.equal(s.phase,'ew_commit');assert.equal(cssResearchInteractive(s),true);
 assert.throws(()=>act(s,'p1',{type:'ew',apparentAdaptiveArmour:{particle:1}}));
 assert.throws(()=>act(s,'p2',{type:'ew',apparentAdaptiveArmour:{laser:1}}));
 s=act(s,'p2',{type:'ew',apparentAdaptiveArmour:{particle:1}});
 assert.deepEqual(cssResearchView(s,'p1').ships[1].public_state.adaptiveArmour,{});
 assert.equal(cssResearchView(s,'p2').ships[1].private_state.trial.chameleon.apparentDefences.advancedSystems.adaptiveArmour.allocated.particle,1);
 s=act(JSON.parse(JSON.stringify(s)),'p1',{type:'ew'});
 const enemy=cssResearchView(s,'p1');
 assert.deepEqual(enemy.ships[1].public_state.adaptiveArmour,{particle:1});
 assert.ok(!JSON.stringify(enemy).includes(real.id));
 assert.ok(!JSON.stringify(enemy).includes('previous-hit'));
 assert.ok(!s.ships[1].private_state.trial.advancedSystems);
});

import {privateMultiplayerView} from '../shared/private-multiplayer-view.mjs';
test('normal multiplayer envelope uses the same public phase and visible hull as private projection',async()=>{
 const s=fresh(),game={id:'g',title:'Fleet battle',revision:0,status:'active',private_fleets:1};
 const owner=privateMultiplayerView(s,'p2'),enemy=privateMultiplayerView(s,'p1');
 assert.equal(enemy.automated,true);assert.equal(enemy.phase.id,s.phase);assert.equal(owner.phase.id,s.phase);
 assert.equal(enemy.ships[1].public_state.libraryId,fake.id);
 assert.equal(enemy.ships[1].public_state.combatPoints,fake.combatPoints);
 assert.equal(owner.ships[1].public_state.libraryId,real.id);
 assert.equal(owner.ships[1].private_state.apparentShip.public_state.libraryId,fake.id);
 assert.equal(enemy.ships[1].private_state,undefined);
 assert.ok(!JSON.stringify(enemy).includes(real.id));
 assert.equal(enemy.cssPreview,undefined);assert.equal(enemy.interactive,undefined);
 const get=async(player,route)=>await (await cssBattleInspection({req:new Request('https://test.invalid/games/g'+(route?'/'+route:'')),db:null,game,members,user:{id:player},route,state:s})).json();
 const response=await get('p1');assert.equal(response.automated,true);assert.equal(response.cssPreview,undefined);assert.deepEqual(await get('p1','export'),response);
 assert.equal(response.game.phase_id,response.phase.id);assert.ok(!JSON.stringify(response).includes(real.id));
});

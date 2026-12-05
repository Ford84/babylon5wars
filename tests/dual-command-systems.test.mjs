import {PHASE_AUTOMATIC} from '../shared/battle-phase-automatic.mjs';
import {runPassiveActions} from '../shared/battle-passive.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile} from '../shared/hull-registry.mjs';
import {newCondition,effectiveCondition,resolveShipCritical,projectTrial} from '../shared/ship-condition.mjs';
import {commandSystems,chooseCommandSystem,currentCommandSystem,applyCommandCritical} from '../shared/command-systems.mjs';
import {createBattle,executeBattle,battleView,requiredActors} from '../shared/automated-battle.mjs';
import {weaponReadiness} from '../shared/weapon-readiness.mjs';
import {initialWeaponHistory} from '../shared/weapon-resolution.mjs';
const ids=['centauri-emperors-transport-v2-2e-sf','centauri-primus-maximus-v2-2e-v4'];
const opponent='centauri-vorchan-v3-2e-sf';
const make=id=>({libraryId:id,condition:newCondition(id),weaponReadiness:initialWeaponHistory(1,id)});
const hit=(t,id,roll,turn=1)=>{t=structuredClone(t);t.condition.damage.tracks[id].marked=1;return resolveShipCritical(t,turn,{systemId:id,kind:'damage',excess:0},roll).trial;};
for(const id of ids)test(id+' independent command criticals, switching and complete loss',()=>{
 const h=hullProfile(id),[a,b]=commandSystems(h);assert.ok(a&&b);assert.equal(h.selectable,true);assert.equal(h.automaticCombatReady,true);
 let t=chooseCommandSystem(h,make(id),a.id);
 const normal=effectiveCondition(t,2);
 t=hit(t,b.id,14); // 15: sensor controls damaged
 assert.equal(t.condition.effects.commandSystems[b.id].sensorLoss,2);
 assert.equal(effectiveCondition(t,2).sensorStrength,normal.sensorStrength);
 assert.equal(effectiveCondition(t,2).offensiveLimited,false);
 t=chooseCommandSystem(h,t,b.id);
 assert.equal(effectiveCondition(t,2).sensorStrength,normal.sensorStrength-2);
 assert.equal(effectiveCondition(t,2).offensiveLimited,true);
 t=hit(t,a.id,8); // 9: initiative -1
 assert.equal(effectiveCondition(t,2).initiativeModifier,normal.initiativeModifier);
 t=chooseCommandSystem(h,t,a.id);
 assert.equal(effectiveCondition(t,2).initiativeModifier,normal.initiativeModifier-1);
 t.condition.damage.tracks[a.id].marked=a.boxes;
 assert.equal(currentCommandSystem(h,t),b.id);
 assert.equal(effectiveCondition(t,2).commandDisabled,false);
 assert.throws(()=>chooseCommandSystem(h,t,a.id),/surviving command/);
 t.condition.damage.tracks[b.id].marked=b.boxes;
 t=projectTrial(JSON.parse(JSON.stringify(t)),3);
 for(const turn of [3,4,20]){
  const e=effectiveCondition(t,turn);assert.equal(e.commandDisabled,true);assert.equal(e.sensorStrength,0);assert.equal(e.freeThrust,0);
  assert.equal(weaponReadiness({trial:t,mountId:h.weaponMounts[0].id,turn}).ready,false);
  assert.equal(e.shipDestroyed,false);
 }
});
test('transient and cumulative command effects stay on the affected system',()=>{
 const h=hullProfile(ids[1]),[a,b]=commandSystems(h),t=chooseCommandSystem(h,make(h.id),a.id),effects=t.condition.effects;
 const allocation={defensive:3,offensive:{enemy:4},elint:{}};
 applyCommandCritical(effects,b.id,8,1,allocation);
 applyCommandCritical(effects,b.id,24,1,allocation);
 applyCommandCritical(effects,b.id,20,1,allocation);
 assert.equal(effectiveCondition(t,2).commandDisabled,false);
 const chosen=chooseCommandSystem(h,t,b.id);
 assert.equal(effectiveCondition(chosen,2).commandDisabled,true);
 assert.equal(effectiveCondition(chosen,2).initiativeModifier,-8);
 assert.equal(effectiveCondition(chosen,2).ewLock.defensive,3);
 assert.equal(effectiveCondition(chosen,3).commandDisabled,false);
 assert.equal(effectiveCondition(chosen,3).initiativeModifier,-4);
 assert.equal(effectiveCondition(chosen,3).ewLock,null);
 assert.equal(effectiveCondition(chosen,3).fireModifier,-1);
});
test('normal single command path remains compatible',()=>{
 const h=hullProfile(opponent),t=make(opponent);
 assert.throws(()=>chooseCommandSystem(h,t,'command'),/backup C&C/);
 const after=hit(t,'command',14);
 assert.equal(after.condition.effects.sensorLoss,2);
 assert.equal(after.condition.effects.commandSystems,undefined);
});
test('real staged command ship: EW validates selected system, hides selection until reveal and preserves save',()=>{
 const row=(id,owner,lib,q,facing)=>({id,owner_id:owner,label:hullProfile(lib).name,q,r:10,facing,speed:0,private_state:{trial:{libraryId:lib,shipDataRevision:hullProfile(lib).dataRevision,fighterFlights:{}}}});
 const h=hullProfile(ids[1]),[a,b]=commandSystems(h);
 let s=createBattle([row('a','p1',h.id,5,1),row('b','p2',opponent,8,4)],[{user_id:'p1'},{user_id:'p2'}],'standard',{operations:true});
 const die=(n,ctx)=>ctx?.actorId==='p2'?12:8;
 let guard=0;
 while(s.phase==='power'&&guard++<10){const actor=requiredActors(s)[0],ship=s.ships.find(x=>x.owner_id===actor);s=executeBattle(s,actor,{type:'power',shipId:ship.id},die);}
 guard=0;
 while(s.phase==='initiative'&&guard++<10){const actor=requiredActors(s)[0],ship=s.ships.find(x=>x.owner_id===actor);s=executeBattle(s,actor,{type:'initiative',unitId:ship.id},die);}
 assert.equal(s.phase,'ew_commit');
 const t=s.ships[0].private_state.trial;
 applyCommandCritical(t.condition.effects,a.id,15,0,{});
 assert.throws(()=>executeBattle(s,'p1',{type:'ew',shipId:'a',commandSystemId:'enemy-command',defensive:0,offensive:{}},die),/surviving command/);
 assert.throws(()=>executeBattle(s,'p1',{type:'ew',shipId:'a',commandSystemId:a.id,defensive:h.sensorStrength,offensive:{}},die),/EW exceeds/);
 s=executeBattle(s,'p1',{type:'ew',shipId:'a',commandSystemId:b.id,defensive:h.sensorStrength,offensive:{}},die);
 assert.equal(s.ships[0].private_state.trial.ewAllocation.commandSystemId,b.id);
 assert.equal(s.ships[0].private_state.trial.activeCommandSystemId,undefined);
 const hidden=battleView(s,'p2').ships[0];assert.equal(hidden.private_state,undefined);assert.equal(hidden.public_state.ew,undefined);
 s=JSON.parse(JSON.stringify(s));
 s=executeBattle(s,'p2',{type:'ew',shipId:'b',defensive:0,offensive:{}},die);
 assert.equal(s.ships[0].private_state.trial.activeCommandSystemId,b.id);
 assert.equal(effectiveCondition(s.ships[0].private_state.trial,1).sensorStrength,h.sensorStrength);
 assert.equal(battleView(s,'p2').ships[0].public_state.ew.commandSystemId,b.id);
});

test('passive command ship preserves nonzero fixed EW on surviving backup and trims it to current output',()=>{
 const h=hullProfile(ids[1]),[a,b]=commandSystems(h),t=make(h.id);
 t.powerAllocation={turn:2,extraEW:0};
 t.condition.damage.tracks[a.id].marked=a.boxes;
 applyCommandCritical(t.condition.effects,b.id,8,1,{defensive:3,offensive:{enemy:4},elint:{}});
 const ship={id:'subject',owner_id:'p1',private_state:{trial:t}},enemy={id:'enemy',owner_id:'p2',private_state:{trial:make(opponent)}};
 const s={turn:2,phase:'ew_commit',ships:[ship,enemy],passivePlayerId:'p1',journal:[]};
 let command;
 const capture=()=>{command=null;runPassiveActions(s,undefined,{requiredActors:()=>command?[]:['p1'],attackShips:()=>s.ships,executeCommand:(state,actor,c)=>{command=c;return {...state,journal:[]};}});return command;};
 assert.deepEqual(capture(),{type:'ew',shipId:'subject',commandSystemId:b.id,defensive:3,offensive:{enemy:4},elint:{defensive:{},disruption:{},blanket:0}});
 t.condition.effects.sensorLoss=h.sensorStrength-5;
 assert.equal(capture().defensive,3);assert.equal(command.offensive.enemy,2);
 enemy.withdrawn=true;assert.equal(capture().defensive,5);assert.deepEqual(command.offensive,{});
});

test('automatic EW cannot hide the choice of a working backup C&C',()=>{
 const h=hullProfile(ids[1]),[a,b]=commandSystems(h),t=make(h.id);
 t.powerAllocation={turn:2,extraEW:0};
 applyCommandCritical(t.condition.effects,a.id,24,1,{});
 const ship={id:'subject',owner_id:'p1',private_state:{trial:t}};
 const s={turn:2,phase:'ew_commit',ships:[ship],locks:{},unitPhaseLocks:{},journal:[]};
 const ctx={members:()=>['p1'],markShip:()=>{s.locks.p1=true;},attackShips:()=>s.ships,finishEW:()=>{}};
 assert.equal(effectiveCondition(t,2).sensorStrength,0);
 assert.equal(PHASE_AUTOMATIC.ew_commit(s,()=>1,ctx),false);
 assert.equal(s.locks.p1,undefined);
 assert.equal(effectiveCondition(chooseCommandSystem(h,t,b.id),2).sensorStrength,h.sensorStrength);
});

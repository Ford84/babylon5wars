import test from 'node:test';
import assert from 'node:assert/strict';
import {initialiseBallisticLaunchers,commitShipBallistics,launchOptions,revealBallisticLaunches,ballisticBattleView,powerBallisticLaunchers} from '../shared/ballistic-battle.mjs';
import {resolveEnergyMineTier,advanceEnergyMineAttack,energyMineBattleView} from '../shared/energy-mine-battle.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {newSentriFlight} from '../shared/centauri-combat-data.mjs';
import {MAP_PRESETS} from '../shared/battle-setup.mjs';
const id='centauri-vorchan-v3-2e-sf',base=hullProfile(id),mount={id:'mine',weaponId:'energy-mine',arc:{verified:true,coverageDegrees:360,start:0,end:0}},h={...base,weaponMounts:[mount]},map=MAP_PRESETS.standard;
function ship(id2,owner,q,r){return {id:id2,owner_id:owner,label:id2,q,r,facing:1,public_state:{libraryId:id},private_state:{trial:{libraryId:id,condition:newCondition(id),powerAllocation:{turn:1,deactivated:[],reactorShutdown:false}}}};}
function launch(){
 const source=ship('a','p1',1,1),target=ship('b','p2',5,1);source.private_state.trial.ballisticLaunchers=initialiseBallisticLaunchers(h);
 const options=launchOptions(source,[source,target],1,{hull:h,map});assert.ok(options[0].proximity);
 const orders=[{mountId:'mine',salvos:[],targetHex:{q:5,r:1}}];
 const r=commitShipBallistics(source,[source,target],1,orders,{hull:h,map});source.private_state.trial=r.trial;
 return {source,target,r};
}
test('mine launch validates board hex, consumes independent generated charge and does not reveal target',()=>{
 const {source,target,r}=launch();assert.deepEqual(r.salvos[0].target,{q:5,r:1});assert.equal(r.trial.ballisticLaunchers.mine.stored,0);
 const s={phase:'movement',turn:1,ships:[source,target],ballisticOrders:[{salvos:r.salvos}]};
 assert.equal(revealBallisticLaunches(s)[0].target,undefined);assert.equal(ballisticBattleView(s,'p2',[source,target]).ballisticSalvos[0].target,undefined);
 assert.equal(powerBallisticLaunchers(r.trial,h,2,{deactivated:[],reactorShutdown:false}).ballisticLaunchers.mine.stored,0);
 source.private_state.trial.ballisticLaunchers=initialiseBallisticLaunchers(h);
 assert.throws(()=>commitShipBallistics(source,[target],1,[{mountId:'mine',salvos:[],targetHex:{q:-1,r:1}}],{hull:h,map}));
});
test('mine detonation prompts only at impact and damages friendly and enemy fighters once each without collateral',()=>{
 const {source,target,r}=launch(),f={...newSentriFlight(),id:'f',owner_id:'p1',kind:'fighter-flight',status:'deployed',q:5,r:1,facing:4},g={...newSentriFlight(),id:'g',owner_id:'p2',kind:'fighter-flight',status:'deployed',q:6,r:1,facing:4},z={...newSentriFlight(),id:'z',owner_id:'p2',kind:'fighter-flight',status:'deployed',q:7,r:1,facing:4};
 target.q=15;const units=[source,target,f,g,z],s={turn:1,phase:'fire_resolution',ships:[source,target],fighterFlights:[f,g,z],ballisticSalvos:r.salvos,journal:[]};
 assert.equal(resolveEnergyMineTier(s,units),false);assert.deepEqual(energyMineBattleView(s).mine.target,{q:5,r:1});
 const act=(value,die=()=>1)=>{const p=s.energyMinePending;return advanceEnergyMineAttack(s,p.actorId,{type:'energy-mine-action',id:p.id,stage:p.stage,...(value!==undefined?{value}:{})},die,units);};
 assert.throws(()=>advanceEnergyMineAttack(s,'p2',{type:'energy-mine-action',id:s.energyMinePending.id,stage:'hit'},()=>1,units));
 act();while(s.energyMinePending.stage!=='result')act(s.energyMinePending.choices[0]);
 assert.ok(f.fighters.every(x=>x.damage>0));assert.ok(g.fighters.every(x=>x.damage>0));assert.ok(z.fighters.every(x=>x.damage===0));assert.deepEqual(s.energyMinePending.recipients.map(x=>[x.targetId,x.damage]),[['f',30],['g',10]]);
 act();assert.equal(s.energyMinePending,null);assert.equal(s.ballisticSalvos[0].resolved,true);
});
test('fizzle and cancelled mine do not apply damage',()=>{
 const {source,target,r}=launch(),units=[source,target],s={turn:1,phase:'fire_resolution',ships:units,ballisticSalvos:r.salvos,journal:[]};
 resolveEnergyMineTier(s,units);
 for(const roll of [20,7]){const p=s.energyMinePending;advanceEnergyMineAttack(s,p.actorId,{type:'energy-mine-action',id:p.id,stage:p.stage},()=>roll,units);}
 assert.equal(s.energyMinePending.stage,'result');assert.deepEqual(s.energyMinePending.recipients,[]);assert.equal(s.ballisticSalvos[0].impact.kind,'fizzle');
 const cancelled={...s,energyMinePending:null,energyMineResolvedTurn:null,ballisticSalvos:[{...r.salvos[0],cancelled:true}]};assert.equal(resolveEnergyMineTier(cancelled,units),true);
});

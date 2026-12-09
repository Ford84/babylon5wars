import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile} from '../shared/hull-registry.mjs';
import {newCondition,effectiveCondition,projectTrial} from '../shared/ship-condition.mjs';
import {createVorlonPower,prepareVorlonAllocation,settleVorlonMovement,capacitorCharge} from '../shared/vorlon-power.mjs';
import {initialiseMovementPhase} from '../shared/battle-movement-phase.mjs';
import {movementOptions} from '../shared/movement-options.mjs';
import {commitMovement} from '../shared/movement-commit.mjs';
const turn=1;
function fixture(name,{charge=0,purchase=0,shutdown=false,destroyCap=false,destroyEngine=false}={}){
 const h=hullProfile('vorlon-'+name+'-v2-2e-sf'),cap=h.scs.systems.find(s=>s.kind==='capacitor'),engine=h.scs.systems.find(s=>s.kind==='engine');
 let t={libraryId:h.id,condition:newCondition(h.id),vorlonPower:createVorlonPower(h,{[cap.id]:charge})};
 if(destroyCap)t.condition.damage.tracks[cap.id].marked=cap.boxes;
 if(destroyEngine)t.condition.damage.tracks[engine.id].marked=engine.boxes;
 const allocation=prepareVorlonAllocation({hull:h,trial:t,turn,condition:effectiveCondition(t,turn),purchasedThrust:purchase,shutdown});
 t=projectTrial({...t,vorlonPower:allocation.state,powerAllocation:allocation.allocation},turn);
 const ship={id:'v',owner_id:'p1',q:6,r:10,facing:1,speed:2,private_state:{trial:t}};
 const state={turn,ships:[ship],phase:'jump_formation',mapPreset:'standard',mapEnvironment:'normal-space',operations:false,journal:[],scenario:{},locks:{}};
 initialiseMovementPhase(state,{next:(s,p)=>s.phase=p,checkVictory:()=>false,die:()=>1});
 return {ship,h,cap,engine};
}
const options=(s,p)=>movementOptions(s,turn).flatMap(o=>o.choices).find(c=>p(c.action));
const move=(ship,action)=>{const r=commitMovement({ship,turn,action});return {...ship,...r.nextShip,private_state:r.nextPrivateState};};
for(const name of ['battle-destroyer','light-cruiser'])test(name+' purchased thrust is settled exactly once and usable by the staged movement reducer',()=>{
 const {ship,h,cap}=fixture(name,{purchase:1}),before=ship.private_state.trial;
 const expected=cap.rechargeRate-Math.ceil(h.engineEfficiency.power/h.engineEfficiency.thrust);
 assert.equal(capacitorCharge(before.vorlonPower),expected);
 assert.equal(before.vorlonPower.payments['movement-thrust'].cost,Math.ceil(h.engineEfficiency.power/h.engineEfficiency.thrust));
 const accelerate=options(ship,a=>a.type==='speed'&&a.change===1);assert.ok(accelerate,'actual movement options must offer acceleration');
 const next=move(ship,accelerate.action);assert.equal(next.speed,3);assert.deepEqual(next.private_state.trial.vorlonPower,before.vorlonPower);
 const advance=move(next,{type:'advance',hexes:1});assert.equal(advance.private_state.trial.movement.state.remaining,2);assert.deepEqual(advance.private_state.trial.vorlonPower,before.vorlonPower);
 assert.throws(()=>move(ship,{...accelerate.action,purchasedThrust:2}),/match committed/);
 const missing=structuredClone(ship);delete missing.private_state.trial.vorlonPower.payments['movement-thrust'];assert.throws(()=>move(missing,{type:'advance',hexes:1}),/Missing settled capacitor/);
});
test('destroyed capacitor permits basic thrust, but cannot purchase power',()=>{
 const {ship}=fixture('battle-destroyer',{destroyCap:true});assert.equal(capacitorCharge(ship.private_state.trial.vorlonPower),0);
 const accelerate=options(ship,a=>a.type==='speed'&&a.change===1);assert.ok(accelerate);const next=move(ship,accelerate.action);assert.equal(next.speed,3);assert.equal(capacitorCharge(next.private_state.trial.vorlonPower),0);
 assert.throws(()=>fixture('battle-destroyer',{destroyCap:true,purchase:1}),/Insufficient power/);
});
test('voluntary capacitor shutdown doubles recharge but does not shut down the engine',()=>{
 const {ship,cap}=fixture('battle-destroyer',{shutdown:true});assert.equal(capacitorCharge(ship.private_state.trial.vorlonPower),Math.min(cap.boxes,cap.rechargeRate*2));
 const accelerate=options(ship,a=>a.type==='speed'&&a.change===1);assert.ok(accelerate);assert.equal(move(ship,accelerate.action).speed,3);
});
test('destroyed engine allows inertial movement only',()=>{
 const {ship}=fixture('battle-destroyer',{destroyEngine:true});assert.equal(options(ship,a=>a.type==='speed'),undefined);assert.equal(options(ship,a=>a.type==='turn'),undefined);assert.equal(move(ship,{type:'advance',hexes:1}).private_state.trial.movement.state.remaining,1);
 assert.throws(()=>fixture('battle-destroyer',{destroyEngine:true,purchase:1}),/Engine unavailable/);
});

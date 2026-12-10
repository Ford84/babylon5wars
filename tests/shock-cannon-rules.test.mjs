import test from 'node:test';
import assert from 'node:assert/strict';
import SHOCK_CANNON from '../shared/weapons/shock-cannon.mjs';
import {shockReactorCapacity,shockImpact,applyShockCannonHit,applyShockFighterDropout} from '../shared/shock-cannon-rules.mjs';
const systems=[{"id":"gun","kind":"weapon","boxes":6,"armour":4,"verified":true},{"id":"structure","kind":"structure","boxes":20,"armour":5,"verified":true}];
const fixture=()=>({tracks:{gun:{marked:0},structure:{marked:0}},criticalCandidates:[],shipDestroyed:false});
test('Esharan printed weapon card',()=>{assert.equal(SHOCK_CANNON.powerRequired,4);assert.deepEqual(SHOCK_CANNON.fireControl,[3,3,3]);assert.equal(SHOCK_CANNON.intercept,null);assert.equal(SHOCK_CANNON.armingTurns,2);assert.equal(SHOCK_CANNON.rangePenaltyPerHex,-1);assert.deepEqual(SHOCK_CANNON.firingOptions[0].damageDice,{count:1,sides:10,bonus:4,perHex:0});});
test("printed example: 12 damage destroys six-box system and drains one power",()=>{let state=fixture();let r=applyShockCannonHit({state,systems,selected:"gun",structure:"structure",damage:12,reactorCapacity:30});if(r.state.tracks.gun.marked!==6||r.state.tracks.structure.marked!==0||r.powerLost!==1||state.tracks.gun.marked!==0||!r.state.criticalCandidates.includes("gun"))throw Error("example");});
test("structure is never marked and each volley rounds down",()=>{let s=fixture();for(const damage of [3,3,8]){s=applyShockCannonHit({state:s,systems,selected:"structure",structure:"structure",damage,reactorCapacity:30}).state;}if(s.tracks.structure.marked!==0||s.shockPowerLoss!==2||s.criticalCandidates.length)throw Error("structure");});
test("repeated drain saturates without destroying the ship",()=>{let s=fixture();s.shockPowerLoss=29;const r=applyShockCannonHit({state:s,systems,selected:null,structure:"structure",damage:14,reactorCapacity:30});if(r.state.shockPowerLoss!==30||r.powerLost!==1||!r.reactorDrained||r.state.shipDestroyed)throw Error("cap");});
test("adaptive protection remains distinct from ignored permanent armour",()=>{const r=shockImpact({damage:12,remaining:6,adaptiveArmour:2,reactorCapacity:30});if(r.marked!==6||r.structureDamage!==2||r.powerLost!==0)throw Error("adaptive");});
test("a surviving fighter must drop out at the dropout step without dice",()=>{const f={slot:1,damage:5,shockDropoutTurn:4};if(!applyShockFighterDropout(f,4).forced||!applyShockFighterDropout(f,4).fighter.droppedOut||applyShockFighterDropout(f,3).forced||applyShockFighterDropout({...f,destroyed:true},4).forced||f.droppedOut)throw Error("dropout");});
test("reactor capacity derives from baseline system load plus surplus",()=>{if(shockReactorCapacity({systemsPower:{weapon:4,sensors:5,engine:2},extraPower:4})!==15||shockReactorCapacity({systemsPower:{weapon:4,sensors:5},extraPower:-2})!==7)throw Error("capacity");});

test('hardened First One Shock protection applies before power conversion, including overkill',()=>{
 const opts={systems,selected:'gun',structure:'structure',damage:14,reactorCapacity:30,hardened:true};
 const r=applyShockCannonHit({...opts,state:fixture()});
 assert.equal(r.marked,6);assert.equal(r.structureDamage,4);assert.equal(r.powerLost,1);assert.deepEqual(r.trace.map(t=>t.effectiveArmour),[2,2]);assert.equal(r.state.tracks.structure.marked,0);
 const d=applyShockCannonHit({...opts,state:fixture(),selected:'structure',damage:9});assert.equal(d.structureDamage,7);assert.equal(d.powerLost,1);assert.equal(d.state.tracks.structure.marked,0);
 const e=applyShockCannonHit({...opts,state:{...fixture(),armourLoss:{structure:2}},selected:'structure',damage:9});assert.equal(e.structureDamage,8);assert.equal(e.powerLost,2);
 const blocked=applyShockCannonHit({...opts,state:fixture(),damage:1});assert.equal(blocked.marked,0);assert.equal(blocked.powerLost,0);
});

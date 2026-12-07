import test from 'node:test';
import assert from 'node:assert/strict';
import {queuePulsarAttack,advancePulsarAttack,pulsarBattleView} from '../shared/pulsar-mine-battle.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
import {newSentriFlight} from '../shared/centauri-combat-data.mjs';
const id='centauri-vorchan-v3-2e-sf',base=hullProfile(id),h={...base,weaponMounts:[{id:'pm',weaponId:'pulsar-mine'}]};
const options={hullFor:()=>h};
function fixture(){const ship={id:'s',owner_id:'a',q:0,r:0,facing:1,private_state:{trial:{libraryId:id,condition:newCondition(id),powerAllocation:{turn:1,deactivated:[],reactorShutdown:false}}}};
 const f={...newSentriFlight(),id:'f',owner_id:'b',kind:'fighter-flight',status:'deployed',q:1,r:0,facing:4};
 return {s:{phase:'movement',turn:1,ships:[ship],fighterFlights:[f],journal:[]},f,ship};
}
function act(s,value,die=()=>1){const p=s.pulsarPending;return advancePulsarAttack(s,p.actorId,{type:'pulsar-action',id:p.id,stage:p.stage,...(value!==undefined?{value}:{})},die,options);}
test('automatic movement attack is owned by the firing player, allocates damage, and cannot repeat',()=>{
 const {s,f}=fixture();assert.ok(queuePulsarAttack(s,f,options));
 while(s.pulsarPending.stage!=='roll')act(s,s.pulsarPending.choices[0]);
 assert.equal(s.pulsarPending.actorId,'a');assert.throws(()=>advancePulsarAttack(s,'b',{type:'pulsar-action',id:s.pulsarPending.id,stage:'roll'},()=>1,options));
 act(s,undefined,()=>1);while(s.pulsarPending.stage!=='result')act(s,s.pulsarPending.choices[0]);
 assert.ok(f.fighters.some(x=>x.damage>0));assert.equal(pulsarBattleView(s).result.roll,1);
 act(s);assert.equal(s.pulsarPending,null);assert.equal(queuePulsarAttack(s,f,options),false);
 assert.equal(Object.values(s.pulsarLedgers)[0].engaged,6);
});
test('low capacity prompts defender before dice, serializes choices and counts misses',()=>{
 const {s,f}=fixture();s.pulsarLedgers={ [JSON.stringify(['s','pm'])]:{turn:1,engaged:17,attacked:[]} };
 assert.ok(queuePulsarAttack(s,f,options));assert.equal(s.pulsarPending.stage,'select');assert.equal(s.pulsarPending.actorId,'b');
 act(s,3);while(s.pulsarPending.stage!=='roll')act(s,s.pulsarPending.choices[0]);
 const saved=JSON.parse(JSON.stringify(s));act(saved,undefined,()=>20);assert.equal(saved.pulsarPending.result.hits,0);
 assert.equal(saved.pulsarPending.result.ledger.engaged,18);act(saved);assert.equal(saved.pulsarPending,null);
});
test('disabled mounts, friendly craft and non-movement do not trigger',()=>{
 const {s,f,ship}=fixture();ship.private_state.trial.powerAllocation.deactivated=['pm'];assert.equal(queuePulsarAttack(s,f,options),false);
 ship.private_state.trial.powerAllocation.deactivated=[];s.phase='fire_resolution';assert.equal(queuePulsarAttack(s,f,options),false);
 s.phase='movement';f.owner_id='a';assert.equal(queuePulsarAttack(s,f,options),false);
});

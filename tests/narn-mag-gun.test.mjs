import test from 'node:test';
import assert from 'node:assert/strict';
import weapon from '../shared/weapons/mag-gun.mjs';
import {flashDamage,replayFlashAttack} from '../shared/flash-damage.mjs';
import {initialVorchanDamage,applyFlashSystem} from '../shared/vorchan-damage.mjs';
import {shipDamageDice} from '../shared/ship-damage-dice.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {newSentriFlight} from '../shared/centauri-combat-data.mjs';
const id='minbari-sharlin-v3-2e-sf',h=hullProfile(id);
const source={id:'a',owner_id:'p1',q:1,r:-1,facing:3,public_state:{libraryId:id}},target={id:'b',owner_id:'p2',q:0,r:0,facing:0,public_state:{libraryId:id}};
const a={id:'a:mag:1',shipId:'a',targetId:'b',mountId:'mag',gun:1,mode:'Flash',hit:true,roll:1,targetNumber:10,collateralAspect:{direction:'forward',relative:0}};
test('Mag Gun rolls eight physical dice, misses never explode, and criticals reduce each die',()=>{
 const dice=shipDamageDice(weapon,a,()=>4).damageDice;assert.equal(dice.length,8);
 const d=flashDamage(weapon,a,{},dice,h);assert.equal(d.damage,42);assert.equal(d.collateral,11);assert.equal(d.plasma,true);
 assert.equal(flashDamage(weapon,a,{damageLoss:2},dice,h).damage,26);
 assert.equal(flashDamage(weapon,{...a,hit:false},{},[],h).damage,0);
 assert.throws(()=>flashDamage(weapon,a,{},[4],h));
});
test('Flash plasma applies half physical armour and preserves ordinary Flash default',()=>{
 const s=initialVorchanDamage(id),sys=h.scs.systems.find(x=>x.id==='forward_structure');
 const r=applyFlashSystem({state:s,systemId:sys.id,damage:10,plasma:true});
 const ordinary=applyFlashSystem({state:s,systemId:sys.id,damage:10});
 assert.equal(r.trace[0].effectiveArmour,Math.floor(sys.armour/2));
 assert.equal(ordinary.trace[0].effectiveArmour,sys.armour);assert.equal(s.tracks[sys.id].marked,0);
});
test('rolled Flash replays saved damage and reaches friendly collateral, not distant units',()=>{
 const c={...target,id:'c',owner_id:'p1'},z={...target,id:'z',q:4};
 const f={...newSentriFlight(),id:'f',owner_id:'p1',kind:'fighter-flight',q:0,r:0,facing:0,status:'deployed'};
 const states={a:initialVorchanDamage(id),b:initialVorchanDamage(id),c:initialVorchanDamage(id),z:initialVorchanDamage(id),f};
 const args={units:[source,target,c,z,f],states,attack:a,weapon,damageDice:Array(8).fill(1),incoming:'forward'};
 const roll=h.hitCharts.forward.find(x=>x[2]==='forward_structure')[0];
 const journal=[{type:'location',targetId:'b',value:roll},{type:'location',targetId:'c',value:roll}];
 const r=replayFlashAttack({...args,journal});assert.equal(r.complete,true);assert.equal(r.damage.damage,18);assert.equal(r.damage.collateral,5);
 assert.ok(r.states.c.tracks.forward_structure.marked>0);assert.equal(r.states.z.tracks.forward_structure.marked,0);assert.ok(r.states.f.fighters.every(x=>x.damage>0));
 assert.deepEqual(replayFlashAttack({...args,journal}),r);assert.equal(states.c.tracks.forward_structure.marked,0);
 const miss=replayFlashAttack({...args,attack:{...a,hit:false},damageDice:[],journal:[]});assert.deepEqual(miss.states,states);
});

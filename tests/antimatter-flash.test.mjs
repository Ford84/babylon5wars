import test from 'node:test';import assert from 'node:assert/strict';
import weapon from '../shared/weapons/antimatter-converter.mjs';
import {antimatterDamage,flashRecipients,replayFlashAttack} from '../shared/flash-damage.mjs';
import {initialVorchanDamage,applyFlashSystem} from '../shared/vorchan-damage.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {newSentriFlight,fighterFlightStatus} from '../shared/centauri-combat-data.mjs';
import {shipDamageDice,requiresGuidedShipDamage} from '../shared/ship-damage-dice.mjs';
const id='minbari-sharlin-v3-2e-sf',h=hullProfile(id),source={id:'a',owner_id:'p1',q:1,r:-1,facing:3,public_state:{libraryId:id}},target={id:'b',owner_id:'p2',q:0,r:0,facing:0,public_state:{libraryId:id}};
const attack=(targetNumber,roll=1)=>({id:'a:converter:1',shipId:'a',targetId:'b',mountId:'converter',gun:1,mode:'Flash',targetNumber,roll,hit:roll<=targetNumber,collateralAspect:{direction:'forward',relative:0}});
const initial=()=>({a:initialVorchanDamage(id),b:initialVorchanDamage(id)});
const row=(token,section='forward')=>h.hitCharts[section].find(r=>r[2]===token)[0];
const loc=(value,targetId='b')=>({type:'location',targetId,value});
test('Converter accuracy damage has no cap, rounds collateral half up and never rolls damage dice',()=>{
 for(const [toHit,roll,expected,collateral] of [[10,7,14,4],[10,10,2,1],[10,11,0,0],[40,1,158,40]]){const r=antimatterDamage(weapon,attack(toHit,roll));assert.equal(r.raw,expected);assert.equal(r.collateral,collateral);}
 assert.equal(antimatterDamage(weapon,attack(10,7),{antimatterDamageReduced:true}).raw,6);
 assert.equal(antimatterDamage(weapon,attack(10,9),{antimatterDamageReduced:true}).raw,2);
 assert.deepEqual(shipDamageDice(weapon,attack(10,7),()=>{throw Error('No damage dice');}),{damageDice:[]});assert.equal(requiresGuidedShipDamage(attack(10)),true);
});
test('Flash overkill rerolls, primary cannot be struck while facing section remains',()=>{
 const states=initial(),sys=h.scs.systems.find(s=>s.id==='forward_structure');
 const retro=h.scs.systems.filter(s=>s.section==='forward'&&s.kind==='thruster');
 for(const s of retro)states.b.tracks[s.id].marked=s.boxes;
 const a=attack(5),args={units:[source,target],states,attack:a,weapon};
 let r=replayFlashAttack({...args,journal:[loc(20),loc(row('retro_thrust'))]});
 assert.equal(r.complete,false);assert.equal(r.trace.length,2);assert.ok(r.trace.every(x=>x.reroll));assert.equal(r.pending.chart,'forward');
 r=replayFlashAttack({...args,journal:[loc(20),loc(row('retro_thrust')),loc(row('forward_structure'))]});
 assert.equal(r.complete,true);assert.equal(r.states.b.tracks.forward_structure.marked,18-sys.armour);assert.equal(r.states.b.tracks.primary_structure.marked,0);
 assert.deepEqual(replayFlashAttack({...args,journal:[loc(20),loc(row('retro_thrust')),loc(row('forward_structure'))]}),r);assert.equal(states.b.tracks.forward_structure.marked,0);
});
test('Flash physical damage consumes armour and returns overkill without transferring to structure',()=>{
 const state=initial().b,thruster=h.scs.systems.find(x=>x.section==='forward'&&x.kind==='thruster');
 const r=applyFlashSystem({state,systemId:thruster.id,damage:thruster.armour+thruster.boxes+7});
 assert.equal(r.state.tracks[thruster.id].marked,thruster.boxes);assert.equal(r.remaining,7);assert.equal(r.state.tracks.forward_structure.marked,0);
});
test('Primary chart becomes available only after facing systems are all destroyed',()=>{
 const states=initial();for(const sys of h.scs.systems.filter(s=>s.section==='forward'))states.b.tracks[sys.id].marked=sys.boxes;
 const args={units:[source,target],states,attack:attack(4),weapon};
 const r=replayFlashAttack(args);assert.equal(r.pending.chart,'primary');
 const complete=replayFlashAttack({...args,journal:[loc(row('primary_structure','primary'))]});assert.equal(complete.complete,true);assert.ok(complete.states.b.tracks.primary_structure.marked>0);
});
test('collateral reaches friendly ships and each individual fighter, but not other hexes',()=>{
 const friendly={...target,id:'c',owner_id:'p1'},remote={...target,id:'z',q:4};
 const f={...newSentriFlight(),id:'f',owner_id:'p1',kind:'fighter-flight',q:0,r:0,facing:0,status:'deployed'};
 const states={...initial(),c:initialVorchanDamage(id),z:initialVorchanDamage(id),f};const a=attack(8,1);
 const r=replayFlashAttack({units:[source,target,friendly,remote,f],states,attack:a,weapon,journal:[loc(row('forward_structure')),loc(row('forward_structure'),'c')]});
 assert.equal(r.complete,true);assert.deepEqual(flashRecipients([source,target,friendly,remote,f],target).map(x=>x.id),['b','c','f']);
 assert.ok(r.states.c.tracks.forward_structure.marked>0);assert.equal(r.states.z.tracks.forward_structure.marked,0);
 assert.ok(r.states.f.fighters.every(x=>x.damage>0));assert.equal(r.trace.filter(t=>t.targetId==='f').length,6);
});

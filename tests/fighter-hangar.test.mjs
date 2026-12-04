import test from 'node:test';import assert from 'node:assert/strict';
import {fighterHangarOptions,validateFighterHangar,applyFighterHangar} from '../shared/fighter-hangar.mjs';
import {newFighterFlight,RAZIK_FLIGHT_DATA} from '../shared/centauri-combat-data.mjs';
const hull={faction:'Centauri',hangar:{fighters:12}},ship={id:'c',owner_id:'p',q:2,r:3,facing:0,speed:0,private_state:{trial:{condition:{effects:{}}}}};
function flight(id,status,count){return {...newFighterFlight(RAZIK_FLIGHT_DATA.id,count),id,label:id,carrierId:'c',owner_id:'p',q:2,r:3,speed:0,facing:0,status};}
const log=()=>{};
test('partial recovery preserves damage and pilot injury; replacement consumes reserve after two full turns',()=>{const s={turn:1,fighterFlights:[flight('a','deployed',3)]};const a=s.fighterFlights[0];a.fighters[0].damage=2;a.fighters[0].pilot='injured';let o={fighterSupport:fighterHangarOptions(s,ship,hull,true)};applyFighterHangar(s,ship,o,validateFighterHangar(s,ship,o,{recoverFighters:['a:1']}),log);assert.equal(a.fighters.length,2);const landed=s.fighterFlights[1];assert.equal(landed.fighters[0].damage,2);assert.equal(landed.fighters[0].pilot,'injured');s.turn=2;assert.equal(fighterHangarOptions(s,ship,hull,true).pilots.length,0);s.turn=3;o={fighterSupport:fighterHangarOptions(s,ship,hull,true)};applyFighterHangar(s,ship,o,validateFighterHangar(s,ship,o,{replacePilots:[landed.id+':1']}),log);assert.equal(ship.private_state.trial.replacementPilots,5);assert.equal(landed.fighters[0].pilot,undefined);assert.equal(landed.fighters[0].damage,2);});
test('recombination preserves surviving fighter count',()=>{const s={turn:4,fighterFlights:[flight('a','aboard',3),flight('b','aboard',3)]};s.fighterFlights[0].fighters[0].destroyed=true;const o={fighterSupport:fighterHangarOptions(s,ship,hull,true)};applyFighterHangar(s,ship,o,validateFighterHangar(s,ship,o,{recombineFlights:[o.fighterSupport.combine[0].id]}),log);assert.equal(s.fighterFlights[2].fighters.length,5);assert.equal(s.fighterFlights[0].fighters.length,1);assert.equal(s.fighterFlights[1].fighters.length,0);});

test('recovering the last flying fighter preserves the dropped-out remainder for repairs',()=>{
 const original=flight('a','deployed',3);
 Object.assign(original.fighters[1],{droppedOut:true,damage:3,recovery:{carrierId:'c',arrival:3}});
 Object.assign(original.fighters[2],{droppedOut:true,pilot:'killed'});
 const s={turn:2,fighterFlights:[original]};
 const o={fighterSupport:fighterHangarOptions(s,ship,hull,true)};
 applyFighterHangar(s,ship,o,validateFighterHangar(s,ship,o,{recoverFighters:['a:1']}),log);
 assert.equal(original.status,'dropped-out');
 assert.deepEqual(original.fighters[0].recovery,{carrierId:'c',arrival:3});
 assert.equal(s.fighterFlights[1].fighters.length,1);
});

test('recombination keeps aircraft awaiting repairs in their original hangar',()=>{
 const original=flight('a','aboard',2);
 Object.assign(original.fighters[0],{droppedOut:true,repairing:true,damage:3,repairLandedTurn:2});
 const s={turn:4,fighterFlights:[original,flight('b','aboard',2)]};
 const o={fighterSupport:fighterHangarOptions(s,ship,hull,true)};
 applyFighterHangar(s,ship,o,validateFighterHangar(s,ship,o,{recombineFlights:[o.fighterSupport.combine[0].id]}),log);
 assert.equal(original.status,'aboard');
 assert.equal(original.fighters.length,1);
 assert.equal(original.fighters[0].repairLandedTurn,2);
 assert.equal(s.fighterFlights[2].fighters.length,3);
});

import test from 'node:test';import assert from 'node:assert/strict';
import {planetaryBombardmentPoints,resolvePlanetaryBombardment,advanceBarrenObjective} from '../shared/planetary-bombardment.mjs';
const unit=(id,type,flags={})=>({id,class:type,matter:false,wmd:false,massDriver:false,...flags});
test('Kitchen Sink §14.14.1: BP uses class and per-unit weapon bonuses, capped ground fighter defence',()=>{
 const units=[unit('tavor','capital',{massDriver:true}),unit('primus','capital'),unit('hcv','heavy_combat',{matter:true}),unit('osat','osat'),unit('mcv','medium'),unit('f','atmospheric-fighter')];
 const r=planetaryBombardmentPoints({orbitalControl:true,units,defendingGroundFighters:20});
 assert.equal(r.gross,35);assert.equal(r.fighterPenalty,1);assert.equal(r.points,34);
 assert.equal(r.breakdown[0].points,16);assert.equal(r.breakdown[2].points,6);
 assert.throws(()=>planetaryBombardmentPoints({orbitalControl:false,units}),/Orbital control/);
 assert.throws(()=>planetaryBombardmentPoints({orbitalControl:true,units:[units[0],units[0]]}),/Duplicate/);
 assert.throws(()=>planetaryBombardmentPoints({orbitalControl:true,units:[unit('x','enormous')]}),/Unreviewed/);
});
test('Table 22 deterministic location and secondary dice are recorded once per bombardment point',()=>{
 const units=[unit('ship','heavy_combat')],rolls=[1,2,3,8,5,3,10,2],sides=[];
 const r=resolvePlanetaryBombardment({orbitalControl:true,units,die:n=>{sides.push(n);return rolls.shift();}});
 assert.deepEqual(sides,[10,2,10,10,10,3,10,3]);assert.equal(r.hits.length,4);
 assert.deepEqual(r.hits.map(h=>h.location),['ground-battery','fighter-bases-or-storage','storage','population']);
 assert.equal(r.hits[1].craftLost,8);assert.equal(r.hits[2].destroyContents,true);assert.equal(r.hits[3].populationLost,2);assert.equal(r.hits[3].temporaryProductionLossPercent,25);
 assert.throws(()=>resolvePlanetaryBombardment({orbitalControl:true,units,die:()=>0}),/Invalid bombardment die/);
});
test('§14.14.2 consecutive-turn threshold resets after a break in orbital control or bombardment',()=>{
 let s={lastTurn:0,consecutivePoints:0,complete:false};
 const step=(turn,points,orbitalControl=true,continuousBombardment=true)=>s=advanceBarrenObjective(s,{turn,points,orbitalControl,continuousBombardment});
 step(1,300);step(2,0);assert.equal(s.consecutivePoints,0);step(3,300);step(5,250);assert.equal(s.consecutivePoints,250);step(6,200,false);assert.equal(s.consecutivePoints,0);
 step(7,300);step(8,200);assert.equal(s.complete,true);assert.equal(s.consecutivePoints,500);
});

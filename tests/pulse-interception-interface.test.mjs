import test from 'node:test';
import assert from 'node:assert/strict';
import {shotTargets,togglePulseTarget,canProtectShot} from '../shared/pulse-target-interface.mjs';
import {newSentriFlight} from '../shared/centauri-combat-data.mjs';
import {fighterDefensiveReserve,resolveFighterDefensiveFire} from '../shared/fighter-defensive-fire.mjs';
const source={id:'ws',owner_id:'a',q:4,r:4,facing:1},flight={...newSentriFlight(),kind:'fighter-flight',status:'deployed',id:'f',owner_id:'b',q:7,r:4,facing:4},flyer={id:'s',kind:'shuttle',owner_id:'b',q:7,r:4,facing:4},other={...flight,id:'other'};
const shot={shipId:'ws',targetId:'s',targetIds:['s','f'],mode:'Pulse',role:'offensive'};
test('attacker target subset toggles without changing anchor or weapon identity',()=>{
 const a=togglePulseTarget(shot,'f',false);assert.deepEqual(a.targetIds,['s']);assert.deepEqual(togglePulseTarget(a,'f',true).targetIds,['s','f']);assert.equal(togglePulseTarget(shot,'s',false),shot);assert.deepEqual(shotTargets(shot,[source,flight,flyer,other]).map(x=>x.id),['s','f']);
});
test('selected fighter flight can intercept entire single shot even when not anchor',()=>{
 const g=fighterDefensiveReserve(flight,1).groups;
 const attack={id:'ws:pulsar_2:1',source,target:flyer,targets:[flyer,flight],interceptable:true};
 const a=g.slice(0,2).map(x=>({groupId:x.id,attackId:attack.id}));
 const r=resolveFighterDefensiveFire({flight,turn:1,assignments:a,attacks:[attack]});
 assert.equal(r.modifiers[attack.id].total,g[0].rating+g[1].rating);assert.equal(Object.keys(r.modifiers).length,1);
 assert.throws(()=>resolveFighterDefensiveFire({flight,turn:1,assignments:[a[0],a[0]],attacks:[attack]}),/Invalid defensive/);
 assert.throws(()=>resolveFighterDefensiveFire({flight,turn:1,assignments:a,attacks:[{...attack,targets:[flyer]}]}),/cannot protect/);
});

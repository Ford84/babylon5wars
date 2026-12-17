import test from 'node:test';
import assert from 'node:assert/strict';
import {newFighterFlight} from '../shared/centauri-combat-data.mjs';
import {resolveCraftWhirlpool} from '../shared/hyperspace-craft-whirlpool.mjs';
import {resolveWaveformContact} from '../shared/battle-hyperspace-waveforms.mjs';
import {hyperspaceMapObjects} from '../shared/hyperspace-map-objects.mjs';
import {moveFighter,fighterMovementOptions} from '../shared/small-craft-movement.mjs';
const w={id:'w',centre:{q:5,r:10},clockwise:true};
const flight=(id='centauri-sentri-v3-2e-sf',count=4)=>({...newFighterFlight(id,count),id:'f',kind:'fighter-flight',owner_id:'p1',carrierId:'a',label:'Flight',status:'deployed',q:5,r:10,facing:1,motionFacing:1,speed:0,movement:{turn:1,remaining:0,spent:1,started:true,normalSinceSlide:true,slideDirection:null,turnDelay:0}});
const dice=(...rolls)=>sides=>{const n=rolls.shift();assert.ok(n>=1&&n<=sides,'unexpected die '+sides);return n;};
test('flight members roll individually, split into surviving geometry without duplicated slots',()=>{
 const f=flight(),s={scenario:{hyperspaceWhirlpool:w},mapPreset:'standard',turn:1,phase:'movement',fighterFlights:[f],unitMoveOrder:['a','f','b'],unitLocks:{},journal:[]};
 const r=resolveCraftWhirlpool(s,f,{q:4,r:10},dice(4,5,2,4,2,9,16));
 assert.deepEqual(r.map(x=>x.outcome),['ride-edge','flung','expelled','destroyed']);
 assert.equal(s.fighterFlights.length,4);assert.deepEqual(s.fighterFlights.flatMap(x=>x.fighters.map(y=>y.slot)).sort(),[1,2,3,4]);
 assert.equal(s.fighterFlights.filter(x=>x.status==='deployed').length,2);
 assert.equal(s.fighterFlights.find(x=>x.status==='destroyed').fighters[0].pilot,'killed');
 assert.equal(s.fighterFlights.find(x=>x.status==='escaped').whirlpoolExpelled,true);
 assert.ok(s.fighterFlights.every(x=>x.partialFlightRoot==='f'&&x.movement.spent===1));
 assert.equal(s.unitMoveOrder.length,6);
});
test('First One fighter rolls use its own explicit resistance; every waveform member takes damage',()=>{
 const f=flight('vorlon-heavy-fighter-v2-2e-sf',2),s={scenario:{hyperspaceWhirlpool:w},mapPreset:'standard',turn:1,phase:'movement',fighterFlights:[f],journal:[]};
 const r=resolveCraftWhirlpool(s,f,{q:4,r:10},dice(8,8));assert.deepEqual(r.map(x=>x.adjustedRoll),[4,4]);assert.equal(s.fighterFlights.length,1);
 const n=flight('centauri-sentri-v3-2e-sf',2);n.speed=8;resolveWaveformContact(s,n,{id:'wave',speed:0},1,dice());
 assert.ok(n.fighters.every(x=>x.damage>0));
});
test('small craft movement options and reducer use adjusted whirlpool thrust; map uses saved positions',()=>{
 const f=flight('centauri-sentri-v3-2e-sf',1);Object.assign(f,{q:3,r:10,speed:4,hyperspaceWhirlpool:w});Object.assign(f.movement,{started:false,remaining:4,spent:0});
 const opts=fighterMovementOptions(f);assert.ok(opts.length>0);for(const x of opts)assert.equal(moveFighter(f,x.action).movement.spent-f.movement.spent,x.cost);
 const s={scenario:{hyperspaceWhirlpool:w,hyperspaceRapids:[{id:'r',severity:3,flowDirection:1,hexes:[{q:2,r:2}]}]},hyperspaceWhirlpoolState:{preTurn:1},hyperspaceWaveformState:{fields:[{id:'wave',speed:1,hexes:[{q:9,r:9}]}]}};
 assert.deepEqual(hyperspaceMapObjects(s).map(x=>x.hexes),[[w.centre],[{q:9,r:9}],[{q:2,r:2}]]);
});

import {validateHyperspaceCraftTrial} from '../shared/hyperspace-craft-admission.mjs';
test('hyperspace admission permits reserve Marines and rejects active links and pod purchases',()=>{
 const state={operations:true,scenario:{hyperspaceCraftTrial:true},ships:[{private_state:{trial:{}}}]};
 const withTrial=trial=>({...state,ships:[{private_state:{trial}}]});
 assert.doesNotThrow(()=>validateHyperspaceCraftTrial(withTrial({boarding:{extraMarines:1}})));
 assert.doesNotThrow(()=>validateHyperspaceCraftTrial(withTrial({chameleon:{disguiseHullId:null,revealed:true}})));
 assert.throws(()=>validateHyperspaceCraftTrial({...state,tractorLinks:[{}]}),/Active linked/);
 assert.throws(()=>validateHyperspaceCraftTrial({...state,grappleLinks:[{}]}),/Active linked/);
 assert.throws(()=>validateHyperspaceCraftTrial(withTrial({boarding:{shuttles:1}})),/Breaching pod/);
 assert.throws(()=>validateHyperspaceCraftTrial(withTrial({chameleon:{disguiseHullId:'other',revealed:false}})),/Active Chameleon/);
 assert.throws(()=>validateHyperspaceCraftTrial({...state,shuttles:[{kind:'shuttle',podAttachment:{}}]}),/attached craft/);
});

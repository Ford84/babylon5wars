import test from 'node:test';
import assert from 'node:assert/strict';
import {PLANET_KILLER_ID,PLANET_KILLER_SOURCE,PLANET_CRACKER_ID,planetCrackerSystem,planetCrackerHexes,planetCrackerReadiness,resolvePlanetCrackerBeam} from '../shared/planet-cracker-beam.mjs';
// Minimal mechanics fixture, not a transcribed SCS or an activated hull.
// Track sizes are fixture values; actual source geometry is imported separately.
const hull={id:PLANET_KILLER_ID,source:{sha256:PLANET_KILLER_SOURCE},faction:'Vorlon Empire',class:'enormous',weaponMounts:[{id:'beam',weaponId:PLANET_CRACKER_ID}],scs:{systems:[{id:'beam',kind:'weapon',section:'forward',boxes:10},{id:'command',kind:'command',section:'primary',boxes:5}]}};
const damage={tracks:{beam:{marked:0},command:{marked:0}},sectionsLost:[]};
const ship={id:'pk',q:10,r:10,facing:1,motionFacing:4,speed:-3,owner_id:'p1'};
const request=(overrides={})=>({hull,ship,damage,turn:1,units:[ship],...overrides});
test('exact four axial hexes in all six hull facings, not travel direction or firing hex',()=>{
 const vectors=[[1,-1],[1,0],[0,1],[-1,1],[-1,0],[0,-1]];
 for(let facing=0;facing<6;facing++)assert.deepEqual(planetCrackerHexes({...ship,facing}),[1,2,3,4].map(i=>({q:10+i*vectors[facing][0],r:10+i*vectors[facing][1]})));
 assert.throws(()=>planetCrackerHexes({...ship,facing:6}));
});
test('automatically annihilates every in-row unit regardless of size, allegiance, shields or armour; no die or target',()=>{
 const units=[ship,{id:'same',q:10,r:10},{id:'fighter',kind:'fighter-flight',q:11,r:10,owner_id:'p1'},{id:'shuttle',kind:'shuttle',q:12,r:10},{id:'capital',q:13,r:10,armour:999,shield:999},{id:'enormous',q:14,r:10,firstOneTechnology:true},{id:'fifth',q:15,r:10},{id:'side',q:11,r:11},{id:'rear',q:9,r:10}];
 const before=structuredClone(units),result=resolvePlanetCrackerBeam(request({units}));
 assert.deepEqual(result.removedUnits,['fighter','shuttle','capital','enormous']);
 assert.deepEqual(result.units.map(x=>x.id),['pk','same','fifth','side','rear']);
 assert.deepEqual(units,before);assert.equal(result.event.type,'planet_cracker_fired');assert.equal(result.firedTurn,1);
});
test('planet, moon, asteroid and other objects removed; stellar bodies and diffuse zones unaffected; multihex overlap',()=>{
 const objects=[{id:'jupiter',kind:'planet',hexes:[{q:14,r:10},{q:14,r:11}]},{id:'moon',kind:'moon',q:11,r:10},{id:'rock',kind:'asteroid',q:12,r:10},{id:'debris',kind:'debris',q:13,r:10},{id:'sun',kind:'star',q:11,r:10},{id:'brown',kind:'brown-dwarf',q:12,r:10},{id:'black',kind:'black-hole',q:13,r:10},{id:'stellar',kind:'stellar-body',q:14,r:10},{id:'field',kind:'gravity',hexes:[{q:11,r:10}]},{id:'nebula',kind:'nebula',q:12,r:10},{id:'outside',kind:'planet',q:15,r:10}];
 const before=structuredClone(objects),result=resolvePlanetCrackerBeam(request({objects}));
 assert.deepEqual(result.removedObjects,['jupiter','moon','rock','debris']);
 assert.deepEqual(result.objects.map(x=>x.id),['sun','brown','black','stellar','field','nebula','outside']);
 assert.deepEqual(objects,before);
});
test('scenario ready turn and once per battle, including empty discharge and arbitrarily late turns',()=>{
 assert.throws(()=>resolvePlanetCrackerBeam(request({readyTurn:10})),/scenario-recharge/);
 const r=resolvePlanetCrackerBeam(request({turn:10,readyTurn:10}));assert.equal(r.firedTurn,10);assert.deepEqual(r.removedUnits,[]);
 for(const turn of [10,11,1010,10000])assert.throws(()=>resolvePlanetCrackerBeam(request({turn,firedTurn:r.firedTurn})),/already-fired/);
 assert.equal(resolvePlanetCrackerBeam(request()).firedTurn,1); // independent new battle
});
test('only actual source hull; destroyed command or beam or section blocks; partial damage and criticals ignored',()=>{
 const check=(d,overrides={})=>planetCrackerReadiness({hull,damage:d,turn:1,...overrides});
 assert.equal(check({...damage,tracks:{beam:{marked:9},command:{marked:4}},criticalCandidates:['beam'],shockPowerLoss:999}).ready,true);
 assert.equal(check({...damage,tracks:{...damage.tracks,command:{marked:5}}}).reason,'command-destroyed');
 assert.equal(check({...damage,tracks:{...damage.tracks,beam:{marked:10}}}).reason,'beam-destroyed');
 assert.equal(check({...damage,sectionsLost:['forward']}).reason,'beam-destroyed');
 assert.equal(check({...damage,shipDestroyed:true}).reason,'ship-destroyed');
 assert.equal(check(damage,{hull:{...hull,source:{sha256:'wrong'}}}).reason,'unreviewed-planet-killer');
 assert.equal(planetCrackerSystem(hull,'beam'),true);assert.equal(planetCrackerSystem(hull,'command'),false);
 assert.equal(planetCrackerSystem({...hull,id:'other'},'beam'),false);
});
test('fail closed for missing damage, duplicate IDs, missing source, malformed coordinates or ambiguous terrain',()=>{
 assert.throws(()=>resolvePlanetCrackerBeam(request({damage:{tracks:{}}})),/damage track/);
 assert.throws(()=>resolvePlanetCrackerBeam(request({units:[ship,ship]})),/duplicate/);
 assert.throws(()=>resolvePlanetCrackerBeam(request({units:[]})),/missing from/);
 assert.throws(()=>resolvePlanetCrackerBeam(request({objects:[{id:'unknown',kind:'terrain',q:11,r:10}]})),/classification/);
 assert.throws(()=>resolvePlanetCrackerBeam(request({units:[ship,{id:'bad',q:1.5,r:0}]})),/occupied hexes/);
});

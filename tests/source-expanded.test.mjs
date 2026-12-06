import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile} from '../shared/hull-registry.mjs';
import {WEAPON_CATALOG} from '../shared/weapon-catalog.mjs';
import {FIGHTER_CATALOG} from '../shared/fighter-catalog.mjs';

// Transcribed from original supplied PDFs, not the runtime catalogue.
// Cross-faction cards establish common printed weapon statistics; they do
// not establish the missing Centauri installation power or firing arc.
const sources={
 twin:['narn_official.zip',"Narn (official)/Ships of the Fleet/narn bin'tak dreadnought.pdf",'5a809173fc65e2f625930dd0abbf4a7784dc6eb391d5e9bfcfd4e40ceb9edfe3'],
 hyperion:['earth_official.zip','Dilgar Invasion/earth hyperion-alpha cruiser.pdf','39a14cb29937393391b42d23338981e0ce1d32de6e047b55b2e87e83653f50a4'],
 artemis:['earth_official.zip','Variants-3/earth artemis alpha.pdf','b65859b9f2da2fb4b04605429cb0633472c3ac020e30ffa0172ae36973b9c106'],
 whiteStar:['minbari.zip','Minbari/Ships of the Fleet/minbari white star.pdf','8ef07e110a120416172d846b6dbb775083e139af610f3fcc0290e79a00aabd7c'],
 sharaal:['minbari.zip','Minbari/Ships of the Fleet/minbari sharaal war cruiser.pdf','6f69898528476af98548e4eb80e716a9887adc2598303ae863329de78e392d33'],
 rogata:['minbari.zip','Minbari/Ships of the Fleet/minbari rogata tug.pdf','b938ac917396046b239d9799b28b0e0969333344ea0bfa4cd729c4ab17a7237f'],
 shaveen:['minbari.zip','Minbari/Raiders-1/minbari shaveen patrol cutter.pdf','28ac7ef608c87590b7e05d21d5ab9323611dd0023d9d303a4d0e7343317be757'],
 nial:['minbari.zip','Minbari/Ships of the Fleet/minbari nial heavy fighter.pdf','9f1b5c92a25210489c40a1139f26473cfdda5983cb648927b778f08b26ee714f'],
 tishat:['minbari.zip','Minbari/Ships of the Fleet/minbari tishat medium fighter.pdf','46aae29b83d1ebffb1518de53cb2ccc49fbdbc109539578d434799e7d8acc034']
};
const at=(o,path)=>path.split('.').reduce((v,k)=>v?.[k],o);
const check=(actual,expected)=>{for(const [path,v] of Object.entries(expected))assert.deepEqual(at(actual,path),v,path);};
const cards=[
 ['twin-array','twin',{class:'Particle',damage:'1d10+4',rangePenaltyPerHex:-2,fireControl:[4,5,6],intercept:-2,'firingOptions.0.shots':2,'firingOptions.0.turns':1}],
 ['standard-particle-beam','hyperion',{class:'Particle',damage:'1d10+6',rangePenaltyPerHex:-1,fireControl:[4,4,4],intercept:-2,'firingOptions.0.turns':1}],
 ['light-particle-beam','artemis',{class:'Particle',damage:'1d10+4',rangePenaltyPerHex:-2,fireControl:[3,3,3],intercept:-2,armingTurns:1}],
 ['medium-plasma-cannon','hyperion',{class:'Plasma',rangePenaltyPerHex:-1,fireControl:[3,1,-5],intercept:null,armingTurns:3,'firingOptions.0.damageDice.count':3,'firingOptions.0.damageDice.sides':10,'firingOptions.0.damageDice.bonus':4,'firingOptions.0.damageDice.perHex':-1,'firingOptions.0.damageDice.rangeHexesPerStep':2}],
 ['light-fusion-cannon','nial',{damage:'1d6+4',rangePenaltyPerHex:-2,fireControl:null,rechargeTurns:1}],
 ['improved-neutron-laser','whiteStar',{class:'Laser',damage:'4d10+18',rangePenaltyPerHex:-1,rangeHexesPerStep:4,fireControl:[5,4,1],intercept:null,armingTurns:3,sustainedTurns:3,powerRequired:7}],
 ['molecular-pulsar','whiteStar',{class:'Molecular',rangePenaltyPerHex:-1,fireControl:[4,3,2],intercept:-2,armingTurns:2,maximumPulses:7,groupingRange:3,powerRequired:2,'firingOptions.0.pulse.damagePerPulse':10,'firingOptions.0.pulse.baseDice.sides':5,'firingOptions.1.turns':1,'firingOptions.1.pulse.baseDice.sides':3,'firingOptions.1.pulse.volleyCountBonus':false}],
 ['molecular-disruptor','sharaal',{class:'Molecular',damage:'2d10+30',rangePenaltyPerHex:-1,fireControl:[4,2,-4],intercept:null,armingTurns:4,'specialRules.structureArmourReduction.amount':1}],
 ['antimatter-converter','sharaal',{class:'Antimatter',rangePenaltyPerHex:-1,fireControl:[4,4,-6],intercept:null,armingTurns:3,'firingOptions.0.accuracyDamage.multiplier':4,'firingOptions.0.accuracyDamage.bonus':2}],
 ['gravity-net','rogata',{class:'Gravitic',rangePenaltyPerHex:-1,fireControl:[3,2,1],intercept:null,armingTurns:2,weaponMovement:true}],
 ['shock-cannon','shaveen',{class:'Electromagnetic',damage:'1d10+4',rangePenaltyPerHex:-1,fireControl:[3,3,3],intercept:null,armingTurns:2}]
];
for(const [id,source,expected] of cards)test('SOURCE common weapon '+id+' — '+sources[source][1]+' p1',()=>check(WEAPON_CATALOG[id],expected));
for(const [id,source,year,points,ramming,jink,initiative,side,armour,guns,cls] of [
 ['minbari-nial-v3-2e-sf','nial',2050,106,30,6,17,8,4,3,'heavy fighter'],
 ['minbari-tishat-v2-2e-sf','tishat',1880,85,21,8,19,7,3,2,'medium fighter']
])test('SOURCE FCS '+id+' p1',()=>{
 const f=FIGHTER_CATALOG.find(x=>x.id===id);assert.ok(f);
 check(f,{'source.sha256':sources[source][2],class:cls,serviceYear:year,combatPoints:points,rammingFactor:ramming,jinkingLimit:jink,freeThrust:14,initiativeBonus:initiative,offensiveBonus:6,defence:{forward:6,aft:6,port:side,starboard:side},armour:{forward:armour,aft:armour,port:armour,starboard:armour},turnCostDivisor:3,turnDelay:0,accelerationCost:1,pivotCost:1,rollCost:1,'weapon.guns':guns,'weapon.linked':true,'weapon.damage':'1d6+4','weapon.rangePenaltyPerHex':-2,'specialRules.graviticDrive':true,'specialRules.jammer':true,flightsPerPrintedSheet:8});
});
const thirds=[1,1,1,2,2,2,3,3,3,4,4,4];
for(const [id,sha,points,initiative] of [
 ['minbari-white-star-v3-2e-sf',sources.whiteStar[2],750,13],
 ['minbari-white-star-command-v2-2e-sf','80578fcfd1d333534e82515910ad670033cdffbe7d8843e55350e734c91464e2',825,14]
])test('SOURCE White Star SCS '+id+' p1',()=>check(hullProfile(id),{'source.sha256':sha,class:'medium',serviceYear:2260,combatPoints:points,rammingFactor:100,jumpDelay:24,initiativeBonus:initiative,extraPower:-7,engineEfficiency:{power:2,thrust:1},accelerationCost:2,pivotCost:[1,0],rollCost:[1,0],turnCost:thirds,turnDelay:thirds,defence:{forward:13,aft:13,port:14,starboard:14},shieldedDefence:{forward:11,aft:11,port:12,starboard:12},'adaptiveArmour.pool':3,'adaptiveArmour.maximumPerWeaponType':1,'hangar.fighters':0,'hangar.flyers':2,graviticDrive:true,agile:true}));
test('SOURCE coverage report: all weapon IDs including those without independent reference',t=>{
 const checked=new Set([...cards.map(c=>c[0]),'fusion-cannon','neutron-laser','electro-pulse-gun']);
 t.diagnostic(JSON.stringify({complete:false,weaponCards:Object.keys(WEAPON_CATALOG).map(id=>({id,sourceStatus:checked.has(id)?'partial-printed-card':'unverified'})),fighters:FIGHTER_CATALOG.map(f=>({id:f.id,sourceStatus:['minbari-nial-v3-2e-sf','minbari-tishat-v2-2e-sf'].includes(f.id)?'partial-FCS':'unverified'}))}));
});

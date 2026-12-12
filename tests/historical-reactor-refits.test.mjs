import test from 'node:test';
import assert from 'node:assert/strict';
import {applyHistoricalReactorRefits,historicalReactorRefitNote} from '../shared/historical-reactor-refits.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {IMPORTED_SHIPS} from '../shared/imported-ships.mjs';
import {calculateReactorBudget} from '../shared/advanced-ship-state.mjs';
const fixture=(id,year,load,extraPower=0,parent,hash='same',systemPower=0)=>({id,class:'capital',extraPower,servicePeriod:{start:year},source:{sha256:hash,page:1},...(parent?{historicalRefitOf:parent}:{}),weapons:[{id:'gun',mounts:1,powerRequired:load}],weaponMounts:[{id:'weapon_1',weaponId:'gun'}],scs:{systems:[{id:'reactor',kind:'reactor',boxes:20},{id:'sensor',kind:'sensor',powerRequired:systemPower}]}});
test('chronological permanent output, released savings and reuse of surplus',()=>{
 const original=fixture('base',1900,10),a=fixture('a',1910,12,0,'base'),b=fixture('b',1920,8,0,'base'),c=fixture('c',1930,11,0,'base'),d=fixture('d',1940,14,0,'base');
 const result=applyHistoricalReactorRefits([c,original,d,b,a]);
 assert.deepEqual(result.map(h=>h.extraPower),[1,0,0,4,0]);
 assert.equal(result[0].historicalReactorRefit.refitIncrease,0);
 assert.equal(result[2].historicalReactorRefit.capacityIncrease,4);
 assert.equal(result[4].historicalReactorRefit.capacityIncrease,2);
 assert.equal(a.historicalReactorRefit,undefined);
 assert.equal(result[1],original);
});
test('printed initial shortage, non-weapon demand and distinct source exceptions',()=>{
 const original=fixture('base',1900,10,-2),a=fixture('a',1910,10,-2,'base','same',3),b=fixture('b',1920,10,-2,'base'),separate=fixture('s',1930,30,5,'base','other'),explicit=fixture('e',1940,30,-4,'base');
 const [o,x,y,z,e]=applyHistoricalReactorRefits([original,a,b,separate,explicit]);
 assert.equal(x.extraPower,-2);assert.equal(x.historicalReactorRefit.capacityIncrease,3);
 assert.equal(y.extraPower,1);assert.equal(z,separate);assert.equal(e,explicit);assert.equal(o,original);
});
test('original surplus is preserved and unknown equipment cost prevents inference',()=>{
 const original=fixture('base',1900,10,2),a=fixture('a',1910,13,2,'base'),bad=fixture('b',1920,undefined,2,'base'),c=fixture('c',1930,8,2,'base');
 const result=applyHistoricalReactorRefits([original,a,bad,c]);
 assert.equal(result[1].extraPower,2);assert.equal(result[1].historicalReactorRefit.capacityIncrease,3);
 assert.equal(result[2],bad);assert.equal(result[3],c);
});
test('registered Optine refits retain the 1966 reactor and yield four usable power in 2005',()=>{
 const root='centauri-optine-v3-2e-wcr',a=hullProfile(root+'-1966'),b=hullProfile(root+'-2005');
 assert.equal(hullProfile(root).extraPower,0);
 assert.equal(a.extraPower,0);assert.equal(a.historicalReactorRefit.capacityIncrease,2);
 assert.equal(b.extraPower,4);assert.equal(b.historicalReactorRefit.capacityIncrease,2);
 assert.equal(IMPORTED_SHIPS.find(h=>h.id===b.id).extraPower,0);
 assert.equal(calculateReactorBudget({hull:b}).availablePower,4);
 assert.equal(calculateReactorBudget({hull:b,reactorLoss:2}).availablePower,2);
 assert.match(historicalReactorRefitNote(b),/Extra Power \+4/);
 assert.deepEqual(b.scs,IMPORTED_SHIPS.find(h=>h.id===b.id).scs);
});
test('Tacit retains original shortage; distinct upgraded hulls retain printed power',()=>{
 const root='centauri-tacit-v3-2e-wcr',a=hullProfile(root+'-1990');
 assert.equal(hullProfile(root).extraPower,-2);assert.equal(a.extraPower,-2);
 assert.equal(a.historicalReactorRefit.capacityIncrease,2);
 for(const h of IMPORTED_SHIPS.filter(h=>h.id.includes('-upgraded-')&&!h.historicalRefitOf))assert.equal(hullProfile(h.id).extraPower,h.extraPower);
});

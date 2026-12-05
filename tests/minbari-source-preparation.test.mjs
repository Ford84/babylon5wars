import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {weaponRecord} from '../shared/weapon-catalog.mjs';
import {combatFlyerPurchase,carrierFlyers} from '../shared/flyer-shuttle.mjs';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {NIAL_SOURCE} from '../shared/nial-fighter-source.mjs';
import {FIGHTER_CATALOG} from '../shared/fighter-catalog.mjs';
const read=id=>JSON.parse(readFileSync(new URL('../ship-imports/'+id+'/ship.source.partial.json',import.meta.url),'utf8'));
const sharlin=read('sharlin'),tinashi=read('tinashi');
test('printed Minbari turn tables match their respective high speed ratios',()=>{
 for(const h of [sharlin,tinashi]){
  for(const field of ['turnCost','turnDelay'])for(let speed=1;speed<=12;speed++){
   const {numerator,denominator}=h[field+'Ratio'];assert.equal(h[field][speed-1],Math.ceil(speed*numerator/denominator));
  }
  assert.equal(h.weaponIds.length,3);for(const id of h.weaponIds)assert.ok(weaponRecord(id).firingOptions.length);
 }
 assert.deepEqual(sharlin.pivotCost,[5,5]);assert.deepEqual(tinashi.pivotCost,[3,3]);
});
test('staged hit charts cover every d20 result without overlaps or gaps',()=>{
 for(const h of [sharlin,tinashi])for(const chart of Object.values(h.hitCharts)){
  let next=1;for(const [start,end] of chart){assert.equal(start,next);assert.ok(end>=start);next=end+1;}assert.equal(next,21);
 }
 assert.deepEqual(sharlin.hitCharts.port,sharlin.hitCharts.starboard);assert.equal(tinashi.hitCharts.port,undefined);
 assert.deepEqual(sharlin.hitCharts.forward.find(x=>x[2]==='electro_pulse_gun'),[12,12,'electro_pulse_gun']);
 assert.deepEqual(tinashi.hitCharts.forward.find(x=>x[2]==='electro_pulse_gun'),[9,10,'electro_pulse_gun']);
});
test('source complement capacities exercise actual reusable Flyer lifecycle',()=>{
 const carrier={id:'test',owner_id:'a',label:'Test',q:0,r:0,facing:0,speed:0};
 for(const [h,n] of [[sharlin,4],[tinashi,2]]){
  assert.equal(combatFlyerPurchase(h,n).points,n*70);assert.equal(carrierFlyers(carrier,h,n).length,n);assert.throws(()=>carrierFlyers(carrier,h,n+1));
 }
 assert.equal(sharlin.hangar.fighters,24);assert.equal(tinashi.hangar.fighters,0);
});
test('partial source records cannot pass runtime structural validation or become selectable',()=>{
 for(const h of [sharlin,tinashi]){assert.equal(h.selectable,false);assert.equal(h.automaticCombatReady,false);assert.match(h.source.sha256,/^[a-f0-9]{64}$/);assert.equal(h.scs,null);assert.equal(validateShipRecord(h).valid,false);}
 assert.equal(NIAL_SOURCE.structureBoxes,14);assert.equal(NIAL_SOURCE.weapon.firingArc,'standard-fighter-forward');assert.equal(NIAL_SOURCE.flightLevelCombat.length,7);assert.ok(FIGHTER_CATALOG.some(x=>x.id===NIAL_SOURCE.id));
});

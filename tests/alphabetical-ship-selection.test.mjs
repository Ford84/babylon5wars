import test from 'node:test';
import assert from 'node:assert/strict';
import {shipsForRace} from '../shared/ship-races.mjs';
import {listBuiltinShips} from '../shared/ship-catalog.mjs';
import {SHOWCASE_MODELS} from '../shared/ship-assets.mjs';

test('race-filtered fleet and model choices sort alphabetically without changing source order',()=>{
 const records=Object.freeze([
  {id:'v',name:'Vorchan',faction:'Centauri Republic'},
  {id:'m',label:'Minbari White Star',faction:'Minbari'},
  {id:'k2',name:'Kendari (2007)',faction:'Centauri'},
  {id:'a',label:'Altaron',faction:'Centauri Republic'},
  {id:'k1',name:'Kendari (1912)',faction:'Centauri Republic'}
 ]);
 assert.deepEqual(shipsForRace(records,'centauri').map(r=>r.id),['a','k1','k2','v']);
 assert.deepEqual(records.map(r=>r.id),['v','m','k2','a','k1']);
 assert.deepEqual(shipsForRace(records,'minbari').map(r=>r.id),['m']);
 assert.deepEqual(shipsForRace(records,'civilian'),[]);
});
test('live fleet options and model viewer are alphabetical within each race',()=>{
 for(const records of [listBuiltinShips().filter(h=>h.selectable&&h.automaticCombatReady),SHOWCASE_MODELS]){
  for(const race of ['centauri','minbari','civilian']){
   const options=shipsForRace(records,race),names=options.map(r=>r.name??r.label);
   assert.deepEqual(names,[...names].sort((a,b)=>a.localeCompare(b,'en',{sensitivity:'base',numeric:true})));
  }
 }
});

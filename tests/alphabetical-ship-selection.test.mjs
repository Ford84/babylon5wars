import test from 'node:test';
import assert from 'node:assert/strict';
import {shipsForRace,shipDisplayName,SHIP_RACES} from '../shared/ship-races.mjs';
import {listBuiltinShips} from '../shared/ship-catalog.mjs';
import {SHOWCASE_MODELS} from '../shared/ship-assets.mjs';

test('race-filtered fleet and model choices sort alphabetically without changing source order',()=>{
 const records=Object.freeze([
  {id:'v',name:'Centauri Vorchan',faction:'Centauri Republic'},
  {id:'m',label:'Minbari White Star',faction:'Minbari'},
  {id:'k2',name:'Centauri Kendari (2007)',faction:'Centauri'},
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
  for(const {id:race} of SHIP_RACES){
   const options=shipsForRace(records,race),names=options.map(r=>shipDisplayName(r.name??r.label));
   assert.deepEqual(names,[...names].sort((a,b)=>a.localeCompare(b,'en',{sensitivity:'base',numeric:true})));
  }
 }
});

test('Faction prefix removal is presentation only, including the Minbari service suffix',()=>{
 assert.equal(shipDisplayName('Centauri Balciron Destroyer'),'Balciron Destroyer');
 assert.equal(shipDisplayName('Centauri Privateer Alzara Destroyer'),'Privateer Alzara Destroyer');
 assert.equal(shipDisplayName('Minbari White Star (Minbari Service)'),'White Star');
 const minbari={id:'m',name:'Minbari White Star (Minbari Service)',faction:'Minbari'};
 assert.equal(shipsForRace([minbari],'minbari')[0].name,minbari.name);
 assert.equal(shipDisplayName('Civilian Passenger Liner'),'Civilian Passenger Liner');
 const raw={id:'x',name:'Centauri Amar',faction:'Centauri Republic'};
 assert.equal(shipsForRace([raw],'centauri')[0].name,'Centauri Amar');
});

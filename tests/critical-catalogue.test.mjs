import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {criticalProfileForSystem as profile} from '../shared/critical-profiles.mjs';
import {criticalTableForSystem as table} from '../shared/critical-tables.mjs';

const read=p=>JSON.parse(readFileSync(new URL('../assets/scs-catalogue/'+p,import.meta.url),'utf8'));
const weapons=read('weapon-records.json'),links=read('critical-links.json');

test('weapon variants select the same profiles as the catalogue',()=>{
 assert.equal(profile('weapon',weapons['medium-blast-cannon']).id,'weapon-blast');
 assert.equal(profile('weapon',weapons['twin-array']).id,'weapon-array');
 assert.equal(profile('weapon', {id:'example',class:'Antimatter'}).id,'weapon-antimatter');
 assert.equal(profile('weapon',null).status,'needs-review');
 for(const [id,w] of Object.entries(weapons)){
  const p=profile('weapon',w);
  assert.equal(links.byWeapon[id],p.id);
  assert.deepEqual(links.profiles[p.id].rows,table('weapon',w));
 }
});

test('ordinary and contextual tables retain their boundaries',()=>{
 assert.deepEqual(table('sensor')[2],[19,22,'Lose 2 EW']);
 assert.deepEqual(table('drive'),table('engine'));
 assert.deepEqual(table('control'),table('sensor'));
 assert.deepEqual(table('engine',null,true),[[1,14,'No engine thrust next turn'],[15,20,'Maximum thrust forces acceleration next turn']]);
 assert.match(table('reactor',null,false,false).at(-1)[2],/light combat vessel/);
 assert.deepEqual(links.profiles.reactor.variants.noContainmentBreach,table('reactor',null,false,false));
 assert.equal(profile('structure').status,'specialised');
 assert.equal(profile('jump-engine').status,'no-ordinary-check');
 assert.deepEqual(table('weapon'),[]);
});

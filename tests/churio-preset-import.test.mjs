import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareChurioPreset} from '../scripts/update-churio-preset.mjs';
import {CHURIO_BATTLE_DAMAGE,applyChurioBattleDamage} from '../shared/churio-battle-damage.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';

function fixture(){
 return {format:'b5w-stage1-v1',game:{status:'finished'},ships:CHURIO_BATTLE_DAMAGE.map((entry,i)=>{
  const h=hullProfile(entry.hullId),condition=applyChurioBattleDamage(newCondition(h.id),h,i);
  return {id:String(i),owner_id:'host',private_state_json:JSON.stringify({trial:{libraryId:h.id,shipDataRevision:h.dataRevision,condition}})};
 })};
}
test('finished export refreshes distinct Churio slots with validated damage',()=>{
 assert.deepEqual(prepareChurioPreset(fixture(),['0','1','2','3','4']),CHURIO_BATTLE_DAMAGE);
});
test('rejects unfinished, duplicate and mismatched exports',()=>{
 const f=fixture();f.game.status='active';assert.throws(()=>prepareChurioPreset(f,['0','1','2','3','4']),/finished/);
 assert.throws(()=>prepareChurioPreset(fixture(),['0','1','1','3','4']),/distinct/);
 assert.throws(()=>prepareChurioPreset(fixture(),['1','0','2','3','4']),/Wrong hull/);
});

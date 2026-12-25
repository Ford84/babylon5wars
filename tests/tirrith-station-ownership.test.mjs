import test from 'node:test';
import assert from 'node:assert/strict';
import hull from '../shared/ships/civilian/civilian-freedom-station-2258.mjs';
import {registerTirrithStation} from '../shared/tirrith-system.mjs';
const players=[{user_id:'p1'},{user_id:'ai',role:'passive'}];
test('Tirrith rejects missing or unknown station controller',()=>{
 for(const config of [undefined,{}, {ownerId:'unknown'}])assert.throws(()=>registerTirrithStation([],players,'tirrith_system',config,hull),/assign|owner/i);
});
test('station and equipment inherit explicit human or AI ownership',()=>{
 for(const ownerId of ['p1','ai']){
 const [row]=registerTirrithStation([],players,'tirrith_system',{ownerId,blastLoadout:{w_33:{penetrating:1}},fighterFlights:{}},hull);
 assert.equal(row.owner_id,ownerId);assert.equal(row.private_state.trial.ownerId,ownerId);
 assert.deepEqual([row.q,row.r,row.speed],[11,103,0]);
 assert.equal(row.private_state.trial.blastLoadout.w_33.penetrating,1);
 }
});

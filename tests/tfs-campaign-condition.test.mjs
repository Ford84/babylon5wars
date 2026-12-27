import test from 'node:test';
import assert from 'node:assert/strict';
import {captureCampaignCondition,restoreCampaignCondition} from '../shared/campaign-condition.mjs';
import {qualifyingSensorCriticalLoss,minimumDefensiveEW,BLOCKADE_RUNNER_DEW} from '../shared/compulsory-defensive-ew.mjs';
const tracks={port_structure:{marked:8,armourLost:1},starboard_structure:{marked:24,armourLost:2},primary_structure:{marked:3},sensors:{marked:2},reactor:{marked:1}};
function fixture(loss){
 const t={libraryId:'tfs-fixture',shipDataRevision:'test-v1',condition:{damage:{tracks:structuredClone(tracks),sectionsLost:['starboard'],shipDestroyed:false},effects:{sensorLoss:loss+2,qualifyingSensorCriticalLoss:loss,reactorLoss:2},lastCriticalTurn:5},ammunitionReserve:{missile:1},marineReserve:0,ballisticLaunchers:{rack:{turn:5,committedTurn:5,magazine:[]}}};
 const ship={id:'old',owner_id:'p',private_state:{trial:t}};
 const battle={status:'finished',turn:5,ships:[ship],fighterFlights:[{id:'f',carrierId:'old',owner_id:'p',status:'aboard',flightType:'test',fighters:[{slot:1,damage:2},{slot:2,destroyed:true}]}],shuttles:[{id:'s',carrierId:'old',owner_id:'p',status:'aboard',damage:1}]};
 const saved=captureCampaignCondition(battle,ship);
 const next={id:'new',owner_id:'p',q:1,r:2,facing:0,speed:0,private_state:{trial:{libraryId:t.libraryId,condition:{damage:{tracks:Object.fromEntries(Object.keys(tracks).map(k=>[k,{marked:0}]))}},ammunitionReserve:{missile:9},marineReserve:9}}};
 const encounter={fighterFlights:[],shuttles:[]};
 const restored=restoreCampaignCondition(encounter,next,saved,{catalogId:t.libraryId,dataRevision:t.shipDataRevision});
 return {t,saved,restored,encounter};
}
test('campaign round trip retains qualifying and repaired sensor critical totals',()=>{
 for(const loss of [0,2,4]){
  const {restored}=fixture(loss);
  assert.equal(qualifyingSensorCriticalLoss(restored),loss);
  assert.equal(restored.condition.effects.sensorLoss,loss+2);
  assert.equal(minimumDefensiveEW(BLOCKADE_RUNNER_DEW,{available:8-loss-2,sensorCriticalLoss:qualifyingSensorCriticalLoss(restored)}),4-loss/2);
 }
});
test('campaign round trip retains side and primary tracks, armour and reactor loss',()=>{
 const {restored,saved,t}=fixture(2);
 assert.deepEqual(restored.condition.damage.tracks,tracks);
 assert.deepEqual(restored.condition.damage.sectionsLost,['starboard']);
 assert.equal(restored.condition.effects.reactorLoss,2);
 restored.condition.damage.tracks.port_structure.marked++;
 assert.equal(saved.condition.damage.tracks.port_structure.marked,8);
 assert.equal(t.condition.damage.tracks.port_structure.marked,8);
 assert.equal(Object.hasOwn(saved,'extraPower'),false);
});
test('campaign round trip retains depleted stores and surviving craft without replenishment',()=>{
 const {restored,encounter}=fixture(0);
 assert.deepEqual(restored.ammunitionReserve,{missile:1});
 assert.equal(restored.marineReserve,0);
 assert.deepEqual(restored.ballisticLaunchers.rack.magazine,[]);
 assert.equal(encounter.fighterFlights.length,1);
 assert.equal(encounter.fighterFlights[0].fighters[0].damage,2);
 assert.equal(encounter.fighterFlights[0].fighters[1].destroyed,true);
 assert.equal(encounter.shuttles.length,1);
 assert.equal(encounter.shuttles[0].damage,1);
});

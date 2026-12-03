import test from 'node:test';
import assert from 'node:assert/strict';
import {MAP_ENVIRONMENTS,DEFAULT_MAP_ENVIRONMENT,isMapEnvironment,mapEnvironment} from '../shared/map-environment.mjs';
import {createBattle,battleView,executeBattle} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
const members=[{user_id:'p1'},{user_id:'p2'}];
const rows=()=>members.map((m,i)=>({id:'s'+i,owner_id:m.user_id,label:'Ship '+i,q:3+i,r:10-i,facing:3*i,private_state:{trial:newVorchanTrialState('s'+i,m.user_id,3+i,10-i,3*i)}}));
test('map environment registry is explicit and rejects inherited or unknown values',()=>{
 assert.equal(DEFAULT_MAP_ENVIRONMENT,'normal-space');assert.equal(mapEnvironment(undefined).label,'Normal Space');
 assert.equal(mapEnvironment('hyperspace').background,'/images/maps/hyperspace.webp');
 for(const bad of ['toString','__proto__','unknown',null,42])assert.equal(isMapEnvironment(bad),false);
 assert.deepEqual(Object.keys(MAP_ENVIRONMENTS),['normal-space','hyperspace']);
});
test('map environment survives battle state persistence and commands without altering mechanics',()=>{
 let normal=createBattle(rows(),members),hyper=createBattle(rows(),members,'standard',{mapEnvironment:'hyperspace'});
 assert.equal(normal.mapEnvironment,'normal-space');assert.equal(hyper.mapEnvironment,'hyperspace');
 assert.deepEqual({...hyper,mapEnvironment:'normal-space'},normal);
 hyper=executeBattle(JSON.parse(JSON.stringify(hyper)),'p1',{type:'power'});
 assert.equal(battleView(hyper,'p1').mapEnvironment,'hyperspace');assert.equal(battleView(hyper,'p2').mapEnvironment,'hyperspace');
 delete normal.mapEnvironment;assert.equal(battleView(normal,'p1').mapEnvironment,'normal-space');
 assert.throws(()=>createBattle(rows(),members,'standard',{mapEnvironment:'invalid'}),/Invalid map environment/);
});

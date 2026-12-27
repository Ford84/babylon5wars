import test from 'node:test';
import assert from 'node:assert/strict';
import {tacticalShuttleModel,fighterModel} from '../shared/ship-assets.mjs';
test('TFS6C: specialist craft do not inherit the Larisi model',()=>{
 for(const id of ['raider-mako-breaching-pod','drazi-shallana-armed-breaching-pod','drazi-troshanthi-assault-shuttle']){
  assert.equal(tacticalShuttleModel({craftType:id}),null,id);
  assert.equal(tacticalShuttleModel({stats:{id}}),null,id);
 }
 assert.equal(tacticalShuttleModel({craftType:'centauri-breaching-pod'}).id,'scion');
});
test('TFS6C: It’Taka remains a fighter-flight visual',()=>{
 const model=fighterModel('gaim-ittaka-v3-2e-s6');
 assert.equal(model.format,'token');
 assert.ok(model.formation.length);
 assert.equal(model.visualSizeCategory,'fighter');
});

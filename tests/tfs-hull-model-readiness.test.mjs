import test from 'node:test';
import assert from 'node:assert/strict';
import {hullModel} from '../shared/ship-assets.mjs';
test('TFS6D: deferred Tirrith hulls retain their own tactical tokens',()=>{
 for(const id of ['tfs-blockade-runner-v1-2e-rpp','tfs-system-monitor-v2-2e-sf2']){
  const model=hullModel(id);
  assert.ok(model,id);
  assert.equal(model.id,id);
  assert.equal(model.format,'token');
  assert.equal(model.token,id);
  assert.ok(!model.url);
 }
});

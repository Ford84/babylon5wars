import test from 'node:test';
import assert from 'node:assert/strict';
import {MAP_PRESETS,boardContains,boardRowStart} from '../shared/battle-setup.mjs';
import {tirrithInstallations,TIRRITH_INSTALLATION_DISTANCE} from '../shared/tirrith-system.mjs';
test('Freedom Station and jump gate occupy fixed legal hexes exactly 116 apart',()=>{
 const map=MAP_PRESETS.tirrith_system;
 const [station,gate]=tirrithInstallations(map);
 const dq=gate.hex.q-station.hex.q,dr=gate.hex.r-station.hex.r;
 assert.equal(Math.max(Math.abs(dq),Math.abs(dr),Math.abs(dq+dr)),116);
 assert.equal(TIRRITH_INSTALLATION_DISTANCE,116);
 for(const o of [station,gate]){
  assert.ok(boardContains(map,o.hex));
  assert.ok(o.hex.q>=11&&map.columns-1-o.hex.q>=11);
  assert.equal(o.hex.r-boardRowStart(map,o.hex.q),39);
 }
 assert.deepEqual(tirrithInstallations(map),[station,gate]);
 for(const [id,m] of Object.entries(MAP_PRESETS))if(id!=='tirrith_system')assert.deepEqual(tirrithInstallations(m),[]);
});

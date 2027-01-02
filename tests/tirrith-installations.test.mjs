import test from 'node:test';
import assert from 'node:assert/strict';
import {MAP_PRESETS,boardContains,boardRowStart} from '../shared/battle-setup.mjs';
import {tirrithCelestialPlacement,tirrithMoonHazard} from '../shared/terrain-models.mjs';
import {hexWorld} from '../shared/map-camera.mjs';
import {tirrithInstallations,TIRRITH_INSTALLATION_DISTANCE} from '../shared/tirrith-system.mjs';
test('Freedom Station and jump gate occupy fixed legal hexes exactly 116 apart',()=>{
 const map=MAP_PRESETS.tirrith_system;
 const [station,gate]=tirrithInstallations(map);
 const dq=gate.hex.q-station.hex.q,dr=gate.hex.r-station.hex.r;
 assert.equal(Math.max(Math.abs(dq),Math.abs(dr),Math.abs(dq+dr)),116);
 assert.equal(TIRRITH_INSTALLATION_DISTANCE,116);
 for(const o of [station,gate]){
  assert.ok(boardContains(map,o.hex));
  assert.ok(o.hex.q>=0&&o.hex.q<map.columns);
  assert.ok(o.hex.r-boardRowStart(map,o.hex.q)>=0);
 }
 assert.deepEqual(tirrithInstallations(map),[station,gate]);
 for(const [id,m] of Object.entries(MAP_PRESETS))if(id!=='tirrith_system')assert.deepEqual(tirrithInstallations(m),[]);
});

test('Freedom Station is outside the fixed lunar surface and adjacent to its limb',()=>{
 const map=MAP_PRESETS.tirrith_system,[station]=tirrithInstallations(map);
 const moon=tirrithCelestialPlacement(map).find(p=>p.id==='tirrith-fixed-moon');
 const p=hexWorld(station.hex.q,station.hex.r);
 const gap=Math.hypot(p.x-moon.x,p.z-moon.z)-moon.radius*1.25;
 assert.ok(gap>0&&gap<24, String(gap));
 assert.ok(!tirrithMoonHazard(map).hexes.some(h=>h.q===station.hex.q&&h.r===station.hex.r));
});

import {hullProfile} from '../shared/hull-registry.mjs';
import {tirrithHexDistance} from '../shared/tirrith-layout.mjs';
test('Freedom versions belong to the Tirrith Free State catalogue',()=>{
 for(const id of ['civilian-freedom-station','civilian-freedom-station-2258']){
  assert.equal(hullProfile(id)?.faction,'Tirrith Free State');
 }
});
test('gate struts lie horizontally along the map X axis',()=>{
 const [station,gate]=tirrithInstallations();
 assert.equal(tirrithHexDistance(station.hex,gate.hex),116);
 // YXZ rotation maps local +Y to (sin(yaw)sin(pitch), cos(pitch), cos(yaw)sin(pitch)).
 const axis=[Math.sin(gate.yaw)*Math.sin(gate.pitch),Math.cos(gate.pitch),Math.cos(gate.yaw)*Math.sin(gate.pitch)];
 assert.ok(Math.abs(Math.abs(axis[0])-1)<1e-10);
 assert.ok(Math.abs(axis[1])<1e-10&&Math.abs(axis[2])<1e-10);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile,hullWeapon} from '../shared/hull-registry.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
import {IMPORTED_SHIP_DEFINITIONS} from '../shared/imported-ships.mjs';
import {activationManifest} from '../shared/ship-activation-registry.mjs';
const id='tfs-blockade-runner-v1-2e-rpp';
test('permanent Blockade Runner resolves without experimental registration or activation',()=>{
 const h=hullProfile(id);assert.ok(h);assert.equal(h.class,'heavy_combat');assert.equal(h.combatPoints,320);assert.equal(h.serviceYear,2249);assert.equal(h.selectable,false);assert.equal(h.automaticCombatReady,false);assert.ok(!activationManifest.enabled.includes(id));assert.equal(IMPORTED_SHIP_DEFINITIONS.filter(x=>x.id===id).length,1);
 assert.equal(Object.keys(newCondition(id).damage.tracks).length,17);assert.equal(h.scs.systems.reduce((n,s)=>n+s.boxes,0),277);
 for(const m of h.weaponMounts)assert.equal(hullWeapon(id,m.id).id,'standard-particle-beam');
});

import {readFileSync} from 'node:fs';
test('permanent Blockade Runner artwork and shuttle coordinates use canonical SCS space',()=>{
 const h=hullProfile(id);const read=url=>readFileSync(new URL('../public'+url,import.meta.url),'utf8');
 const schematic=read(h.scsImage),live=read(h.scsImage.replace(/-v\\d+-schematic\\.svg$/,'-live.svg'));
 for(const svg of [schematic,live]){assert.match(svg,/viewBox="0 0 612 792"/);assert.equal((svg.match(/data-cell="/g)||[]).length,277);assert.equal((svg.match(/data-shuttle-cell="/g)||[]).length,9);}
 assert.doesNotMatch(live,/<style\\b|<desc\\b|\\sstyle="/);const cells=h.smallCraftDamageTracks.ordinaryShuttles[0];assert.equal(cells.length,9);for(let i=0;i<9;i++){const [x,y,X,Y]=cells[i].rect;assert.ok(Math.abs(x-(690+12*i)*612/1087)<0.001);assert.ok(Math.abs(y-387*792/1400)<0.001);assert.ok(Math.abs(X-(702+12*i)*612/1087)<0.001);assert.ok(Math.abs(Y-399*792/1400)<0.001);}
});

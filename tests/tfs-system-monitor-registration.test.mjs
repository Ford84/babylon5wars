import test from 'node:test';
import assert from 'node:assert/strict';
import {IMPORTED_SHIP_DEFINITIONS} from '../shared/imported-ships.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
test('Monitor permanent inactive registration',()=>{const id='tfs-system-monitor-v2-2e-sf2';assert.equal(IMPORTED_SHIP_DEFINITIONS.filter(h=>h.id===id).length,1);const h=hullProfile(id);assert.ok(h);assert.equal(h.selectable,false);assert.equal(h.extraPower,-4);assert.equal(h.compulsoryDefensiveEW??null,null);assert.equal(h.weaponMounts.length,18);assert.equal(h.scs.systems.reduce((n,s)=>n+s.boxes,0),487);assert.equal(h.smallCraftDamageTracks.ordinaryShuttles.flat().length,18);assert.equal(h.limitedDeploymentPercent,33);});

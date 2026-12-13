import test from 'node:test';
import assert from 'node:assert/strict';
import {installedInventory,SOURCE_INDEX} from '../scripts/stage3-installed-mechanics.mjs';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {BUILTIN_SHIP_CATALOG} from '../shared/ship-catalog.mjs';
import {FIGHTER_CATALOG} from '../shared/fighter-catalog.mjs';
import {activationManifest} from '../shared/ship-activation-registry.mjs';
test('Stage 3B inventories every registered hull and fighter, preserves source and availability distinctions',()=>{
 const report=installedInventory(),{summary,ships,fighters}=report;
 assert.equal(ships.length,HULL_PROFILES.length);assert.equal(new Set(ships.map(h=>h.id)).size,ships.length);
 assert.equal(summary.manifest,activationManifest.enabled.length);
 assert.equal(SOURCE_INDEX.reduce((n,a)=>n+a.pdfs.length,0),461);
 assert.ok(summary.sourceStatus['hash-and-page-match']>0);
 assert.ok(!Object.hasOwn(summary.sourceStatus,'index-not-supplied'));
 assert.equal(summary.activeHulls,BUILTIN_SHIP_CATALOG.filter(h=>h.selectable===true&&h.automaticCombatReady===true).length);
 assert.equal(ships.find(h=>h.id==='centauri-vorchan-v3-2e-sf').active,true);
 assert.ok(FIGHTER_CATALOG.every(f=>fighters.some(x=>x.id===f.id)));
 assert.equal(new Set(fighters.map(f=>f.id)).size,fighters.length);
 for(const h of ships){const original=HULL_PROFILES.find(x=>x.id===h.id);assert.equal(h.systems.length,original.scs?.systems?.length??0);assert.equal(h.weapons.length,original.weapons?.length??0);}
 assert.ok(summary.activeLightningCannonHulls.includes('vorlon-battle-destroyer-v2-2e-sf'));
 assert.ok(summary.specialFighterRoutes.some(f=>f.route==='vorlon-assault'));
 assert.ok(summary.specialFighterRoutes.some(f=>f.route==='shadow-polarity'));
 console.log('STAGE3B_SUMMARY '+JSON.stringify(summary));
});
test('original archive matching requires the full digest and valid printed PDF page; legacy unverified sources are not fabricated',()=>{
 const h={id:'fixture',name:'Fixture',faction:'Centauri',source:{sha256:'a'.repeat(64),page:2},scs:{systems:[]},weapons:[]};
 const archives=[{archive:'test.zip',pdfs:[{file:'match.pdf',sha256:h.source.sha256,pages:2},{file:'other.pdf',sha256:'a'.repeat(63)+'b',pages:2}]}];
 const row=installedInventory({hulls:[h],fighters:[],expectedIds:[],manifestIds:[],archives}).ships[0];
 assert.equal(row.source.match,'hash-and-page-match');assert.equal(row.source.matches.length,1);
 assert.equal(installedInventory({hulls:[{...h,source:{...h.source,page:3}}],fighters:[],expectedIds:[],manifestIds:[],archives}).ships[0].source.match,'hash-match-page-unverified');
});

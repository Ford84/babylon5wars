import {existsSync} from 'node:fs';
import {FIGHTER_CATALOG} from '../shared/fighter-catalog.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {HULL_PROFILES} from '../shared/vorchar.mjs';
import {hullModel,fighterModel,activeFighterSlots,SHOWCASE_MODELS} from '../shared/ship-assets.mjs';
test('all existing hulls resolve model configurations',()=>{
 for(const h of HULL_PROFILES){const m=hullModel(h.id);assert.ok(m);assert.ok(m.url||m.format==='token');}
 assert.equal(hullModel('unknown'),null);
 assert.equal(new Set(SHOWCASE_MODELS.map(m=>m.id)).size,SHOWCASE_MODELS.length);
});
test('fighter formations preserve six slots and token fallback',()=>{
 const sentri=fighterModel('centauri-sentri-v3-2e-sf');
 assert.equal(sentri.format,'glb-gzip');assert.equal(sentri.mapSize,4.8);
 assert.equal(sentri.formation.length,6);
 assert.equal(fighterModel('centauri-razik-v2-2e-sf').format,'glb-gzip');
 assert.equal(fighterModel('unknown').format,'token');
});

test('formation retains original slots at every surviving fighter count',()=>{
 for(let count=0;count<=6;count++){
  const fighters=Array.from({length:6},(_,i)=>({slot:i+1,destroyed:i>=count&&i%2===0,droppedOut:i>=count&&i%2===1}));
  assert.deepEqual(activeFighterSlots({fighters}),Array.from({length:count},(_,i)=>i+1));
 }
 assert.deepEqual(activeFighterSlots({fighters:[{slot:1,destroyed:true},{slot:2},{slot:4,droppedOut:true},{slot:6},{slot:7}]}),[2,6]);
});

test('all registered hulls and fighters have existing model assets, no token-only assignments',()=>{
 for(const h of HULL_PROFILES){const m=hullModel(h.id);assert.notEqual(m.format,'token',h.id);assert.ok(m.url&&existsSync(new URL('../public'+m.url,import.meta.url)),h.id);}
 for(const f of FIGHTER_CATALOG){const m=fighterModel(f.id);assert.equal(m.format,'glb-gzip',f.id);assert.ok(existsSync(new URL('../public'+m.url,import.meta.url)),f.id);}
 for(const [variant,parent] of [['centauri-darmoti-v2-2e-sf','centauri-demos-v3-2e-sf'],['centauri-altarian-magnus-v2-2e-sf','centauri-altarian-v2-2e-sf'],['centauri-elutarian-v2-2e-sf','centauri-altarian-v2-2e-sf']]){
  const v=hullModel(variant),p=hullModel(parent);assert.equal(v.url,p.url);assert.equal(v.mapSize,p.mapSize);assert.deepEqual(v.mapRotation,p.mapRotation);assert.equal(v.id,variant);
 }
 for(const [variant,parent] of [['centauri-razarik-v2-2e-sf','centauri-razik-v2-2e-sf'],['centauri-sitara-v2-2e-sf','centauri-sentri-v3-2e-sf']]){
  const v=fighterModel(variant),p=fighterModel(parent);assert.equal(v.url,p.url);assert.deepEqual(v.formation,p.formation);assert.notEqual(v.id,p.id);assert.ok(SHOWCASE_MODELS.some(m=>m.id===v.id&&m.url===v.url));
 }
});

test('Decurion uses the existing Centurion hull model, while remaining a distinct rules record',()=>{const d=hullModel('centauri-decurion-v2-2e-sf'),c=hullModel('centauri-centurion-v2-2e-sf');assert.equal(d.url,c.url);assert.equal(d.mapSize,c.mapSize);assert.deepEqual(d.mapRotation,c.mapRotation);assert.notEqual(d.id,c.id);const h=HULL_PROFILES.find(h=>h.id===d.id);assert.equal(h.selectable,false);assert.equal(h.automaticCombatReady,false);});

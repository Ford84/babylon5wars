import {existsSync} from 'node:fs';
import {FIGHTER_CATALOG} from '../shared/fighter-catalog.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {HULL_PROFILES} from '../shared/vorchar.mjs';
import {hullModel,hullAssets,fighterModel,activeFighterSlots,SHOWCASE_MODELS} from '../shared/ship-assets.mjs';
test('all existing hulls resolve model configurations',()=>{
 for(const h of HULL_PROFILES){const m=hullModel(h.id);assert.ok(m);assert.ok(m.url||m.format==='token');}
 assert.equal(hullModel('unknown'),null);
 assert.equal(new Set(SHOWCASE_MODELS.map(m=>m.id)).size,SHOWCASE_MODELS.length);
});
test('fighter formations preserve six slots and token fallback',()=>{
 const sentri=fighterModel('centauri-sentri-v3-2e-sf');
 assert.equal(sentri.format,'glb-gzip');assert.equal(sentri.mapSize,1.75);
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

test('registered models exist; source-reviewed or explicitly deferred hulls and known unmodelled fighters use scaled tokens',()=>{
 for(const h of HULL_PROFILES){
  const m=hullModel(h.id);
  if(m.format==='token'){
   assert.equal(m.url,undefined,h.id);
   // The current single-source review policy explicitly permits combat without a mesh.
   if(h.selectable||h.automaticCombatReady){
    assert.equal(h.activationEvidence?.approvalMode,'source-reviewed',h.id);
    assert.equal(h.selectable,true,h.id);assert.equal(h.automaticCombatReady,true,h.id);
   }else assert.ok(h.modelDeferred===true||h.importContractVersion===2&&!h.modelUrl||h.mapToken,h.id);
   assert.ok(h.modelDeferred===true||!h.modelUrl,h.id);
   assert.ok(m.token,h.id);
  }else{if(h.modelDeferred)assert.equal(hullAssets(h.id).modelUrl,m.url,h.id);assert.ok(m.url&&existsSync(new URL('../public'+m.url,import.meta.url)),h.id);}
 }
 const knownUnmodelled=new Set(['narn-gorith-v2-2e-sf','narn-frazi-v3-2e-sf','narn-tarza-v2-2e-sf','raider-delta-v-v2-2e-rpp','raider-delta-v-beam-v2-2e-rpp','raider-double-v-v1-2e-rpp','drazi-star-snake-v2-2e-sf','gaim-koist-v2-2e-sf']);
 for(const f of FIGHTER_CATALOG){
  const m=fighterModel(f.id);
  if(knownUnmodelled.has(f.id)&&m.format==='token'){assert.equal(m.format,'token',f.id);assert.equal(m.url,undefined,f.id);assert.equal(m.mapSize,1.75,f.id);assert.equal(m.formation.length,6,f.id);if(f.scsImage)assert.ok(existsSync(new URL('../public'+f.scsImage,import.meta.url)),f.id);continue;}
  if(f.faction==='Earth Alliance'&&f.verification?.sourceReviewed===true&&m.format==='token'){assert.equal(m.url,undefined,f.id);assert.equal(m.mapSize,1.75,f.id);assert.equal(m.formation.length,6,f.id);continue;}
  if(f.modelDeferred){assert.equal(m.format,'token',f.id);assert.equal(m.url,undefined,f.id);assert.ok(f.scsImage&&existsSync(new URL('../public'+f.scsImage,import.meta.url)),f.id);continue;}
  assert.equal(m.format,'glb-gzip',f.id);assert.ok(existsSync(new URL('../public'+m.url,import.meta.url)),f.id);
 }
 for(const [variant,parent] of [['centauri-darmoti-v2-2e-sf','centauri-demos-v3-2e-sf'],['centauri-altarian-magnus-v2-2e-sf','centauri-altarian-v2-2e-sf'],['centauri-elutarian-v2-2e-sf','centauri-altarian-v2-2e-sf']]){
  const v=hullModel(variant),p=hullModel(parent);assert.equal(v.url,p.url);assert.equal(v.mapSize,p.mapSize);assert.deepEqual(v.mapRotation,p.mapRotation);assert.equal(v.id,variant);
 }
 for(const [variant,parent] of [['centauri-razarik-v2-2e-sf','centauri-razik-v2-2e-sf']]){
  const v=fighterModel(variant),p=fighterModel(parent);assert.equal(v.url,p.url);assert.deepEqual(v.formation,p.formation);assert.notEqual(v.id,p.id);assert.ok(SHOWCASE_MODELS.some(m=>m.id===v.id&&m.url===v.url));
 }
});

test('Decurion uses the existing Centurion hull model, while remaining a distinct rules record',()=>{const d=hullModel('centauri-decurion-v2-2e-sf'),c=hullModel('centauri-centurion-v2-2e-sf');assert.equal(d.url,c.url);assert.equal(d.mapSize,c.mapSize);assert.deepEqual(d.mapRotation,c.mapRotation);assert.notEqual(d.id,c.id);const h=HULL_PROFILES.find(h=>h.id===d.id);assert.equal(h.selectable,true);assert.equal(h.automaticCombatReady,true);});

test('Amar and Balvarin retain distinct registered models and Balvarix shares the Balvarin hull',()=>{
 const a=hullModel('centauri-amar-v2-2e-sf'),b=hullModel('centauri-balvarin-v2-2e-sf'),v=hullModel('centauri-balvarix-v2-2e-sf');
 assert.equal(b.url,v.url);assert.equal(b.mapSize,v.mapSize);assert.deepEqual(b.mapRotation,v.mapRotation);assert.notEqual(a.url,b.url);assert.notEqual(b.id,v.id);
 for(const slug of ['amar','balvarin','balvarix','decurion']){const h=HULL_PROFILES.find(h=>h.id==='centauri-'+slug+'-v2-2e-sf');assert.equal(h.selectable,true);assert.equal(h.automaticCombatReady,true);assert.equal(h.modelDeferred,false);}
});

 test('only the original Morshin carrier appears in the model viewer',()=>{assert.deepEqual(SHOWCASE_MODELS.filter(m=>m.id.startsWith('minbari-morshin')).map(m=>m.url),['/models/ships/minbari-morshin-textured.glb.gz']);});

test('Sentri has its own smooth model and Sitara retains original painted asset',()=>{
 const sentri=fighterModel('centauri-sentri-v3-2e-sf'),sitara=fighterModel('centauri-sitara-v2-2e-sf');
 assert.equal(sentri.url,'/models/fighters/centauri-sentri-smooth.glb.gz');
 assert.equal(sitara.url,'/models/fighters/centauri-sentri-painted.glb.gz');
 assert.notEqual(sentri.url,sitara.url);
 for(const m of [sentri,sitara]){
  assert.equal(m.format,'glb-gzip');assert.equal(m.mapSize,1.75);assert.deepEqual(m.mapRotation,[0,0,0]);assert.equal(m.formation.length,6);
  assert.ok(SHOWCASE_MODELS.some(v=>v.id===m.id&&v.url===m.url));
 }
});

test('Narn presentation assignments override deferred source models and appear in the viewer',()=>{
 const assignments={
  'narn-dsharda-v1-2e-rp2':'narn-dsharda',
  'narn-dsharda-pulse-v1-2e-rp2':'narn-dsharda',
  'narn-tlos-v1-2e-rp2':'narn-tlos',
  'narn-tlos-early-v1-2e-rp2':'narn-tlos',
  'narn-tloth-v3-2e-sf':'narn-tloth'
 };
 for(const [id,asset] of Object.entries(assignments)){
  const m=hullModel(id),url='/models/ships/'+asset+'.glb.gz';
  assert.equal(m.url,url,id);assert.equal(m.format,'glb-gzip',id);
  assert.equal(hullAssets(id).modelUrl,url,id);
  assert.deepEqual(m.mapRotation,[0,Math.PI,0],id);
  assert.deepEqual(m.previewRotation,[0,Math.PI,0],id);
  assert.ok(SHOWCASE_MODELS.some(entry=>entry.id===id&&entry.url===url),id);
 }
});

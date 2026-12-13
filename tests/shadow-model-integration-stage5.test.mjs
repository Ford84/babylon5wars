import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {hullProfile} from '../shared/hull-registry.mjs';
import {IMPORTED_SHIP_SOURCES} from '../shared/imported-ships.mjs';
import {hullModel,tacticalHullModel,tacticalModelYaw,modelYawCorrection,canReuseShipModel,SHOWCASE_MODELS,PREPARED_SHIP_MODELS,fighterModel,activeFighterSlots,showcaseFormation} from '../shared/ship-assets.mjs';
import {facingYawRadians} from '../shared/ship-facing.mjs';
import {visualSizeDecision,visualSizeFor} from '../shared/visual-size-catalogue.mjs';
import {showcaseSheet} from '../shared/showcase-sheets.mjs';
import {verifyActivation} from '../scripts/verify-ship-activation.mjs';
import {bundleDifferences} from '../scripts/audit-ship-bundles.mjs';
import modelImports from '../shared/model-imports.json' with {type:'json'};
const url='/models/ships/shadow-cruiser.glb.gz',digest='2d4378780b3357f73a9848ebbea4a66a5d477f30e18c888279e8427f20b608d3';
const hash=b=>createHash('sha256').update(b).digest('hex');
test('Stage 5 reuses the unchanged registered Cruiser GLB with exact receipt and embedded geometry',()=>{
 const b=readFileSync(new URL('../public'+url,import.meta.url));assert.equal(hash(b),digest);assert.equal(modelImports.imports[url].sourceSha256,digest);
 const glb=gunzipSync(b);assert.equal(glb.toString('ascii',0,4),'glTF');assert.equal(glb.readUInt32LE(4),2);assert.equal(glb.readUInt32LE(8),glb.length);
 const length=glb.readUInt32LE(12);assert.equal(glb.toString('ascii',16,20),'JSON');const j=JSON.parse(glb.toString('utf8',20,20+length));
 assert.ok(j.meshes.some(m=>m.primitives.some(p=>p.attributes.POSITION!==undefined)));assert.ok(j.buffers.every(b=>!b.uri||b.uri.startsWith('data:')));assert.ok((j.images??[]).every(i=>i.bufferView!==undefined||i.uri?.startsWith('data:')));
});
for(const [name,percent,points,capacity] of [['cruiser',100,2750,6],['carrier',125,3000,24],['dreadnought',100,4250,12]]){
 test(name+' source identity, asset receipt, six headings, map/viewer scale and SCS association',async()=>{
  const id='shadow-'+name+'-v2-2e-sf',h=hullProfile(id),m=hullModel(id),t=tacticalHullModel({public_state:{libraryId:id}});
  assert.ok(h.selectable&&h.automaticCombatReady);assert.equal(h.combatPoints,points);assert.equal(h.hangar.fighters,capacity);assert.equal(h.activationEvidence.approvalMode,'source-reviewed');const source=IMPORTED_SHIP_SOURCES.find(x=>x.id===id);assert.ok(source);assert.deepEqual(await verifyActivation(source),[]);assert.equal(source.activationEvidence.recordSha256,h.activationEvidence.recordSha256);
  const archive=JSON.parse(readFileSync(new URL('../ship-imports/'+id+'/ship.json',import.meta.url),'utf8'));assert.deepEqual(bundleDifferences(archive,h),[]);
  const expectedUrl=url;
  assert.equal(!!m.assembly,name==='dreadnought');assert.deepEqual(t.assembly,m.assembly);
  assert.equal(canReuseShipModel(h),true);assert.equal(m.url,expectedUrl);assert.equal(t.url,expectedUrl);assert.equal(m.format,'glb-gzip');
  assert.equal(visualSizeDecision(h).source,'approved-shadow');assert.equal(visualSizeFor(h).percent,percent);assert.equal(m.mapSize,17.5*percent/100);assert.equal(m.previewSize,35*percent/100);assert.equal(t.mapSize,m.mapSize);assert.deepEqual(t.mapRotation,[0,0,0]);assert.deepEqual(m.previewRotation,[0,0,0]);assert.equal(modelYawCorrection(m),0);
  for(let facing=0;facing<6;facing++)assert.equal(tacticalModelYaw(facing,t),facingYawRadians(facing));
  assert.equal(SHOWCASE_MODELS.filter(x=>x.id===id).length,1);assert.equal(showcaseSheet(m).url,h.scsImage);
  assert.equal(visualSizeFor({...h,rammingFactor:1}).percent,percent);assert.equal(visualSizeFor({...h,rammingFactor:10000}).percent,percent);
 });
}
test('Existing fighter formation and smaller Shadow meshes retain approved sizes',()=>{
 const m=fighterModel('shadow-medium-fighter-v2-2e-sf');assert.equal(m.url,'/models/fighters/shadow-fighter.glb.gz');assert.equal(m.mapSize,1.75);assert.equal(showcaseFormation(m).length,6);assert.deepEqual(activeFighterSlots({fighters:[{slot:1},{slot:2,destroyed:true},{slot:3}]}),[1,3]);
 for(const [id,size] of [['shadow-destroyer-v2-2e-sf',6.5625],['shadow-scout-v2-2e-sf',6.5625],['shadow-strike-destroyer-v4-2e-v4',6.5625],['shadow-patrol-cruiser-v1-2e-wa',14]])assert.equal(hullModel(id).mapSize,size);
 for(const id of ['shadow-double-cruiser','shadow-battle-cruiser','shadow-patrol-cruiser'])assert.equal(PREPARED_SHIP_MODELS.find(m=>m.id===id).url,url);
});

test('Shadow fleet has four unique physical assets with all registrations preserved',()=>{
 const shadow=SHOWCASE_MODELS.filter(m=>m.faction==='Shadows');assert.equal(new Set(shadow.map(m=>m.url)).size,4);
 for(const id of ['shadow-patrol-cruiser-v1-2e-wa','shadow-patrol-cruiser-v1-2e-wa-primordial','shadow-battle-cruiser-v1-2e-wa','shadow-dreadnought-v2-2e-sf','shadow-dreadnought-v2-2e-sf-primordial']){
  const m=hullModel(id);assert.equal(m.url,url);assert.equal(tacticalHullModel({public_state:{libraryId:id}}).url,url);assert.equal(showcaseSheet(m).url,hullProfile(id).scsImage);
  assert.equal(!!m.assembly,id.startsWith('shadow-dreadnought'));
 }
 for(const c of modelImports.consolidations.filter(c=>c.toUrl===url)){assert.ok(!existsSync(new URL('../public'+c.fromUrl,import.meta.url)));assert.match(c.receipt.sourceSha256,/^[0-9a-f]{64}$/);}
});

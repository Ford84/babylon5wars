import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {hullProfile,HULL_PROFILES} from '../shared/hull-registry.mjs';
import {hullModel,tacticalHullModel,tacticalHullModelKey,fighterModel,SHOWCASE_MODELS,canReuseShipModel} from '../shared/ship-assets.mjs';
import {showcaseSheet} from '../shared/showcase-sheets.mjs';
import {fighterFlightData} from '../shared/fighter-catalog.mjs';
import {verifyActivation} from '../scripts/verify-ship-activation.mjs';
import {IMPORTED_SHIP_SOURCES} from '../shared/imported-ships.mjs';
import registry from '../shared/model-imports.json' with {type:'json'};
const rows=[["battle-destroyer","destroyer",6.5625,13.125],["destroyer-escort","destroyer",6.5625,13.125],["scout","destroyer",6.5625,13.125],["light-cruiser","heavy-cruiser",13.125,26.25],["transport","transport",4.375,8.75]];
const sha=b=>createHash('sha256').update(b).digest('hex');
function verifyAsset(model){assert.equal(model.format,'glb-gzip');const receipt=registry.imports[model.url];assert.ok(receipt,model.url);assert.equal(sha(readFileSync(new URL('../public'+model.url,import.meta.url))),receipt.sourceSha256);}
test('five Vorlon ship models resolve the correct registered assets with separate SCS, scale and preserved activation',async()=>{
 for(const [slug,asset,mapSize,previewSize] of rows){const id='vorlon-'+slug+'-v2-2e-sf',h=hullProfile(id),m=hullModel(id);assert.equal(m.url,'/models/ships/vorlon-'+asset+'.glb.gz');assert.equal(m.mapSize,mapSize);assert.equal(m.previewSize,previewSize);assert.equal(m.id,id);assert.equal(h.modelDeferred,false);assert.ok(h.selectable&&h.automaticCombatReady);assert.ok(canReuseShipModel(h,HULL_PROFILES),id);verifyAsset(m);assert.equal(showcaseSheet(m).id,id);assert.equal(showcaseSheet(m).url,h.scsImage);assert.equal(SHOWCASE_MODELS.filter(x=>x.id===id).length,1);assert.deepEqual(await verifyActivation(IMPORTED_SHIP_SOURCES.find(x=>x.id===id)),[]);}
});
test('Heavy Fighter resolves a registered six-slot model and its own original FCS',()=>{
 const id='vorlon-heavy-fighter-v2-2e-sf',f=fighterFlightData(id),m=fighterModel(id);assert.equal(f.selectable,true);assert.equal(f.modelDeferred,false);assert.equal(m.url,'/models/ships/vorlon-heavy-fighter.glb.gz');assert.equal(m.mapSize,2.1875);assert.equal(m.previewSize,4.375);assert.equal(m.formation.length,6);assert.equal(m.faction,'Vorlon Empire');verifyAsset(m);assert.equal(showcaseSheet(m).id,id);assert.equal(showcaseSheet(m).url,f.scsImage);assert.equal(SHOWCASE_MODELS.filter(x=>x.id===m.id).length,1);
});

test('public petal state selects registered geometry without changing hull identity or scale',()=>{
 for(const id of ['vorlon-transport-v2-2e-sf','vorlon-battle-destroyer-v2-2e-sf','vorlon-destroyer-escort-v2-2e-sf','vorlon-scout-v2-2e-sf','vorlon-light-carrier-v2-2e-sf','vorlon-heavy-destroyer-v1-2e-wa']){
  const closed={id:'closed',public_state:{libraryId:id,damage:{}}},open={id:'open',public_state:{libraryId:id,damage:{vorlonPetalsOpen:true}}};
  const a=tacticalHullModel(closed),b=tacticalHullModel(open);
  assert.equal(a.url,hullModel(id).url,id);assert.equal(b.url,a.url.replace('.glb.gz','-open.glb.gz'),id);
  assert.equal(b.id,a.id);assert.equal(b.mapSize,a.mapSize);assert.deepEqual(b.mapRotation,a.mapRotation);
  assert.equal(tacticalHullModelKey(closed),id);assert.notEqual(tacticalHullModelKey(open),id);
  assert.equal(tacticalHullModel({...open,public_state:{libraryId:id}}).url,a.url);
  assert.equal(tacticalHullModel({...closed,private_state:{trial:{condition:{damage:{vorlonPetalsOpen:true}}}}}).url,a.url);
  verifyAsset(b);
 }
 const id='vorlon-light-cruiser-v2-2e-sf',capital={public_state:{libraryId:id,damage:{vorlonPetalsOpen:true}}};
 assert.deepEqual(tacticalHullModel(capital),hullModel(id));assert.equal(tacticalHullModelKey(capital),id);
 assert.equal(tacticalHullModel(undefined),null);
});

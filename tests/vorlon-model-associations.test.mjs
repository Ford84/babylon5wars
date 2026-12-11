import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {verifyRegistryRenames} from '../scripts/model-import-review.mjs';
import {hullProfile,HULL_PROFILES} from '../shared/hull-registry.mjs';
import {hullModel,tacticalHullModel,tacticalHullModelKey,fighterModel,SHOWCASE_MODELS,canReuseShipModel,showcaseOpenPetalModel,showcaseFormation,tacticalFighterModel,tacticalFighterModelKey,fighterDisplayPosition} from '../shared/ship-assets.mjs';
import {showcaseSheet} from '../shared/showcase-sheets.mjs';
import {fighterFlightData} from '../shared/fighter-catalog.mjs';
import {verifyActivation} from '../scripts/verify-ship-activation.mjs';
import {IMPORTED_SHIP_SOURCES} from '../shared/imported-ships.mjs';
import registry from '../shared/model-imports.json' with {type:'json'};
const rows=[["battle-destroyer","battle-destroyer",10.9375,21.875],["destroyer-escort","battle-destroyer",10.9375,21.875],["scout","battle-destroyer",10.9375,21.875],["light-cruiser","light-cruiser",15.3125,30.625],["transport","transport",4.375,8.75]];
const sha=b=>createHash('sha256').update(b).digest('hex');
function verifyAsset(model){assert.equal(model.format,'glb-gzip');const receipt=registry.imports[model.url];assert.ok(receipt,model.url);assert.equal(sha(readFileSync(new URL('../public'+model.url,import.meta.url))),receipt.sourceSha256);}
test('five Vorlon ship models resolve the correct registered assets with separate SCS, scale and preserved activation',async()=>{
 for(const [slug,asset,mapSize,previewSize] of rows){const id='vorlon-'+slug+'-v2-2e-sf',h=hullProfile(id),m=hullModel(id);assert.equal(m.url,'/models/ships/vorlon-'+asset+'.glb.gz');assert.equal(m.mapSize,mapSize);assert.equal(m.previewSize,previewSize);assert.equal(m.id,id);assert.equal(h.modelDeferred,false);assert.ok(h.selectable&&h.automaticCombatReady);assert.ok(canReuseShipModel(h,HULL_PROFILES),id);verifyAsset(m);assert.equal(showcaseSheet(m).id,id);assert.equal(showcaseSheet(m).url,h.scsImage);assert.equal(SHOWCASE_MODELS.filter(x=>x.id===id).length,1);assert.deepEqual(await verifyActivation(IMPORTED_SHIP_SOURCES.find(x=>x.id===id)),[]);}
});
test('Heavy Fighter resolves a registered six-slot model and its own original FCS',()=>{
 const id='vorlon-heavy-fighter-v2-2e-sf',f=fighterFlightData(id),m=fighterModel(id);assert.equal(f.selectable,true);assert.equal(f.modelDeferred,false);assert.equal(m.url,'/models/ships/vorlon-heavy-fighter.glb.gz');assert.equal(m.mapSize,1.75);assert.equal(m.previewSize,3.5);assert.equal(m.formation.length,6);assert.equal(m.faction,'Vorlon Empire');verifyAsset(m);assert.equal(showcaseSheet(m).id,id);assert.equal(showcaseSheet(m).url,f.scsImage);assert.equal(SHOWCASE_MODELS.filter(x=>x.id===m.id).length,1);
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

test('corrected model identities preserve the previous geometry and register the symmetric eight-prong Dreadnought',()=>{
 const expected={'vorlon-light-cruiser':'Light Cruiser','vorlon-heavy-cruiser':'Heavy Cruiser','vorlon-dreadnought':'Dreadnought','vorlon-battle-destroyer':'Battle Destroyer','vorlon-battle-destroyer-open':'Battle Destroyer (Open Petals)','vorlon-supercarrier':'Supercarrier'};
 for(const [id,label] of Object.entries(expected)){const m=registry.models.find(x=>x.id===id);assert.ok(m,id);assert.equal(m.label,label);assert.equal(m.url,'/models/ships/'+id+'.glb.gz');verifyAsset(m);}
 for(const id of ['vorlon-destroyer','vorlon-destroyer-open','vorlon-novo-carrier'])assert.ok(!registry.models.some(x=>x.id===id));
 for(const r of registry.renames){assert.equal(registry.imports[r.toUrl].sourceSha256,r.sourceSha256);}
 const m=registry.models.find(x=>x.id==='vorlon-dreadnought'),raw=gunzipSync(readFileSync(new URL('../public'+m.url,import.meta.url))),g=JSON.parse(raw.toString('utf8',20,20+raw.readUInt32LE(12)));
 const prongs=g.nodes.filter(n=>/^Prong [1-8]$/.test(n.name));assert.equal(prongs.length,8);assert.equal(new Set(prongs.map(n=>n.mesh)).size,1);assert.equal(new Set(prongs.map(n=>JSON.stringify(n.translation))).size,1);
 for(const n of prongs){const i=Number(n.name.slice(6))-1,angle=2*Math.atan2(n.rotation?.[2]??0,n.rotation?.[3]??1);assert.ok(Math.abs(Math.cos(angle)-Math.cos(i*Math.PI/4))<1e-6&&Math.abs(Math.sin(angle)+Math.sin(i*Math.PI/4))<1e-6);}
});
test('model rename validation preserves receipts and rejects unrecorded or altered moves',()=>{
 const old={id:'old',label:'Old',url:'/old',faction:'Vorlon Empire'},receipt={sourceSha256:'a'.repeat(64),previousHashes:['b'.repeat(64)],inputSha256:'c'.repeat(64)};
 const before={models:[old],imports:{'/old':receipt}},r={fromId:'old',toId:'new',fromUrl:'/old',toUrl:'/new',toLabel:'New',sourceSha256:receipt.sourceSha256};
 const after={models:[{...old,id:'new',url:'/new',label:'New'}],imports:{'/new':receipt},renames:[r]};
 assert.equal(verifyRegistryRenames(before,after).movedTo.size,1);
 assert.throws(()=>verifyRegistryRenames(before,{...after,renames:[]}));
 assert.throws(()=>verifyRegistryRenames(before,{...after,imports:{'/new':{...receipt,previousHashes:[]}}}));
 assert.throws(()=>verifyRegistryRenames(before,{...after,models:[{...after.models[0],faction:'Minbari'}]}));
 assert.throws(()=>verifyRegistryRenames(after,{...after,renames:[]}));
});

test('owner-approved capital ship models keep individual hulls, SCSs and source review',async()=>{
 const fighter=fighterModel('vorlon-heavy-fighter-v2-2e-sf');
 const rows=[
  ['vorlon-heavy-cruiser-v2-2e-sf','vorlon-heavy-cruiser',19.6875,39.375],
  ['vorlon-heavy-carrier-v2-2e-sf','vorlon-heavy-cruiser',19.6875,39.375],
  ['vorlon-strike-cruiser-v1-2e-wa','vorlon-heavy-fighter',17.5,35]
 ];
 for(const [id,asset,mapSize,previewSize] of rows){
  const h=hullProfile(id),m=hullModel(id);
  assert.equal(h.modelDeferred,false);assert.ok(h.selectable&&h.automaticCombatReady);
  assert.equal(m.url,'/models/ships/'+asset+'.glb.gz');assert.equal(m.id,id);
  assert.equal(m.formation,undefined);assert.equal(m.mapSize,mapSize);assert.equal(m.previewSize,previewSize);
  assert.ok(canReuseShipModel(h,HULL_PROFILES));verifyAsset(m);
  const sheet=showcaseSheet(m);assert.equal(sheet.kind,'hull');assert.equal(sheet.id,id);assert.equal(sheet.url,h.scsImage);
  assert.equal(SHOWCASE_MODELS.filter(x=>x.id===id).length,1);
  assert.deepEqual(await verifyActivation(IMPORTED_SHIP_SOURCES.find(x=>x.id===id)),[]);
 }
 assert.equal(hullModel('vorlon-light-cruiser-v2-2e-sf').url,'/models/ships/vorlon-light-cruiser.glb.gz');
 const id='vorlon-strike-cruiser-v1-2e-wa',closed={public_state:{libraryId:id,damage:{}}},open={public_state:{libraryId:id,damage:{vorlonPetalsOpen:true}}};
 const a=tacticalHullModel(closed),b=tacticalHullModel(open);
 assert.equal(a.url,fighter.url);assert.equal(b.url,'/models/ships/vorlon-heavy-fighter-open.glb.gz');verifyAsset(b);
 assert.equal(b.id,id);assert.equal(b.formation,undefined);assert.equal(b.mapSize,a.mapSize);
 assert.notEqual(tacticalHullModelKey(closed),tacticalHullModelKey(open));assert.equal(fighter.formation.length,6);
});

test('viewer-only petal toggle uses the matching asset and retains the original sheet, size and formation',()=>{
 const ids=['vorlon-transport-v2-2e-sf','vorlon-battle-destroyer-v2-2e-sf','vorlon-destroyer-escort-v2-2e-sf','vorlon-scout-v2-2e-sf','vorlon-light-carrier-v2-2e-sf','vorlon-heavy-destroyer-v1-2e-wa','vorlon-strike-cruiser-v1-2e-wa','vorlon-heavy-fighter'];
 assert.ok(!SHOWCASE_MODELS.some(m=>m.id==='vorlon-transport-open'||m.id==='vorlon-battle-destroyer-open'||m.id==='vorlon-heavy-fighter-open'));
 for(const id of ids){
  const closed=SHOWCASE_MODELS.find(m=>m.id===id);assert.ok(closed,id);
  const opened=showcaseOpenPetalModel(closed);assert.ok(opened,id);
  assert.equal(opened.url,closed.url.replace('.glb.gz','-open.glb.gz'),id);verifyAsset(opened);
  assert.equal(opened.petalPose,'open');assert.equal(closed.petalPose,undefined);
  assert.deepEqual({...opened,url:closed.url,petalPose:undefined},{...closed,petalPose:undefined});
  assert.deepEqual(showcaseSheet(opened),showcaseSheet(closed));assert.deepEqual(showcaseFormation(opened),showcaseFormation(closed));
 }
 for(const id of ['vorlon-light-cruiser-v2-2e-sf','vorlon-heavy-cruiser-v2-2e-sf','vorlon-dreadnought-v2-2e-sf','vorlon-planet-killer-v2-2e-sf','attack-cruiser-rc2'])assert.equal(showcaseOpenPetalModel(SHOWCASE_MODELS.find(m=>m.id===id)),null,id);
 assert.equal(showcaseOpenPetalModel(undefined),null);
});

test('dedicated Assault Fighter poses are independent, centred, source-linked and share a corrected heading',()=>{
 const id='vorlon-assault-fighter-v2-2e-sf2',data=fighterFlightData(id),m=fighterModel(id),heavy=fighterModel('vorlon-heavy-fighter-v2-2e-sf');
 assert.equal(data.modelDeferred,false);assert.equal(data.fighterCount,1);assert.equal(data.combatPoints,295);assert.equal(data.weapon.guns,2);
 assert.notEqual(m.url,heavy.url);assert.notEqual(m.id,heavy.id);assert.equal(m.visualSizeCategory,'superheavyFighter');assert.equal(m.mapSize,2.275);assert.equal(m.previewSize,4.55);assert.deepEqual(m.mapRotation,[0,Math.PI,0]);assert.deepEqual(m.previewRotation,m.mapRotation);assert.deepEqual(m.formation,[[0,0]]);assert.deepEqual(fighterDisplayPosition(m,1),[0,0,0,0,0]);assert.equal(fighterDisplayPosition(m,2),null);assert.deepEqual(showcaseFormation(m),[[0,0,0,0,0]]);
 assert.equal(heavy.mapSize,1.75);assert.equal(heavy.formation.length,6);assert.equal(showcaseSheet(m).id,id);assert.equal(showcaseSheet(m).url,data.scsImage);assert.equal(SHOWCASE_MODELS.filter(x=>x.id===m.id).length,1);assert.ok(!SHOWCASE_MODELS.some(x=>x.id==='vorlon-assault-fighter-open'));
 const hashes=['024e15238c0e3d8ed95c8f504241322fe2d3a1ec8627f8dafa08314ee03b6c6d','ad1bd5ff78d2d53f42471edf4e9cd921df4b76742b1e10e93d183a8cc5fdbe4b'];
 for(const open of [false,true]){const flight={flightType:id,vorlonPetalsOpen:open},pose=tacticalFighterModel(flight);assert.equal(pose.url,'/models/ships/vorlon-assault-fighter'+(open?'-open':'')+'.glb.gz');assert.equal(pose.id,m.id);assert.equal(pose.mapSize,m.mapSize);assert.deepEqual(pose.mapRotation,m.mapRotation);assert.equal(tacticalFighterModelKey(flight),id+(open?':petals-open':''));verifyAsset(pose);assert.equal(registry.imports[pose.url].inputSha256,hashes[Number(open)]);const raw=gunzipSync(readFileSync(new URL('../public'+pose.url,import.meta.url))),g=JSON.parse(raw.toString('utf8',20,20+raw.readUInt32LE(12)));assert.equal(g.nodes.filter(n=>/^(Port|Starboard) Light Discharge Gun housing$/.test(n.name)).length,2);assert.ok(g.images.every(i=>Number.isInteger(i.bufferView)&&!i.uri));}
 const preview=showcaseOpenPetalModel(m);assert.equal(preview.mapSize,m.mapSize);assert.deepEqual(preview.previewRotation,m.previewRotation);assert.equal(showcaseSheet(preview).id,id);
});

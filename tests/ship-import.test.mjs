import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareShip} from '../scripts/import-ship.mjs';
import {canReuseShipModel} from '../shared/ship-assets.mjs';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {BUILTIN_SHIP_CATALOG} from '../shared/ship-catalog.mjs';
function fixture(){
 const s=structuredClone(HULL_PROFILES.find(h=>h.id.includes('primus')));
 return {...s,id:'test-import-ship',name:'Test Import',selectable:false,automaticCombatReady:false,weapons:s.weapons.map(w=>({id:w.id,mounts:w.mounts})),scsImage:'/images/test-import-v1-schematic.svg',modelUrl:'/models/ships/test-import.glb.gz',modelFormat:'glb-gzip'};
}
test('valid import uses catalogue weapons and remains disabled',()=>{
 const s=prepareShip(fixture());
 assert.equal(s.selectable,false);
 assert.equal(s.automaticCombatReady,false);
 assert.equal(s.verification.sourceReviewed,false);
 assert.equal(s.weapons[0].powerRequired,6);
});
test('import rejects duplicate IDs, unsupported weapons and premature activation',()=>{
 assert.throws(()=>prepareShip({...fixture(),id:HULL_PROFILES[0].id}),/Duplicate/);
 assert.throws(()=>prepareShip({...fixture(),selectable:true}),/disabled/);
 assert.throws(()=>prepareShip({...fixture(),weapons:[{id:'unknown',mounts:1}]}),/Unsupported/);
 assert.throws(()=>prepareShip({...fixture(),scsImage:'/images/../bad.svg'}),/schematic/);
});
test('runtime and fleet catalogue IDs stay aligned',()=>{
 assert.deepEqual(HULL_PROFILES.map(h=>h.id),BUILTIN_SHIP_CATALOG.map(h=>h.id));
});

test('source-backed imports may reuse only their matching existing prepared hull model',()=>{
 const h={...fixture(),id:'minbari-letann-v2-2e-sf2',faction:'Minbari',modelUrl:'/models/ships/minbari-letann-textured.glb.gz',reuseModel:true};
 assert.equal(prepareShip(h,[]).selectable,false);
 assert.throws(()=>prepareShip({...h,id:'minbari-tigara-v2-2e-sf'},[]),/registered model/);
 assert.throws(()=>prepareShip({...h,faction:'Centauri Republic'},[]),/registered model/);
 assert.throws(()=>prepareShip({...h,id:'minbari-nial-v3-2e-sf',modelUrl:'/models/fighters/minbari-nial-textured.glb.gz'},[]),/registered model/);
});

test('registered model reuse cannot bypass faction or family restrictions',()=>{
 const h={...fixture(),id:'minbari-letann-v2-2e-sf2',faction:'Minbari',modelUrl:'/models/ships/minbari-letann-textured.glb.gz',reuseModel:true};
 const owner={id:'minbari-letann-v1-2e-sf',faction:'Minbari',modelUrl:h.modelUrl,modelFormat:'glb-gzip'};
 for(const id of ['minbari-letann-vinvalid','minbari-letann-v0-2e-sf','minbari-letann-v2fake','minbari-tigara-v2-2e-sf']){
  assert.throws(()=>prepareShip({...h,id},[owner]),/registered model/,id);
 }
 assert.throws(()=>prepareShip({...h,faction:'Centauri Republic'},[owner]),/registered model/);
 assert.equal(prepareShip(h,[owner]).selectable,false);
 const variant={...h,id:'minbari-test-variant-v2-2e-sf',variantOf:owner.id};
 assert.equal(canReuseShipModel(variant,[owner]),true);
 assert.equal(canReuseShipModel({...variant,faction:'Centauri Republic'},[owner]),false);
 assert.equal(canReuseShipModel({...variant,modelFormat:'stl'},[owner]),false);
 assert.equal(canReuseShipModel({...variant,variantOf:'missing'},[owner]),false);
 assert.equal(canReuseShipModel({...variant,variantOf:undefined,historicalRefitOf:owner.id},[owner]),true);
});

test('3D model is optional for a complete source bundle',()=>{
 const h=fixture();delete h.modelUrl;delete h.modelFormat;delete h.modelConfig;
 assert.equal(prepareShip(h,[]).modelUrl,undefined);
 assert.equal(prepareShip({...h,modelDeferred:true},[]).modelDeferred,true);
});

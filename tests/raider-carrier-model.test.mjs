import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {Matrix4,Mesh,Scene} from 'three';
import {mountDeck} from '../src/raider-carrier-deck.mjs';
import imports from '../shared/model-imports.json' with {type:'json'};

const url='/models/ships/raider-strike-carrier.glb.gz';
const packed=readFileSync(new URL('../public'+url,import.meta.url));
const raw=gunzipSync(packed);
const gltf=JSON.parse(raw.toString('utf8',20,20+raw.readUInt32LE(12)));
const docks=gltf.nodes.filter(n=>n.name?.startsWith('Dock_')).sort((a,b)=>a.extras.berth-b.extras.berth);
function setup(){
 const scene=new Scene(),template=new Mesh();
 template.name='RaiderTemplate';
 scene.add(template);
 for(const d of docks){
  const node=new Scene();
  node.name=d.name;
  node.userData=d.extras;
  node.position.fromArray(d.translation);
  node.quaternion.fromArray(d.rotation);
  node.scale.fromArray(d.scale);
  scene.add(node);
 }
 const deck=mountDeck(scene);
 assert.equal(deck.batch.geometry,template.geometry);
 assert.equal(deck.batch.material,template.material);
 return {deck,scene};
}
const complement=()=>[6,6,6,3,3].map((count,i)=>({
 id:'flight'+i,flightType:'raider-delta-v-v2-2e-rpp',hangarBayId:'rail_'+(i+1),status:'aboard',
 fighters:Array.from({length:count},(_,j)=>({slot:j+1}))
}));

test('carrier import has 24 unique external berths and shares one fighter batch',()=>{
 assert.equal(createHash('sha256').update(packed).digest('hex'),imports.imports[url].sourceSha256);
 assert.equal(raw.readUInt32LE(8),raw.length);
 assert.equal(docks.length,24);
 assert.deepEqual(docks.map(d=>d.extras.damageBoxId).sort(),complement().flatMap(f=>f.fighters.map(x=>f.hangarBayId+':'+x.slot)).sort());
 assert.ok(docks.every(d=>d.mesh===undefined));
 const {deck,scene}=setup();
 deck.preview();
 assert.equal(deck.batch.count,24);
 const m=new Matrix4();
 docks.forEach((d,i)=>{
  deck.batch.getMatrixAt(i,m);
  const node=scene.getObjectByName(d.name);
  node.updateMatrix();
  assert.ok(m.elements.every((v,j)=>Math.abs(v-node.matrix.elements[j])<1e-5));
 });
 deck.dispose();
 assert.equal(deck.batch.parent,null);
});

test('three full flights and two half flights launch in four waves and return',()=>{
 const {deck}=setup(),flights=complement();
 deck.sync(flights,0);
 assert.equal(deck.active,false);
 for(let i=0;i<4;i++){
  const start=i*2;
  for(const f of flights.slice(i,i===3?5:i+1))f.status='deployed';
  deck.sync(flights,start);
  assert.equal(deck.active,true);
  deck.tick(start+.3);
  assert.equal(deck.batch.count,24-i*6);
  deck.sync([...flights].reverse(),start+.5);
  deck.tick(start+1);
  assert.equal(deck.batch.count,18-i*6);
  assert.equal(deck.active,false);
 }
 flights[0].fighters[2].destroyed=true;
 flights[0].status='aboard';
 deck.sync(flights,9);
 assert.ok(deck.active);
 deck.tick(10);
 assert.equal(deck.batch.count,5);
 deck.sync([],11);
 assert.equal(deck.batch.count,0);
 assert.equal(deck.active,false);
 deck.dispose();
});

test('mixed Raider inventory, instant mode, hidden flights and independent carriers',()=>{
 const a=setup().deck,b=setup().deck,f=complement();
 f[0].flightType='raider-double-v-v1-2e-rpp';
 f[1].flightType='raider-delta-v-beam-v2-2e-rpp';
 f[2].flightType='unknown';
 f[3].fighters[0].droppedOut=true;
 a.sync(f,0);
 b.sync([],0);
 assert.equal(a.batch.count,12+6+2+3);
 f[0].status='deployed';
 a.sync(f,1,'instant');
 assert.equal(a.batch.count,11);
 assert.equal(a.active,false);
 assert.equal(b.batch.count,0);
 a.dispose();b.dispose();
});

test('reloading partial inventory is immediate and unassigned survivors stay in place',()=>{
 const {deck}=setup(),flights=complement();
 for(const f of flights)delete f.hangarBayId;
 deck.sync(flights,0);
 const positions=deck.batch.instanceMatrix.array.slice(6*16,24*16);
 flights[0].status='deployed';
 deck.sync(flights,1);
 assert.ok(deck.active);
 deck.tick(2);
 assert.deepEqual(deck.batch.instanceMatrix.array.slice(0,18*16),positions);
 const other=setup().deck;
 other.sync(flights,3);
 assert.equal(other.active,false);
 assert.equal(other.batch.count,18);
 other.dispose();deck.dispose();
});

test('model selection and the tactical map use the same Raider carrier and existing SCS',async()=>{
 const {SHOWCASE_MODELS,tacticalHullModel,FIGHTER_MODELS}=await import('../shared/ship-assets.mjs');
 const {showcaseSheet}=await import('../shared/showcase-sheets.mjs');
 const id='raider-strike-carrier-v3-2e-sf';
 const matches=SHOWCASE_MODELS.filter(m=>m.url===url);
 assert.equal(matches.length,1);
 const [model]=matches;
 assert.equal(model.id,id);
 assert.equal(model.faction,'Raiders');
 assert.equal(showcaseSheet(model).id,id);
 const map=tacticalHullModel({public_state:{libraryId:id}});
 assert.equal(map.url,url);
 assert.equal(map.deckFighter.url,FIGHTER_MODELS['raider-delta-v-v2-2e-rpp'].url);
 assert.deepEqual(map.mapRotation,model.previewRotation);
});

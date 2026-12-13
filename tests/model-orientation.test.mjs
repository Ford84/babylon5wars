import test from 'node:test';
import assert from 'node:assert/strict';
import {hullModel,SHOWCASE_MODELS,FIGHTER_MODELS,SMALL_CRAFT_ASSETS,modelYawCorrection,tacticalModelYaw} from '../shared/ship-assets.mjs';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {facingYawRadians} from '../shared/ship-facing.mjs';
import {visualSizeFor} from '../shared/visual-size-catalogue.mjs';
const reversed=['centauri-accelerator-primus-v1-2e-s5','centauri-accelerator-primus-v1-2e-s5-2206','centauri-emperors-transport-v2-2e-sf','centauri-primus-maximus-v2-2e-v4','centauri-vorchan-v3-2e-sf','centauri-vorchar-v2-2e-sf','centauri-primus-v3-2e-sf','centauri-primus-varla-prido','centauri-covran-v2-2e-sf','centauri-secundus-v2-2e-sf','centauri-demos-v3-2e-sf','centauri-darmoti-v2-2e-sf','civilian-passenger-liner-v1-2e-rpp'];
const reversedVorlon=['vorlon-battle-destroyer-v2-2e-sf','vorlon-destroyer-escort-v2-2e-sf','vorlon-dreadnought-v2-2e-sf','vorlon-heavy-carrier-v2-2e-sf','vorlon-heavy-cruiser-v2-2e-sf','vorlon-heavy-destroyer-v1-2e-wa','vorlon-light-carrier-v2-2e-sf','vorlon-light-cruiser-v2-2e-sf','vorlon-planet-killer-v2-2e-sf','vorlon-scout-v2-2e-sf','vorlon-strike-cruiser-v1-2e-wa','vorlon-transport-v2-2e-sf'];
// Three registered Shadow hulls share the reviewed reversed Scout/Destroyer asset.
reversed.push(...reversedVorlon,'shadow-destroyer-v2-2e-sf','shadow-scout-v2-2e-sf','shadow-strike-destroyer-v4-2e-v4');
const reversedSmallCraft=new Set(['/models/ships/vorlon-heavy-fighter.glb.gz','/models/ships/vorlon-assault-fighter.glb.gz','/models/shuttle/centauri-scion-breaching-pod.glb.gz','/models/ships/earth-alliance-breaching-pod.glb.gz','/models/ships/narn-breaching-pod.glb.gz']);
const whiteStars=['minbari-black-star-ii-v1-2e-g','minbari-white-star-command-v2-2e-sf','minbari-white-star-scout-v15-r1','minbari-white-star-v3-2e-sf'];
test('only affected model assets, including shared Primus/Secundus, get a half-turn correction',()=>{
 assert.deepEqual(HULL_PROFILES.filter(h=>modelYawCorrection(hullModel(h.id))===Math.PI).map(h=>h.id).sort(),reversed.slice().sort());
 for(const h of HULL_PROFILES)for(let facing=0;facing<6;facing++){
  const expected=whiteStars.includes(h.id)?-Math.PI/2:reversed.includes(h.id)?Math.PI:0;
  assert.equal(tacticalModelYaw(facing,hullModel(h.id)),facingYawRadians(facing)+expected);
  assert.equal(tacticalModelYaw(facing,null),facingYawRadians(facing));
 }
 for(const m of [...Object.values(FIGHTER_MODELS),...Object.values(SMALL_CRAFT_ASSETS)])assert.equal(modelYawCorrection(m),reversedSmallCraft.has(m.url)?Math.PI:0);
});
test('showcase shares the same correction for every affected source asset',()=>{
 for(const id of reversed){
  const asset=hullModel(id),matches=SHOWCASE_MODELS.filter(m=>m.url===asset.url);assert.ok(matches.length>0,id);
  for(const m of matches)assert.equal(modelYawCorrection(m),Math.PI);
 }
 for(const url of ['/models/ships/shadow-scout-destroyer.glb.gz','/models/ships/vorlon-heavy-fighter-open.glb.gz','/models/ships/vorlon-assault-fighter-open.glb.gz','/models/ships/vorlon-transport-open.glb.gz','/models/ships/vorlon-battle-destroyer-open.glb.gz'])assert.equal(modelYawCorrection({url}),Math.PI);
 assert.equal(modelYawCorrection({url:'/models/vorchan.glb'}),0);
 assert.equal(modelYawCorrection({format:'token',token:'primus'}),0);
});

test('2K White Star negative-X nose aligns to canonical negative-Z in all six facings and all aliases',()=>{
 for(const id of whiteStars){
  const asset=hullModel(id);assert.equal(asset.url,'/models/ships/minbari-white-star-textured.glb.gz');const approvedSize=visualSizeFor(HULL_PROFILES.find(h=>h.id===id),{lookup:parentId=>HULL_PROFILES.find(h=>h.id===parentId)});assert.ok(approvedSize&&!approvedSize.provisional,id);assert.equal(asset.mapSize,approvedSize.mapSize,id);assert.equal(asset.previewSize,approvedSize.previewSize,id);
  assert.equal(modelYawCorrection(asset),-Math.PI/2);
  for(let f=0;f<6;f++){
   const yaw=tacticalModelYaw(f,asset),canonical=facingYawRadians(f);
   // Source nose (-1,0,0), rotated about Y.
   assert.ok(Math.abs(-Math.cos(yaw)+Math.sin(canonical))<1e-12);
   assert.ok(Math.abs(Math.sin(yaw)+Math.cos(canonical))<1e-12);
  }
  for(const m of SHOWCASE_MODELS.filter(m=>m.url===asset.url))assert.equal(modelYawCorrection(m),-Math.PI/2);
 }
});

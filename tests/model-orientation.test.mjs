import test from 'node:test';
import assert from 'node:assert/strict';
import {hullModel,SHOWCASE_MODELS,FIGHTER_MODELS,SMALL_CRAFT_ASSETS,modelYawCorrection,tacticalModelYaw} from '../shared/ship-assets.mjs';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {facingYawRadians} from '../shared/ship-facing.mjs';
const reversed=['centauri-accelerator-primus-v1-2e-s5','centauri-accelerator-primus-v1-2e-s5-2206','centauri-emperors-transport-v2-2e-sf','centauri-primus-maximus-v2-2e-v4','minbari-white-star-command-v2-2e-sf','minbari-white-star-scout-v15-r1','minbari-white-star-v3-2e-sf','centauri-vorchan-v3-2e-sf','centauri-vorchar-v2-2e-sf','centauri-primus-v3-2e-sf','centauri-primus-varla-prido','centauri-covran-v2-2e-sf','centauri-secundus-v2-2e-sf','centauri-demos-v3-2e-sf','centauri-darmoti-v2-2e-sf','civilian-passenger-liner-v1-2e-rpp'];
test('only affected model assets, including shared Primus/Secundus, get a half-turn correction',()=>{
 assert.deepEqual(HULL_PROFILES.filter(h=>modelYawCorrection(hullModel(h.id))===Math.PI).map(h=>h.id).sort(),reversed.slice().sort());
 for(const h of HULL_PROFILES)for(let facing=0;facing<6;facing++){
  const expected=reversed.includes(h.id)?Math.PI:0;
  assert.equal(tacticalModelYaw(facing,hullModel(h.id)),facingYawRadians(facing)+expected);
  assert.equal(tacticalModelYaw(facing,null),facingYawRadians(facing));
 }
 for(const m of [...Object.values(FIGHTER_MODELS),...Object.values(SMALL_CRAFT_ASSETS)])assert.equal(modelYawCorrection(m),0);
});
test('showcase shares the same correction for every affected source asset',()=>{
 for(const id of reversed){
  const asset=hullModel(id),matches=SHOWCASE_MODELS.filter(m=>m.url===asset.url);assert.ok(matches.length>0,id);
  for(const m of matches)assert.equal(modelYawCorrection(m),Math.PI);
 }
 assert.equal(modelYawCorrection({url:'/models/vorchan.glb'}),0);
 assert.equal(modelYawCorrection({format:'token',token:'primus'}),0);
});

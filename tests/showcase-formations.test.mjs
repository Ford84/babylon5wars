import test from 'node:test';
import assert from 'node:assert/strict';
import {SHOWCASE_MODELS,hullModel,fighterModel,showcaseFormation} from '../shared/ship-assets.mjs';
import {showcaseSheet} from '../shared/showcase-sheets.mjs';
import {rammingVisualPercent} from '../shared/visual-size-catalogue.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {isLightCombatVessel} from '../shared/reactor-survival.mjs';
import {fighterFlightData} from '../shared/fighter-catalog.mjs';
test('public model viewer groups small craft across factions without altering individual visual scale',()=>{
 for(const m of SHOWCASE_MODELS){
  const count=isLightCombatVessel(hullProfile(m.id)??m)?4:(['fighter','superheavyFighter'].includes(m.visualSizeCategory)&&m.formation?.length!==1)||(m.visualSizeCategory==='shuttle'&&/breaching-pod|^scion$/.test(m.id))?6:m.visualSizeCategory==='shuttle'?3:1;
  const positions=showcaseFormation(m);
  assert.equal(positions.length,count,m.id);
  assert.equal(new Set(positions.map(JSON.stringify)).size,count,m.id);
  assert.ok(positions.flat().every(Number.isFinite),m.id);
  if(m.visualSizeCategory==='fighter')assert.ok(new Set(positions.map(p=>p[1])).size>=5,m.id+' should occupy varied heights');
 }
 for(const id of ['scion','minbari-breaching-pod','earth-breaching-pod','narn-breaching-pod','shadow-fighter'])assert.equal(showcaseFormation(SHOWCASE_MODELS.find(m=>m.id===id)).length,6,id);
 for(const id of ['larisi','minbari-flyer'])assert.equal(showcaseFormation(SHOWCASE_MODELS.find(m=>m.id===id)).length,3,id);
});
test('Omega hull and registered variants share model only, each keeps its own sheet',()=>{
 const ids=['earth-omega-v3-2e-sf','earth-omega-pulse-v2-2e-sf','earth-omega-command-destroyer-v2-2e-sf'];
 for(const id of ids){
  const m=hullModel(id),v=SHOWCASE_MODELS.find(x=>x.id===id);
  assert.equal(m.url,'/models/ships/earth-omega.glb.gz');
  const percent=rammingVisualPercent(hullProfile(id).rammingFactor);assert.ok(percent>0,id);assert.equal(m.visualSizeSource,'ramming-factor',id);assert.equal(m.previewSize,35*percent/100,id);assert.equal(m.mapSize,17.5*percent/100,id);assert.equal(v.previewSize,m.previewSize,id);assert.equal(v.mapSize,m.mapSize,id);assert.equal(showcaseFormation(m).length,1);
  assert.equal(v.url,m.url);assert.equal(showcaseSheet(v).url,hullProfile(id).scsImage);
 }
 assert.equal(new Set(ids.map(id=>showcaseSheet(hullModel(id)).url)).size,3);
 assert.ok(!SHOWCASE_MODELS.some(m=>m.id==='earth-omega'));
});
test('Aurora, Gamma and Badger use their own original fighter cards and shared or distinct models',()=>{
 const ids=['earth-starfury-v3-2e-sf','earth-starfury-gamma-v1-2e-sf2','earth-badger-v2-2e-sf'];
 const [a,g,b]=ids.map(fighterModel);assert.equal(a.url,g.url);assert.notEqual(a.url,b.url);
 for(const id of ids){
  const m=fighterModel(id),v=SHOWCASE_MODELS.filter(x=>x.id===m.id);
  assert.equal(v.length,1);assert.equal(showcaseFormation(v[0]).length,6);
  assert.equal(showcaseSheet(v[0]).id,id);assert.equal(showcaseSheet(v[0]).url,fighterFlightData(id).scsImage);
 }
 for(const id of ['earth-tiger-starfury-v2-2e-sf2','earth-nova-starfury-v2-2e-sf2','earth-thunderbolt-v3-2e-sf'])assert.equal(fighterModel(id).format,'token');
});

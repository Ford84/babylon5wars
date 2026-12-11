import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {tacticalAsset,chooseDetailFocus,projectedModelPixels} from '../shared/tactical-models.mjs';
import {TACTICAL_VARIANTS} from '../shared/tactical-variant-manifest.mjs';
import {SHOWCASE_MODELS,hullModel} from '../shared/ship-assets.mjs';
test('focus detail uses separate enter and exit thresholds and changes target immediately',()=>{
 const choose=(focusId,previousId,projectedPixels)=>chooseDetailFocus({focusId,previousId,projectedPixels});
 assert.equal(choose('a',null,47),null);assert.equal(choose('a',null,48),'a');
 assert.equal(choose('a','a',40),'a');assert.equal(choose('a','a',35),null);
 assert.equal(choose('b','a',40),null);assert.equal(choose('b','a',50),'b');
 assert.equal(choose(null,'a',100),null);assert.equal(choose('a','a',NaN),null);
});
test('variant resolver changes only asset URL, not model identity, scale or facing',()=>{
 const original={id:'a',url:'/models/a.glb.gz',format:'glb-gzip',mapRotation:[0,1,0],mapSize:14};
 const reduced=tacticalAsset(original,{[original.url]:{url:'/models/tactical/a.glb.gz'}});
 assert.deepEqual(reduced,{...original,url:'/models/tactical/a.glb.gz',sourceUrl:original.url});
 assert.equal(tacticalAsset(original,{}),original);
 assert.equal(tacticalAsset({...original,format:'stl'},{}).format,'stl');
});
test('promoted model fingerprints match current files and showcase stays original',()=>{
 const hash=url=>createHash('sha256').update(readFileSync(new URL('../public'+url,import.meta.url))).digest('hex');
 for(const [source,v] of Object.entries(TACTICAL_VARIANTS)){
  assert.equal(v.url,source.replace('/models/','/models/tactical/'));
  assert.equal(hash(source),v.sourceSha256);assert.equal(hash(v.url),v.candidateSha256);
  assert.ok(v.candidateTriangles<v.originalTriangles);
 }
 assert.ok(SHOWCASE_MODELS.every(m=>!m.url?.includes('/tactical/')));
 assert.equal(hullModel('minbari-white-star-v3-2e-sf').url,'/models/ships/minbari-white-star-textured.glb.gz');
});

test('orthographic projection uses full camera vertical span and upgrades a small patrol hull at close focus',()=>{
 assert.equal(projectedModelPixels(3.5,720,50),50.4);
 assert.equal(projectedModelPixels(3.5,720,600),4.2);
 assert.equal(projectedModelPixels(3.5,720,0),0);
 assert.equal(chooseDetailFocus({focusId:'white-star',previousId:null,projectedPixels:projectedModelPixels(3.5,720,50)}),'white-star');
 assert.equal(chooseDetailFocus({focusId:'white-star',previousId:'white-star',projectedPixels:projectedModelPixels(3.5,720,600)}),null);
});

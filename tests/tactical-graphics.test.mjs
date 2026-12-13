import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveGraphics,GRAPHICS_PROFILES,graphicsPixelRatio,capPlanetQuality,visualSample,visualBatches,visualBounds,terrainAnimationActive} from '../src/tactical-graphics.mjs';
test('automatic settings recognise iPad desktop mode and modest memory',()=>{
 assert.equal(resolveGraphics('auto',{platform:'MacIntel',maxTouchPoints:5}),'performance');
 assert.equal(resolveGraphics('auto',{deviceMemory:4}),'performance');
 assert.equal(resolveGraphics('auto',{userAgent:'Android'}),'balanced');
 assert.equal(resolveGraphics('auto',{}),'high');
 assert.equal(resolveGraphics('high',{platform:'MacIntel',maxTouchPoints:5}),'high');
});
test('pixel and texture budgets hold at retina fullscreen dimensions',()=>{
 const p=GRAPHICS_PROFILES.performance,r=graphicsPixelRatio(p,2732,2048,2);
 assert.ok(r*r*2732*2048<=p.pixelBudget+1);assert.equal(capPlanetQuality('ultra',p),'standard');
 assert.equal(capPlanetQuality('ultra',GRAPHICS_PROFILES.balanced),'high');
});
test('sampling covers the whole input and spatial batches retain all entries',()=>{
 const tracks=Array.from({length:100},(_,i)=>({x:i*10,z:0}));
 const sample=visualSample(tracks,.25);assert.equal(sample.length,25);assert.ok(sample.at(-1).x>950);
 const groups=visualBatches({tracks},['tracks']);assert.ok(groups.length>1);assert.equal(groups.flatMap(g=>g.tracks).length,100);
 assert.deepEqual(visualBounds([{start:[0,0,0],end:[10,0,0]}],0),{min:[0,0,0],max:[10,0,0]});
});
test('distant and offscreen terrain sleeps; hysteresis stabilises animation',()=>{
 assert.equal(terrainAnimationActive({hexPixels:39}),false);
 assert.equal(terrainAnimationActive({hexPixels:100}),true);
 assert.equal(terrainAnimationActive({hexPixels:90,wasActive:true}),true);
 assert.equal(terrainAnimationActive({hexPixels:80,wasActive:true}),false);
 assert.equal(terrainAnimationActive({hexPixels:300,visible:false}),false);
});

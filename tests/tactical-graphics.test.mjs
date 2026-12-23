import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveGraphics,GRAPHICS_PROFILES,graphicsPixelRatio,readGraphics,saveGraphics,GRAPHICS_KEY,visualSample,visualBatches,visualBounds,terrainAnimationActive} from '../src/tactical-graphics.mjs';
test('automatic settings recognise iPad desktop mode and modest memory',()=>{
 assert.equal(resolveGraphics('auto',{platform:'MacIntel',maxTouchPoints:5}),'performance');
 assert.equal(resolveGraphics('auto',{deviceMemory:4}),'performance');
 assert.equal(resolveGraphics('auto',{userAgent:'Android'}),'balanced');
 assert.equal(resolveGraphics('auto',{}),'high');
 assert.equal(resolveGraphics('high',{platform:'MacIntel',maxTouchPoints:5}),'high');
});
test('pixel and texture budgets hold at retina fullscreen dimensions',()=>{
 const p=GRAPHICS_PROFILES.performance,r=graphicsPixelRatio(p,2732,2048,2);
 assert.ok(r*r*2732*2048<=p.pixelBudget+1);assert.equal(p.planet,'standard');
 assert.equal(GRAPHICS_PROFILES.balanced.planet,'high');assert.equal(GRAPHICS_PROFILES.high.planet,'ultra');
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

import {PLANET_MODELS,planetModelChoices} from '../shared/terrain-models.mjs';
test('only the tactical preference chooses the planet asset tier, ignoring old planet quality storage',()=>{
 const values=new Map([['b5w_planet_quality','standard']]),storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};
 assert.equal(readGraphics(storage),'auto');
 for(const [setting,earth,theia] of [['performance',1,1],['balanced',2,2],['high',8,4]]){
  saveGraphics(storage,setting);
  const tier=GRAPHICS_PROFILES[resolveGraphics(readGraphics(storage),{})].planet;
  assert.equal(planetModelChoices(PLANET_MODELS['planet-continental'],tier)[0].resolution,earth);
  assert.equal(planetModelChoices(PLANET_MODELS['planet-frozen'],tier)[0].resolution,theia);
 }
 assert.equal(values.get(GRAPHICS_KEY),'high');assert.equal(values.get('b5w_planet_quality'),'standard');
 assert.equal(GRAPHICS_PROFILES[resolveGraphics('auto',{platform:'MacIntel',maxTouchPoints:5})].planet,'standard');
 assert.equal(GRAPHICS_PROFILES[resolveGraphics('auto',{})].planet,'ultra');
});

import {tacticalContextGuard} from '../src/tactical-graphics.mjs';
test('context loss stops draws and notifies fallback once',()=>{
 const reasons=[];let prevented=0,lost=false;
 const guard=tacticalContextGuard(reason=>reasons.push(reason)),context={isContextLost:()=>lost};
 const event={preventDefault:()=>prevented++,statusMessage:'GPU reset'};
 assert.equal(guard.canRender(context),true);
 lost=true;assert.equal(guard.canRender(context),false);
 guard.lose(event);guard.lose(event);
 lost=false;assert.equal(guard.canRender(context),false);
 assert.deepEqual(reasons,['GPU reset']);assert.equal(prevented,2);
});
test('intentional renderer retirement never triggers battle fallback',()=>{
 const guard=tacticalContextGuard(()=>assert.fail('retired renderer notified fallback'));
 guard.retire();guard.lose({preventDefault(){}});
 assert.equal(guard.canRender({isContextLost:()=>false}),false);
});

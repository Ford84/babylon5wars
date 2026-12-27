import test from 'node:test';
import assert from 'node:assert/strict';
import {createGraphicsDiagnostics} from '../src/graphics-diagnostics.mjs';
test('graphics samples and failures survive renderer teardown and reload',()=>{
 let saved,now=0;const storage={getItem:()=>saved,setItem:(_,v)=>saved=v};
 const d=createGraphicsDiagnostics(storage,()=>now);
 d.opened({profile:'performance'});now=1000;d.frame({textures:7});d.failed('context lost');d.closed();
 const restored=createGraphicsDiagnostics(storage,()=>now).snapshot();
 assert.equal(restored.activeTacticalRenderers,0);assert.equal(restored.contextLosses,1);assert.equal(restored.textures,7);assert.equal(restored.lastError,'context lost');assert.equal(restored.profile,'performance');
});
test('storage denial and initialisation failure do not break diagnostics',()=>{
 const d=createGraphicsDiagnostics({getItem(){throw Error()},setItem(){throw Error()}});
 d.failed('unavailable',true);assert.equal(d.snapshot().initialisationFailures,1);assert.equal(d.snapshot().contextLosses,0);
});

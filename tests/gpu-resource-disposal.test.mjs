import test from 'node:test';
import assert from 'node:assert/strict';
import {disposeModelResources} from '../src/model-lease-cache.mjs';
test('shared direct and uniform textures disposed once with final asset',()=>{let textures=0,materials=0,geometries=0;const t={isTexture:true,dispose(){textures++;}},u={isTexture:true,dispose(){textures++;}},m={map:t,uniforms:{a:{value:t},b:{value:[u,t]}},dispose(){materials++;}},g={dispose(){geometries++;}};const node={geometry:g,material:m};disposeModelResources({traverse(fn){fn(node);fn(node);}});assert.deepEqual([textures,materials,geometries],[2,1,1]);});

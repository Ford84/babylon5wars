import test from 'node:test';
import assert from 'node:assert/strict';
import {readGraphicsCapabilities} from '../src/graphics-capabilities.mjs';
test('reads existing context limits and compressed texture support',()=>{const gl={MAX_TEXTURE_SIZE:1,MAX_VIEWPORT_DIMS:2,getParameter:n=>n===1?8192:n===2?new Int32Array([8192,8192]):null,getSupportedExtensions:()=>['WEBGL_compressed_texture_astc','OTHER']};const r=readGraphicsCapabilities(gl,{maxTouchPoints:5});assert.equal(r.maxTextureSize,8192);assert.deepEqual(r.maxViewportDims,[8192,8192]);assert.deepEqual(r.compressedTextureExtensions,['WEBGL_compressed_texture_astc']);assert.equal(r.deviceMemory,null);});

import test from 'node:test';
import assert from 'node:assert/strict';
import {framebufferPixelRatio} from '../src/tactical-graphics.mjs';
test('device framebuffer and asymmetric viewport limits cap requested ratio',()=>{const gl={MAX_RENDERBUFFER_SIZE:1,MAX_VIEWPORT_DIMS:2,getParameter:k=>k===1?4096:new Int32Array([2048,4096])};assert.equal(framebufferPixelRatio(2,1600,1200,gl),1.28);assert.equal(framebufferPixelRatio(1,1600,1200,gl),1);assert.equal(framebufferPixelRatio(2,1000,3000,gl),4096/3000);});
test('unavailable limits preserve existing profile',()=>{assert.equal(framebufferPixelRatio(1.5,1000,1000,{getParameter(){throw Error('unavailable');}}),1.5);});

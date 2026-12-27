import test from 'node:test';
import assert from 'node:assert/strict';
import {imageDimensions,rgbaMipBytes} from '../scripts/audit-graphics-memory.mjs';
test('PNG dimensions and complete mip chain',()=>{const b=Buffer.alloc(24);Buffer.from([137,80,78,71,13,10,26,10]).copy(b);b.writeUInt32BE(4,16);b.writeUInt32BE(2,20);assert.deepEqual(imageDimensions(b),{width:4,height:2,format:'png'});assert.equal(rgbaMipBytes(4,2),44);assert.equal(imageDimensions(Buffer.alloc(8)),null);});

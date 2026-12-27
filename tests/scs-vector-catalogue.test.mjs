import test from 'node:test';
import assert from 'node:assert/strict';
import {listVectors,placeVector} from '../scripts/scs-vectors/index.mjs';

test('original catalogue retains 44 source-backed vectors',()=>{
 const vectors=listVectors();
 assert.equal(vectors.length,44);
 for(const {id,boxes} of vectors){
  const original=placeVector(id,{boxCount:boxes});
  const shifted=placeVector(id,{dx:12,dy:-4,boxCount:boxes});
  assert.equal(original.boxes.length,boxes);
  assert.equal(shifted.boxes.length,boxes);
  assert.deepEqual(Object.keys(shifted.bounds),Object.keys(original.bounds));
  assert.throws(()=>placeVector(id,{boxCount:boxes+1}),RangeError);
 }
});
test('source catalogue rejects invalid placement',()=>{
 assert.throws(()=>placeVector('missing'),RangeError);
 assert.throws(()=>placeVector(listVectors()[0].id,{dx:NaN}),TypeError);
});

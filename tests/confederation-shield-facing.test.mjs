import test from 'node:test';
import assert from 'node:assert/strict';
import {regenerativeFacing,regenerativeFacingChoices} from '../shared/regenerative-combat.mjs';
test('regenerative bearings require a choice only at equal-facing boundaries',()=>{
 for(const [angle,choices] of [[45,['forward','starboard']],[135,['starboard','aft']],[225,['aft','port']],[315,['port','forward']]]){
  assert.deepEqual(regenerativeFacingChoices(angle),choices);
  assert.deepEqual(regenerativeFacingChoices(angle-1e-10),choices);
  assert.throws(()=>regenerativeFacing(angle),/defender choice/);
  for(const choice of choices)assert.equal(regenerativeFacing(angle,choice),choice);
  assert.throws(()=>regenerativeFacing(angle,'invalid'),/defender choice/);
 }
 assert.equal(regenerativeFacing(-1),'forward');
 assert.equal(regenerativeFacing(46),'starboard');
 assert.throws(()=>regenerativeFacing(undefined),/bearing/);
});

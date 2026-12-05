import test from 'node:test';
import assert from 'node:assert/strict';
import {BUILTIN_SHIP_CATALOG} from '../shared/ship-catalog.mjs';
import {assertHullAcceptance} from './helpers/hull-acceptance.mjs';
const playable=BUILTIN_SHIP_CATALOG.filter(h=>h.selectable&&h.automaticCombatReady);
test('Playable hull acceptance inventory is nonempty',()=>assert.ok(playable.length>0));
for(const h of playable)test('Hull acceptance: '+h.id,()=>assertHullAcceptance(h));

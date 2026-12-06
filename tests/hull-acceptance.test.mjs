import test from 'node:test';
import assert from 'node:assert/strict';
import {BUILTIN_SHIP_CATALOG} from '../shared/ship-catalog.mjs';
import {assertHullAcceptance} from './helpers/hull-acceptance.mjs';
const playable=BUILTIN_SHIP_CATALOG.filter(h=>h.selectable&&h.automaticCombatReady);
test('Playable hull acceptance inventory is nonempty',()=>assert.ok(playable.length>0));
for(const h of playable)test('Hull acceptance: '+h.id,()=>assertHullAcceptance(h));

// Exercise staged hulls before allowing public fleet selection.
const stagedMinbariIds=["minbari-ashinta-v2-2e-sf","minbari-grey-sharlin-v2-2e-sf","minbari-neshatan-v2-2e-sf","minbari-rolentha-v2-2e-sf2","minbari-sharaal-v2-2e-sf","minbari-tigarin-v4-2e-v4","minbari-tradana-v1-2e-s3","minbari-trolata-v4-2e-v4"];
stagedMinbariIds.push(...["minbari-esharan-v2-2e-sf","minbari-retlata-v2-2e-sf2","minbari-rogata-v2-2e-sf","minbari-shargoti-v2-2e-sf","minbari-torotha-v2-2e-sf","minbari-troligan-v2-2e-sf"]);
stagedMinbariIds.push("minbari-shaveen-v1-2e-rpp","minbari-shaveen-police-leader-v3-2e-v4","minbari-rolatha-v1-2e-rp2");
for(const id of stagedMinbariIds.filter(id=>!playable.some(h=>h.id===id)))test('New Minbari hull acceptance: '+id,()=>{
 const h=BUILTIN_SHIP_CATALOG.find(x=>x.id===id);assert.ok(h,'Imported candidate must remain registered');assertHullAcceptance(h);
});

if(process.env.ACCEPTANCE_HULL_ID)test('Requested staged hull structural acceptance: '+process.env.ACCEPTANCE_HULL_ID,()=>{const h=BUILTIN_SHIP_CATALOG.find(x=>x.id===process.env.ACCEPTANCE_HULL_ID);assert.ok(h,'Unknown requested hull');assertHullAcceptance(h);});

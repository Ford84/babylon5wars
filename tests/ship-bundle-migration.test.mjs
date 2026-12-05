import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {reconcileArchive,bundleDifferences,verifySerializedRoundTrip} from '../scripts/audit-ship-bundles.mjs';
import {validateShipSchema} from '../scripts/ship-import-schema.mjs';
const directory=new URL('../ship-imports/',import.meta.url);
test('25 historical ship archives are preserved and their versioned counterparts match the existing runtime record exactly',async()=>{
 let migrated=0;
 for(const e of await readdir(directory,{withFileTypes:true})){
  if(!e.isDirectory())continue;
  let original;try{original=JSON.parse(await readFile(new URL(e.name+'/ship.source.v1.json',directory),'utf8'));}catch(error){if(error.code==='ENOENT')continue;throw error;}
  const current=JSON.parse(await readFile(new URL(e.name+'/ship.json',directory),'utf8'));
  const runtime=HULL_PROFILES.find(h=>h.id===current.id);assert.ok(runtime,e.name);
  const {candidate}=reconcileArchive(original,runtime);
  assert.equal(current.schemaVersion,2,e.name);
  assert.deepEqual(current,candidate,e.name+' migration');
  assert.deepEqual(bundleDifferences(current,runtime),[],e.name+' runtime drift');
  assert.equal(validateShipSchema(current).valid,true,e.name+' schema');
  assert.equal(await verifySerializedRoundTrip(current),true,e.name+' round trip');
  assert.equal(current.selectable,false);assert.equal(current.automaticCombatReady,false);
  migrated++;
 }
 assert.equal(migrated,25);
});

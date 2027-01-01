import {EXPECTED_PLAYABLE_IDS} from '../shared/ship-activation-registry.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {IMPORTED_SHIP_MODULE_PATHS,IMPORTED_SHIP_SOURCES,IMPORTED_SHIPS} from '../shared/imported-ships.mjs';
import {planImportedShipModules,serializeImportedShipIndex} from '../shared/imported-ship-serialization.mjs';
import {appendImportedShips} from '../scripts/write-imported-ships.mjs';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {BUILTIN_SHIP_CATALOG} from '../shared/ship-catalog.mjs';
const fixtureSCS=()=>({sections:['aft'],systems:[{
 id:'engine',kind:'engine',section:'aft',armour:1,verified:true,boxes:1,rows:[1],
 damageBoxes:[{id:'engine:1',rect:[1,2,3,4]}]
}]});
test('generated index preserves source order, unique IDs and weapon installations',async()=>{
 assert.equal(await readFile(new URL('../shared/imported-ships.mjs',import.meta.url),'utf8'),serializeImportedShipIndex(IMPORTED_SHIP_MODULE_PATHS));
 assert.equal(new Set(IMPORTED_SHIP_SOURCES.map(h=>h.id)).size,IMPORTED_SHIP_SOURCES.length);
 assert.deepEqual(IMPORTED_SHIPS.map(h=>h.id),IMPORTED_SHIP_SOURCES.map(h=>h.id));
 for(const h of IMPORTED_SHIP_SOURCES)for(const w of h.weapons)assert.deepEqual(Object.keys(w).sort(),w.technologyOrigin?['id','mounts','technologyOrigin']:['id','mounts']);
 assert.deepEqual(HULL_PROFILES.map(h=>h.id),BUILTIN_SHIP_CATALOG.map(h=>h.id));
 assert.deepEqual(BUILTIN_SHIP_CATALOG.filter(h=>h.selectable&&h.automaticCombatReady).map(h=>h.id).sort(),EXPECTED_PLAYABLE_IDS);
});
test('append creates only new data and geometry modules and preserves historical family',async()=>{
 const root=await mkdtemp(join(tmpdir(),'b5w-import-'));
 try{
  const shared=join(root,'shared');await mkdir(shared);
  const index=join(shared,'imported-ships.mjs'),paths=['./ships/centauri/kendari-ventrus.mjs'];
  await writeFile(index,serializeImportedShipIndex(paths));
  const fixture={id:'test-new-hull',weapons:[{id:'test',mounts:2,powerRequired:42}],scs:fixtureSCS()};
  const plan=planImportedShipModules(paths,[fixture]);
  await appendImportedShips(root,[fixture],{paths});
  assert.equal(await readFile(index,'utf8'),plan.index);
  for(const file of plan.files)assert.equal(await readFile(join(shared,file.path),'utf8'),file.content);
  assert.deepEqual(plan.paths.slice(0,paths.length),paths);
  await assert.rejects(appendImportedShips(root,[fixture],{paths:plan.paths}),/duplicate/i);
  assert.equal(await readFile(index,'utf8'),plan.index);
  assert.throws(()=>planImportedShipModules(paths,[{...fixture,id:'../bad'}]),/Invalid/);
 }finally{await rm(root,{recursive:true,force:true});}
});

test('explicit weapon technology origin survives imported module serialization and runtime expansion',()=>{
 const fixture={id:'test-origin',weapons:[{id:'light-molecular-slicer-beam',mounts:1,technologyOrigin:'first-one',powerRequired:10}],scs:fixtureSCS()};
 const plan=planImportedShipModules([], [fixture]);
 assert.match(plan.files[0].content,/"technologyOrigin":"first-one"/);
 assert.match(plan.index,/shipWeapon\(w.id,w.mounts,w.technologyOrigin\?/);
 assert.doesNotMatch(plan.files[0].content,/powerRequired/);
});

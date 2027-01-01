import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,symlink,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname,join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {encodeCompactSCS} from '../shared/compact-scs-encoding.mjs';
import {expandCompactHull,compactSheetExpanded} from '../shared/compact-scs.mjs';
import {componentType} from '../shared/scs-type-definitions.mjs';
import {componentTypeIds,resolveComponentType} from '../shared/scs-component-types.mjs';
import {createBattleDamageTracks} from '../shared/battle-scs-instance.mjs';
import {serializeImportedShipRecord} from '../shared/imported-ship-serialization.mjs';

function fixture(){
 return {id:'test-ship',weapons:[{id:'flak-cannon',mounts:1}],scs:{sections:['aft'],source:'test',
  systems:[
   {id:'engine-1',kind:'engine',section:'aft',armour:2,verified:true,boxes:3,rows:[2,1],
    damageBoxes:[{id:'e1',rect:[10,20,16,26]},{id:'e2',rect:[16,20,22,26]},
      {id:'e3',rect:[13,26,19,32],note:'source'}]},
   {id:'gun-1',kind:'weapon',weaponCardId:'flak-cannon',section:'aft',armour:1,verified:true,
    boxes:2,rows:[2],mountNumber:1,damageBoxes:[{id:'g1',rect:[30,40,35,45]},
     {id:'g2',rect:[36,41,42,47]}]}
  ]}};
}

test('all declared catalogue links resolve for import',()=>{
 for(const id of componentTypeIds()){
  const {definition,artwork,criticalProfile,weaponRecord}=resolveComponentType(id);
  assert.ok(criticalProfile,id);
  if(definition.artworkId)assert.ok(artwork,id);
  if(definition.weaponRecordId)assert.ok(weaponRecord,id);
 }
});

test('source systems encode through the shared catalogue without losing source data',()=>{
 const source=fixture(),before=structuredClone(source),encoded=encodeCompactSCS(source.scs);
 assert.deepEqual(source,before);
 assert.equal(encoded.compactSystems[0].typeId,'engine');
 assert.equal(encoded.compactSystems[1].typeId,'weapon:flak-cannon');
 assert.ok(encoded.compactSystems[1].grid.rects);
 assert.deepEqual(expandCompactHull({scs:encoded}).scs,source.scs);
 assert.strictEqual(componentType('engine'),componentType('engine'));
});

test('unknown types, inconsistent grids and duplicate damage IDs fail before registration',()=>{
 const unknown=fixture();unknown.scs.systems[0].kind='unregistered';
 assert.throws(()=>encodeCompactSCS(unknown.scs),/Unregistered component type/);
 const bad=fixture();bad.scs.systems[0].boxes=7;
 assert.throws(()=>encodeCompactSCS(bad.scs),/Invalid source damage grid/);
 const duplicate=fixture();duplicate.scs.systems[1].damageBoxes[0].id='e1';
 assert.throws(()=>encodeCompactSCS(duplicate.scs),/Duplicate/);
 const weapon=fixture();weapon.scs.systems[1].weaponCardId='missing';
 assert.throws(()=>encodeCompactSCS(weapon.scs),/Unregistered component type/);
});

test('registered module expands to the reviewed source and battles have independent tracks',async()=>{
 const root=await mkdtemp(join(tmpdir(),'scs-import-'));
 try{
  await mkdir(join(root,'shared'),{recursive:true});
  await symlink(resolve('shared/compact-scs.mjs'),join(root,'shared/compact-scs.mjs'));
  const source=fixture(),plan=serializeImportedShipRecord(source);
  assert.match(plan.files[1].content,/compactSystems/);
  for(const file of plan.files){
   const dest=join(root,'shared',file.path);
   await mkdir(dirname(dest),{recursive:true});await writeFile(dest,file.content);
  }
  const hull=(await import(pathToFileURL(join(root,'shared',plan.path)).href)).default;
  assert.equal(compactSheetExpanded(hull.scs),false);
  const first=createBattleDamageTracks(hull),second=createBattleDamageTracks(hull);
  first['engine-1'].marked=2;
  assert.equal(second['engine-1'].marked,0);
  assert.equal(compactSheetExpanded(hull.scs),false);
  assert.deepEqual(hull.scs,source.scs);
 }finally{await rm(root,{recursive:true,force:true});}
});

test('JavaScript imports and the historical Python encoder agree on expansion',()=>{
 const source=fixture();
 const python=JSON.parse(execFileSync('python3',['-c',
  "import sys,json;sys.path.insert(0,'scripts/scs-catalogue');import compact_scs as c;print(json.dumps(c.expand_record(c.compact_record(json.load(sys.stdin)))))"],
  {input:JSON.stringify(source),encoding:'utf8'}));
 assert.deepEqual(python,source);
 assert.deepEqual(expandCompactHull({scs:encodeCompactSCS(source.scs)}).scs,python.scs);
});

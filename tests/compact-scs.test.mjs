import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import battlewagon from '../shared/ships/raider/raider-battlewagon-v3-2e-sf-scs.mjs';
import {compactGridCells,expandCompactSystem,expandCompactSystems,expandCompactHull} from '../shared/compact-scs.mjs';

const item={id:'engine-a',typeId:'engine',section:'aft',armour:4,
  grid:{origin:[150,300],rows:[3,2],size:[6,6],gap:[0,1]}};

test('compact grids produce centred rows and stable damage IDs',()=>{
  const system=expandCompactSystem(item);
  assert.equal(system.kind,'engine');
  assert.equal(system.boxes,5);
  assert.deepEqual(system.damageBoxes[3],{id:'engine-a:4',rect:[153,307,159,313]});
});
test('explicit source rectangles and IDs survive expansion',()=>{
  assert.deepEqual(compactGridCells('x',{rows:[2],ids:['a','b'],rects:[[1,2,4,5],[7,3,11,8]]}),
    [{id:'a',rect:[1,2,4,5]},{id:'b',rect:[7,3,11,8]}]);
});
test('invalid or duplicate metadata is rejected',()=>{
  assert.throws(()=>expandCompactSystems([item,item]),/Duplicate/);
  assert.throws(()=>expandCompactSystem({...item,typeId:'missing'}),/Unknown/);
  assert.throws(()=>compactGridCells('x',{rows:[1],origin:[0,0],ids:null}),/IDs/);
  assert.throws(()=>expandCompactHull({scs:{systems:[],compactSystems:[item]}}),/Choose/);
  assert.throws(()=>expandCompactSystem({...item,properties:{boxes:99}}),/properties/);
});
test('hull expansion preserves other sheet fields and weapon references',()=>{
  const hull={id:'test',scs:{sections:['aft'],compactSystems:[
    {...item,typeId:'weapon:flak-cannon'}]}};
  const expanded=expandCompactHull(hull);
  assert.deepEqual(expanded.scs.sections,['aft']);
  assert.equal(expanded.scs.systems[0].weaponCardId,'flak-cannon');
  assert.ok(hull.scs.compactSystems);
  assert.equal(expanded.scs.compactSystems,undefined);
});

test('Python encoding expands to the original Battlewagon systems in JavaScript',()=>{
  const encoded=JSON.parse(execFileSync('python3',['-c',
    "import sys,json;sys.path.insert(0,'scripts/scs-catalogue');import compact_scs as c;print(json.dumps(c.compact_record(json.load(sys.stdin))))"],
    {input:JSON.stringify({scs:expandCompactHull({scs:battlewagon}).scs}),encoding:'utf8'}));
  assert.deepEqual(expandCompactHull(encoded).scs,expandCompactHull({scs:battlewagon}).scs);
});

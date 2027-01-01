import test from 'node:test';
import assert from 'node:assert/strict';
import {compactGridCells,expandCompactSystem} from '../shared/compact-scs.mjs';

test('sparse cell properties survive expansion without sharing mutable objects',()=>{
 const grid={rows:[2],origin:[0,0],cellProperties:{'0':{value:2,polygon:[[0,0],[1,1]]}}};
 const cells=compactGridCells('engine',grid);
 assert.deepEqual(cells[0].polygon,[[0,0],[1,1]]);
 cells[0].polygon[0][0]=99;
 assert.equal(grid.cellProperties['0'].polygon[0][0],0);
 for(const props of [{'0':{id:'bad'}},{'2':{value:2}},{'01':{}},{'0':{rect:[]}}])
  assert.throws(()=>compactGridCells('engine',{...grid,cellProperties:props}),/properties/);
});

import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {expandCompactHull} from '../shared/compact-scs.mjs';

test('all migrated modules expand to the pinned original JavaScript records',async()=>{
 const manifest=JSON.parse(await readFile('docs/scs-sheet-migration/stage-5/manifest.json','utf8'));
 const stable=v=>Array.isArray(v)?v.map(stable):v&&typeof v==='object'?
  Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])])):v;
 for(const entry of manifest.modules){
  const scs=(await import(pathToFileURL(resolve(entry.path)).href)).default;
  assert.ok(Array.isArray(scs.systems),entry.path+" must retain the direct import contract");
  const expanded=expandCompactHull({scs}).scs;
  const hash=createHash('sha256').update(JSON.stringify(stable(expanded))).digest('hex');
  assert.equal(hash,entry.sourceJsSha256,entry.path);
 }
 for(const entry of manifest.inlineModules){
  const record=(await import(pathToFileURL(resolve(entry.path)).href)).default;
  const hash=createHash('sha256').update(JSON.stringify(stable(record))).digest('hex');
  assert.equal(hash,entry.sourceJsSha256,entry.path);
 }
});

import {applyPreservedPresentation,preservedSheetPaths} from '../shared/scs-sheet-presentations.mjs';
test('reviewed presentation transforms cells without mutating source data',()=>{
 const hull={id:'x',scsImage:'/images/original.svg',scs:{systems:[
  {id:'engine',damageBoxes:[{id:'engine:1',rect:[2,4,6,8],value:2}]}]},
  smallCraftDamageTracks:{shuttle:[{id:'s:1',rect:[0,0,4,4]}]}};
 const plan={original:hull.scsImage,sheet:'/images/new.svg',transform:{scale:.5,translate:[10,20]}};
 const result=applyPreservedPresentation(hull,plan);
 assert.deepEqual(result.scs.systems[0].damageBoxes[0],{id:'engine:1',rect:[11,22,13,24],value:2});
 assert.deepEqual(result.smallCraftDamageTracks.shuttle[0].rect,[10,20,12,22]);
 assert.deepEqual(hull.scs.systems[0].damageBoxes[0].rect,[2,4,6,8]);
 assert.equal(applyPreservedPresentation(result,plan),result);
 assert.ok(preservedSheetPaths.has('/images/raider-battlewagon-v4-schematic.svg'));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import approved from '../shared/scs-preserved-presentations.json' with {type:'json'};
import {hullProfile} from '../shared/hull-registry.mjs';
import {applyPreservedPresentation,withPreservedSheet,preservedSheetPaths,preservedPresentation,presentationRect} from '../shared/scs-sheet-presentations.mjs';
import {compactSheetExpanded,expandCompactHull,scsSystemDescriptors} from '../shared/compact-scs.mjs';
import {createBattleDamageTracks} from '../shared/battle-scs-instance.mjs';
const read=path=>JSON.parse(readFileSync(path,'utf8'));
const plans=read('docs/scs-sheet-migration/stage-5/sheet-plans.json').sheets;
const byId=new Map(plans.map(p=>[p.hullId,p]));
const round=n=>Math.round(n*1e6)/1e6;

test('presentation transforms remain lazy and reject stale revisions',()=>{
 const original=expandCompactHull({id:'fixture',dataRevision:1,scsImage:'/images/original.svg',scs:{
  sections:['aft'],compactSystems:[{id:'engine',typeId:'engine',section:'aft',armour:2,grid:{rows:[2],origin:[10,20]}}]
 }});
 const plan={original:original.scsImage,sheet:'/images/test.svg',dataRevision:1,transform:{scale:.5,translate:[30,40]}};
 assert.equal(applyPreservedPresentation(original,{...plan,dataRevision:2}),original);
 const shown=applyPreservedPresentation(original,plan);
 assert.equal(compactSheetExpanded(original.scs),false);
 assert.equal(compactSheetExpanded(shown.scs),false);
 assert.equal(scsSystemDescriptors(shown.scs),scsSystemDescriptors(original.scs));
 assert.deepEqual(createBattleDamageTracks(shown),createBattleDamageTracks(original));
 assert.equal(compactSheetExpanded(shown.scs),false);
 const cells=shown.scs.systems[0].damageBoxes;
 assert.equal(compactSheetExpanded(shown.scs),true);
 assert.deepEqual(cells[0].rect,original.scs.systems[0].damageBoxes[0].rect.map((v,i)=>round(v*.5+[30,40][i%2])));
 assert.equal(withPreservedSheet(shown),shown);
});

test('every released presentation preserves its registered systems and damage IDs',async()=>{
 for(const [id,plan] of Object.entries(approved.sheets)){
  const source=(await import(pathToFileURL(resolve(byId.get(id).hullModule)).href)).default;
  const hull=hullProfile(id);
  assert.ok(hull,id);
  assert.equal(hull.scsImage,plan.original,id+' source record changed');
  assert.equal(preservedPresentation(hull),plan,id+' was not activated');
  assert.ok(preservedSheetPaths.has(plan.sheet));
  assert.equal(hull.dataRevision,plan.dataRevision);
  assert.equal(hull.scs.systems.length,source.scs.systems.length);
  for(let i=0;i<source.scs.systems.length;i++){
   const before=source.scs.systems[i],after=hull.scs.systems[i];
   assert.equal(after.id,before.id,id);
   assert.equal(after.armour,before.armour,id);
   assert.equal(after.damageBoxes.length,before.damageBoxes.length,id);
   for(let j=0;j<before.damageBoxes.length;j++){
    const cell=before.damageBoxes[j];
    assert.equal(after.damageBoxes[j].id,cell.id,id);
    assert.deepEqual(after.damageBoxes[j].rect,cell.rect,id);
    assert.deepEqual(presentationRect(cell.rect,plan),cell.rect.map((v,k)=>round(v*plan.transform.scale+plan.transform.translate[k%2])),id);
   }
  }
 }
});

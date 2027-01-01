import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import historical from '../shared/scs-historical-presentations.json' with {type:'json'};
import approved from '../shared/scs-preserved-presentations.json' with {type:'json'};
import {preservedPresentation,applyPreservedPresentation,preservedSheetPaths} from '../shared/scs-sheet-presentations.mjs';

const read=p=>JSON.parse(readFileSync(p,'utf8'));
const sha=b=>createHash('sha256').update(b).digest('hex');
const audit=read('docs/scs-sheet-migration/stage-8/printed-label-audit.json').sheets;
const review=read('docs/scs-sheet-migration/stage-8/visual-review.json').sheets;
const plans=new Map(read('docs/scs-sheet-migration/stage-5/sheet-plans.json').sheets.map(p=>[p.hullId,p]));

test('historical source-label and deterministic release verification',()=>{
 execFileSync('python3',['-m','unittest','discover','-s','tests/scs-catalogue','-p','test_historical_presentations.py']);
 execFileSync('python3',['scripts/scs-catalogue/clean-historical-presentations.py','verify']);
});

test('historical releases have matching source, grid and visual evidence',()=>{
 for(const [id,plan] of Object.entries(historical.sheets)){
  const e=audit[id],v=review[id];
  assert.equal(approved.sheets[id],undefined);
  assert.equal(v.decision,'release');assert.equal(v.svgSha256,plan.svgSha256);
  assert.equal(e.svgSha256,plan.svgSha256);assert.equal(e.sourceRecordSha256,plan.sourceRecordSha256);
  assert.equal(sha(readFileSync('public'+plan.sheet)),plan.svgSha256);
  assert.equal(sha(readFileSync(plans.get(id).source)),e.sourceSha256);
  assert.equal(e.source.poor,0);assert.equal(e.migrated.poor,0);
  assert.ok(e.source.cells>0);assert.equal(e.source.cells,e.migrated.cells);
  assert.ok(preservedSheetPaths.has(plan.sheet));
 }
});

test('released historical presentations retain source geometry and reject stale revisions',async()=>{
 for(const [id,plan] of Object.entries(historical.sheets)){
  const source=(await import(pathToFileURL(resolve(plans.get(id).hullModule)).href)).default;
  assert.equal(preservedPresentation(source),plan);
  assert.equal(preservedPresentation({...source,dataRevision:source.dataRevision+1}),null);
  const shown=applyPreservedPresentation(source,plan);
  assert.equal(shown.scsImage,plan.sheet);
  for(let i=0;i<source.scs.systems.length;i++){
   const before=source.scs.systems[i],after=shown.scs.systems[i];
   assert.equal(after.id,before.id);assert.equal(after.armour,before.armour);
   assert.deepEqual(after.damageBoxes.map(c=>c.id),before.damageBoxes.map(c=>c.id));
  }
 }
 assert.equal(historical.sheets['narn-jadul-v2-2e-sf'],undefined);
 assert.equal(historical.sheets['centauri-worthus-v2-2e-wcr'],undefined);
});

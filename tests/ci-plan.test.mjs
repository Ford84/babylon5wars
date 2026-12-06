import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {GROUPS,FOCUSED_TESTS,planPaths,planRevision} from '../scripts/ci-plan.mjs';
import {BROWSER_SUITES} from '../scripts/ci-browser-suites.mjs';
test('conservative routes and explicit release fallback',()=>{
 assert.deepEqual(planPaths(['docs/testing-guide.md']).groups,[]);
 assert.equal(planPaths(['shared/ship-activations.json']).mode,'activation');
 assert.deepEqual(planPaths(['public/images/ship-live.svg']).groups,['ship-scs','ship-centauri','ship-minbari','small-craft','interface']);
 assert.ok(planPaths(['public/models/ships/ship.glb.gz']).groups.includes('performance'));
 assert.equal(planPaths(['src/ShowcaseSheet.jsx']).route,'card');
 assert.deepEqual(planPaths(['public/models/ships/new.glb.gz','shared/model-imports.json']).groups,['ship-scs']);
 assert.deepEqual(planPaths(['public/models/ships/new.glb.gz','shared/model-imports.json','shared/tactical-variant-manifest.mjs']).groups,['ship-scs','tactical','performance']);
 assert.deepEqual(planPaths(['public/models/ships/new.glb.gz','shared/model-imports.json','shared/hull-registry.mjs']).groups,GROUPS);
 for(const paths of [[],['shared/weapons/light-fusion-cannon.mjs'],['src/style.css'],['src/Map3D.jsx'],['public/models/ships/ship.glb.gz','shared/ship-assets.mjs'],['package-lock.json'],['worker/index.mjs'],['modules/starship-designer/core.mjs'],['.github/workflows/regression.yml'],['new/unknown'],['shared/ship-activations.json','src/ShowcaseSheet.jsx']]){
  assert.deepEqual(planPaths(paths).groups,GROUPS,JSON.stringify(paths));
  assert.equal(planPaths(paths).converter,true);
 }
 assert.deepEqual(planRevision('', 'push').groups,GROUPS);
 assert.deepEqual(planRevision('bad', 'pull_request').groups,GROUPS);
 assert.deepEqual(planPaths(['docs/testing-guide.md'],{forceFull:true}).groups,GROUPS);
 assert.deepEqual(planPaths(['docs/testing-guide.md'],{mode:'full',forceFull:true}).groups,GROUPS);
});
test('all distinct legacy browser cases are registered exactly once, with original period checks',()=>{
 assert.deepEqual(Object.keys(BROWSER_SUITES),GROUPS);
 const cases=Object.values(BROWSER_SUITES).flatMap(s=>s.cases);
 assert.equal(new Set(cases.map(c=>JSON.stringify([c.script,c.args]))).size,cases.length);
 assert.equal(new Set(cases.map(c=>c.id)).size,cases.length);
 assert.equal(cases.filter(c=>c.script==='stage2-browser-acceptance.mjs').length,23);
 for(const id of ["minbari-esharan-v2-2e-sf","minbari-retlata-v2-2e-sf2","minbari-rogata-v2-2e-sf","minbari-shargoti-v2-2e-sf","minbari-torotha-v2-2e-sf","minbari-troligan-v2-2e-sf"])assert.ok(BROWSER_SUITES['ship-minbari'].cases.some(c=>c.id===id&&c.args.includes('--ship='+id)),id+' missing independent browser case');
 for(const c of cases)assert.ok(existsSync(new URL('../scripts/'+c.script,import.meta.url)),c.script);
 for(const f of FOCUSED_TESTS)assert.ok(existsSync(new URL('../'+f,import.meta.url)),f);
 for(const [id,period] of [['centauri-accelerator-primus-v1-2e-s5','2090-2205'],['centauri-accelerator-primus-v1-2e-s5-2206','2206+'],['centauri-kendari-upgraded-v2-2e-sf2','2193-2195'],['centauri-kendari-upgraded-v2-2e-sf2-2196','2196+']])assert.ok(cases.some(c=>c.id===id&&c.args.includes('--period='+period)));
 for(const script of ['showcase-scs-browser','minbari-scs-browser','minbari-tactical-acceptance','small-craft-tactical-browser','tactical-lod-browser','stage3-fleet-performance','stage3-worker-performance','carrier-browser-acceptance','self-repair-browser-smoke','secundus-shuttle-browser-smoke','breaching-pod-browser-smoke','churio-browser-smoke','churio-boarding-browser-acceptance','white-star-browser-smoke','map-environment-browser-smoke','solo-circle-browser-smoke','lobby-preview-browser-smoke','hyperspace-current-browser-smoke'])assert.ok(cases.some(c=>c.script===script+'.mjs'),script);
});

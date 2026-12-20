import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {GROUPS,FOCUSED_TESTS,DESKTOP_SCOPES,planPaths,planRevision} from '../scripts/ci-plan.mjs';
import {BROWSER_SUITES} from '../scripts/ci-browser-suites.mjs';
test('ordinary ship imports use focused checks; manual full acceptance remains available',()=>{
 const fast=(paths,route,designer=false,options={})=>{const p=planPaths(paths,options);assert.equal(p.mode,'fast',JSON.stringify(paths));assert.equal(p.route,route);assert.equal(p.designer,designer);assert.equal(p.converter,false);assert.deepEqual(p.groups,[]);};
 fast(['docs/testing-guide.md'],'documentation');
 fast(['scripts/import-ship.mjs','tests/ci-plan.test.mjs'],'maintenance');
 fast(['scripts/replace-model.mjs','scripts/model-import-review.mjs','.github/workflows/regression.yml','shared/ship-assets.mjs','shared/ship-races.mjs','shared/model-imports.json','tests/model-replacement.test.mjs','package.json'],'model-import',false,{scriptOnlyPackage:true});
 fast(['public/models/ships/new.glb.gz','shared/model-imports.json','shared/tactical-variant-manifest.mjs'],'model-import');
 fast(['public/images/ship-live.svg'],'model-import');
 fast(['ship-imports/centurion/centauri-centurion-painted.glb.gz'],'model-import');
 fast(['src/style.css'],'presentation');
 fast(['modules/starship-designer/core.mjs'],'designer',true);
 fast(['tests/automated-api.test.mjs'],'test-maintenance');
 for(const p of ['ship-imports/example/ship.json','shared/ships/earth/example.mjs','shared/ship-activations.json','shared/ship-acceptance-evidence.json','shared/hull-registry.mjs']){
  const plan=planPaths([p,'scripts/import-ship.mjs']);assert.equal(plan.route,'ship-import');assert.equal(plan.mode,'fast');assert.deepEqual(plan.groups,[]);assert.equal(plan.converter,false);assert.equal(plan.designer,false);
 }
 for(const p of ['shared/weapons/light-fusion-cannon.mjs','worker/index.mjs','package-lock.json','new/unknown']){
  fast([p],'gameplay');
 }
 assert.deepEqual(planRevision('', 'push').groups,GROUPS);
 assert.deepEqual(planRevision('bad', 'pull_request').groups,GROUPS);
 assert.deepEqual(planPaths(['docs/testing-guide.md'],{forceFull:true}).groups,GROUPS);
});
test('all distinct legacy and new browser cases are registered exactly once, with original period checks',()=>{
 assert.deepEqual(Object.keys(BROWSER_SUITES),GROUPS);
 const cases=Object.values(BROWSER_SUITES).flatMap(s=>s.cases);
 assert.equal(new Set(cases.map(c=>JSON.stringify([c.script,c.args]))).size,cases.length);
 assert.equal(new Set(cases.map(c=>c.id)).size,cases.length);
 assert.equal(cases.filter(c=>c.script==='stage2-browser-acceptance.mjs').length,26);
 for(const id of ["minbari-esharan-v2-2e-sf","minbari-retlata-v2-2e-sf2","minbari-rogata-v2-2e-sf","minbari-shargoti-v2-2e-sf","minbari-torotha-v2-2e-sf","minbari-troligan-v2-2e-sf","minbari-shaveen-v1-2e-rpp","minbari-shaveen-police-leader-v3-2e-v4","minbari-rolatha-v1-2e-rp2"])assert.ok(BROWSER_SUITES['ship-minbari'].cases.some(c=>c.id===id&&c.args.includes('--ship='+id)),id+' missing independent browser case');
 for(const c of cases)assert.ok(existsSync(new URL('../scripts/'+c.script,import.meta.url)),c.script);
 for(const f of FOCUSED_TESTS)assert.ok(existsSync(new URL('../'+f,import.meta.url)),f);
 for(const [id,period] of [['centauri-accelerator-primus-v1-2e-s5','2090-2205'],['centauri-accelerator-primus-v1-2e-s5-2206','2206+'],['centauri-kendari-upgraded-v2-2e-sf2','2193-2195'],['centauri-kendari-upgraded-v2-2e-sf2-2196','2196+']])assert.ok(cases.some(c=>c.id===id&&c.args.includes('--period='+period)));
 for(const script of ['showcase-scs-browser','minbari-scs-browser','minbari-tactical-acceptance','small-craft-tactical-browser','tactical-lod-browser','stage3-fleet-performance','stage3-worker-performance','carrier-browser-acceptance','self-repair-browser-smoke','secundus-shuttle-browser-smoke','breaching-pod-browser-smoke','churio-browser-smoke','churio-boarding-browser-acceptance','white-star-browser-smoke','map-environment-browser-smoke','solo-circle-browser-smoke','lobby-preview-browser-smoke','hyperspace-current-browser-smoke'])assert.ok(cases.some(c=>c.script===script+'.mjs'),script);
});

test('capacitor architecture plus ship data uses the affected power and Vorlon checks, not full release verification',()=>{
 const p=planPaths(['shared/vorlon-power.mjs','shared/vorlon-combat-bridge.mjs','ship-imports/vorlon-stage2/battle-destroyer.draft.json']);assert.equal(p.mode,'fast');assert.equal(p.route,'ship-import');assert.ok(p.specialists.jobs.includes('vorlon'));assert.ok(p.domainPlan.tests.includes('tests/vorlon-power-stage2.test.mjs'));assert.ok(!p.designer);assert.ok(!p.converter);assert.ok(!p.groups.includes('ship-centauri'));
});

test('Planet-Cracker automatic acceptance is centrally scoped and original diagnostic remains manual',()=>{
 const workflow=readFileSync(new URL('../.github/workflows/planet-cracker-stage4.yml',import.meta.url),'utf8');
 assert.doesNotMatch(workflow,/^  pull_request:/m);
 assert.match(workflow,/workflow_dispatch:/);
 assert.match(workflow,/node scripts\/run-ci-browser\.mjs planet-cracker/);
 for(const path of ['shared/planet-cracker-beam.mjs','shared/planet-killer-state.mjs','shared/ships/vorlon/vorlon-planet-killer-v1.mjs','ship-imports/vorlon-planet-killer-v1/ship.json','src/PlanetCrackerSetup.jsx','src/ScenarioMapOverlay.jsx','scripts/planet-cracker-browser.mjs','.github/workflows/planet-cracker-stage4.yml']){
  const p=planPaths([path]);assert.ok(p.groups.includes('planet-cracker'),path);assert.ok(p.specialists.tests.includes('tests/planet-killer-stage5.test.mjs'),path);
 }
 for(const path of ['shared/weapon-effects.mjs','shared/visual-size-catalogue.mjs','src/Map3D.jsx','src/FleetSetup.jsx'])assert.ok(!planPaths([path]).groups.includes('planet-cracker'),path);
 for(const path of ['tests/planet-cracker-battle.test.mjs','tests/planet-killer-stage5.test.mjs']){const p=planPaths([path]);assert.deepEqual(p.groups,[]);assert.deepEqual(p.domainPlan.tests,[path]);}
 assert.equal(planPaths(['.github/workflows/planet-cracker-stage4.yml']).route,'maintenance');
});

test('specialist workflow retains both Stage 5 rules and authenticated browser jobs',()=>{
 const workflow=readFileSync(new URL('../.github/workflows/planet-cracker-stage4.yml',import.meta.url),'utf8');
 assert.match(workflow,/^  registered-rules:/m);
 assert.match(workflow,/node --test[^\n]*tests\/planet-killer-stage5\.test\.mjs/);
 assert.match(workflow,/^  scenario-browser:/m);
 assert.match(workflow,/node scripts\/run-ci-browser\.mjs planet-cracker/);
});

test('native desktop checks are scoped to the changed interaction domain',()=>{
 const scopes=paths=>planPaths(paths).desktopScopes;
 assert.deepEqual(scopes(['shared/ship-assets.mjs','tests/ship-assets.test.mjs']),[]);
 assert.deepEqual(scopes(['public/models/ships/example.glb.gz','shared/model-imports.json']),[]);
 assert.deepEqual(scopes(['src/Map3D.jsx']),['map']);
 assert.deepEqual(scopes(['src/ShowcaseSheet.jsx']),['dismissal']);
 assert.deepEqual(scopes(['src/viewer-wheel.mjs']),['showcase','map']);
 assert.deepEqual(scopes(['src/VorchanShowcase.jsx']),['dismissal','showcase']);
 assert.deepEqual(scopes(['src/style.css']),DESKTOP_SCOPES);
 assert.deepEqual(scopes(['shared/weapon-effects.mjs','docs/testing-guide.md']),[]);
 assert.deepEqual(scopes(['scripts/showcase-scs-desktop-browser.mjs']),DESKTOP_SCOPES);
 assert.deepEqual(planRevision('', 'workflow_dispatch').desktopScopes,DESKTOP_SCOPES);
 assert.deepEqual(planPaths(['package.json'],{scriptOnlyPackage:true}).desktopScopes,[]);
 const workflow=readFileSync(new URL('../.github/workflows/scs-desktop-dismiss.yml',import.meta.url),'utf8');
 assert.match(workflow,/workflow_call:/);
 assert.match(workflow,/workflow_dispatch:/);
 assert.doesNotMatch(workflow,/^  pull_request:/m);
 const gate=readFileSync(new URL('../.github/workflows/regression.yml',import.meta.url),'utf8');
 assert.match(gate,/DESKTOP_REQUIRED:/);
 assert.match(gate,/DESKTOP_RESULT:/);
 assert.match(gate,/\["CONVERTER","BROWSER","DESKTOP","DESIGNER"\]/);
});

 test('cross-engine Shadow consolidation uses relevant shared and Shadow rules, not full release checks',()=>{
 const p=planPaths(['shared/shadow-phasing.mjs','shared/vorchan-damage.mjs','shared/automated-battle.mjs','shared/fighter-catalog.mjs']);
 assert.equal(p.mode,'fast');assert.ok(p.specialists.jobs.includes('first-one-dimensional'));assert.ok(p.domainPlan.tests.includes('tests/shadow-phasing.test.mjs'));assert.ok(p.domainPlan.tests.includes('tests/guided-combat.test.mjs'));assert.ok(!p.converter);assert.ok(!p.designer);
 assert.equal(planPaths(['shared/shadow-phasing.mjs']).mode,'fast');
 });

test('campaign runtime selects complete existing merge gate, including interface and ordinary game suites',()=>{
 for(const path of ['shared/campaign-movement.mjs','worker/campaign-routes.mjs','src/CampaignScreen.jsx','migrations/20261214_tactical_campaigns.sql']){
  const p=planPaths([path]);assert.equal(p.mode,'full');assert.deepEqual(p.groups,GROUPS);assert.equal(p.designer,true);assert.deepEqual(p.desktopScopes,DESKTOP_SCOPES);assert.ok(p.groups.includes('interface'));
 }
});

test('every browser group downloading the frontend has a matching build and upload',()=>{
 const workflow=readFileSync(new URL('../.github/workflows/regression.yml',import.meta.url),'utf8');
 const build=workflow.match(/- name: Build candidate for scoped Worker browser tests\n\s+if: ([^\n]+)/)?.[1];
 const upload=workflow.match(/- uses: actions\/upload-artifact@v4\n\s+if: ([^\n]+)\n\s+with:\n\s+name: b5w-frontend/)?.[1];
 const download=workflow.match(/- name: Reuse build from the exact tested revision\n\s+if: ([^\n]+)/)?.[1];
 assert.ok(build&&upload&&download);
 const groups=[...download.matchAll(/"([^"]+)"/g)].map(m=>m[1]);
 assert.ok(groups.length);
 for(const group of groups){
  assert.ok(build.includes("'"+group+"'"),group+' must build the frontend in fast mode');
  assert.ok(upload.includes("'"+group+"'"),group+' must upload the frontend');
 }
});

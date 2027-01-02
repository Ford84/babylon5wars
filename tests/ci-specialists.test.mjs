import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {SPECIALISTS,SPECIALIST_JOBS,WORKFLOW_JOBS,MANUAL_ONLY_WORKFLOWS,specialistPlan} from '../scripts/ci-specialists.mjs';
import {planPaths,GROUPS} from '../scripts/ci-plan.mjs';
import {domainTestPlan} from '../scripts/ci-test-dependencies.mjs';
const workflow=name=>readFileSync(new URL('../.github/workflows/'+name+'.yml',import.meta.url),'utf8');
test('all specialist unit dependencies exist and all called workflows are gated',()=>{
 const gate=workflow('regression');
 assert.deepEqual(Object.keys(WORKFLOW_JOBS),SPECIALIST_JOBS);
 for(const s of SPECIALISTS){
  for(const n of s.tests)assert.ok(existsSync(new URL('../tests/'+n+'.test.mjs',import.meta.url)),n);
  if(s.group)assert.ok(GROUPS.includes(s.group),s.group);
 }
 for(const [id,name] of Object.entries(WORKFLOW_JOBS)){
  const w=workflow(name);
  assert.match(w,/workflow_call:/);
  assert.match(w,/workflow_dispatch:/);
  assert.doesNotMatch(w,/^  pull_request:/m);
  assert.ok(gate.includes('  specialist-'+id+':'));
  assert.ok(gate.includes('uses: ./.github/workflows/'+name+'.yml'));
  assert.ok(gate.includes("contains(fromJSON(needs.scope.outputs.specialists), '"+id+"')"));
 }
 assert.match(gate,/needs\["specialist-"\+id\]\.result/);
 assert.match(gate,/DESIGNER_REQUIRED:/);
 assert.match(gate,/uses: \.\/\.github\/workflows\/ship-designer-v1\.yml/);
 assert.doesNotMatch(workflow('ship-designer-v1'),/^  pull_request:/m);
 assert.doesNotMatch(workflow('ship-designer-v1'),/uses: \.\/\.github\/workflows\/ci-change-scope\.yml/);
 for(const name of MANUAL_ONLY_WORKFLOWS){
  assert.match(workflow(name),/workflow_dispatch:/,name);
  assert.doesNotMatch(workflow(name),/^  pull_request:/m,name);
 }
});
test('only changed specialist capabilities trigger automatic diagnostics',()=>{
 const p=(...paths)=>specialistPlan(paths);
 for(const path of ['shared/ship-assets.mjs','public/models/ships/example.glb.gz','shared/ship-activations.json','shared/ships/earth/example.mjs','src/FighterActions.jsx','worker/account-routes.mjs','docs/testing-guide.md']){
  assert.deepEqual(p(path).jobs,[],path);
  assert.deepEqual(p(path).groups,[],path);
 }
 assert.deepEqual(p('src/OperationsActions.jsx').jobs,['first-one-dimensional']);
 assert.deepEqual(p('shared/dimensional-battle-controller.mjs').jobs,['first-one-dimensional']);
 assert.ok(p('worker/dimensional-game.mjs').tests.includes('tests/dimensional-worker-persistence.test.mjs'));
 assert.match(workflow('first-one-dimensional-acceptance'),/if:.*!inputs\.consolidated/);
 assert.deepEqual(p('shared/chameleon-sensors.mjs').jobs,['css']);
 assert.deepEqual(p('shared/ships/centauri/centauri-lias-v2-2e-sf.mjs').jobs,['centauri']);
 assert.deepEqual(p('shared/vorlon-ship-petals.mjs').jobs,['vorlon']);
 assert.deepEqual(p('src/ScsArtwork.jsx').jobs,['positioned-text']);
 for(const path of ['src/ShadowFighterSheet.jsx','public/images/shadow-medium-fighter-v2-2e-sf-live.svg','public/images/shadow-medium-fighter-v2-2e-sf-v1-schematic.svg','fighter-imports/shadow-medium-fighter-v2-2e-sf/source-artwork.svg'])assert.ok(p(path).jobs.includes('positioned-text'),path);
 assert.deepEqual(p('public/images/secundus-live.svg').jobs,['secundus']);
 assert.deepEqual(p('worker/index.mjs').jobs,['worker-parity']);
 assert.deepEqual(p('src/ktx2-support.js').jobs,['gpu-compression']);
 assert.deepEqual(p('src/ktx2-support.js').groups,['gpu-runtime']);
 assert.deepEqual(p('scripts/stage3-fleet-performance.mjs').groups,['fleet-comparison']);
 assert.deepEqual(p('shared/battle-ai-combat.mjs').groups,['ai']);
 assert.deepEqual(p('shared/planet-cracker-beam.mjs').groups,['planet-cracker']);
 assert.ok(p('worker/account-routes.mjs').tests.includes('tests/worker-ship-data-version.test.mjs'));
 assert.ok(p('shared/chameleon-sensors.mjs').tests.includes('tests/private-fleet.test.mjs'));
});
test('mixed specialist changes union tests and browser groups without duplicated work',()=>{
 const paths=['shared/chameleon-sensors.mjs','shared/vorlon-ship-petals.mjs','shared/battle-ai-combat.mjs','shared/planet-cracker-beam.mjs'];
 const p=planPaths(paths);
 assert.equal(p.mode,'fast');
 assert.deepEqual(p.groups,['ai','planet-cracker']);
 assert.deepEqual(p.specialists.jobs,['css','vorlon']);
 assert.equal(p.specialists.tests.length,new Set(p.specialists.tests).size);
 assert.deepEqual(p.specialists.tests,[...new Set(paths.flatMap(path=>specialistPlan([path]).tests))].sort());
});
test('full comparisons, native typography and extended AI diagnostics are preserved',()=>{
 const css=workflow('css-final-diagnostics');
 assert.match(css,/full-game:\n\s+if:.*!inputs\.consolidated/);
 assert.match(css,/main-baseline:\n\s+if:.*!inputs\.consolidated/);
 assert.match(css,/node scripts\/css-final-browser\.mjs/);
 assert.match(workflow('ai-integration'),/Extended seeded simulation matrix/);
 assert.match(workflow('ai-integration'),/Maximum fleet benchmark/);
 const parity=workflow('worker-route-parity');
 // Compare an independent checkout of the actual PR base, not an obsolete monolith.
 assert.match(parity,/BASE_SHA:.*github\.event\.pull_request\.base\.sha/);
 assert.match(parity,/git worktree add --detach "\$BASE_DIR" "\$BASE_SHA"/);
 assert.match(parity,/B5W_PARITY_BASE_WORKER="\$BASE_DIR\/worker\/index\.mjs" node --test tests\/worker-route-parity\.test\.mjs/);
 assert.match(parity,/trap 'git worktree remove --force "\$BASE_DIR"' EXIT/);
 assert.match(workflow('worker-route-parity'),/stage3-worker-performance\.mjs/);
 for(const path of ['public/images/shadow-cruiser-v2-2e-sf-live.svg','public/images/shadow-carrier-v2-2e-sf-v1-schematic.svg','ship-imports-pending/shadow-dreadnought-v2-2e-sf/source-artwork.svg','scripts/restore-shadow-capital-artwork.mjs','tests/fixtures/shadow-capital-artwork.jsx'])assert.ok(specialistPlan([path]).jobs.includes('positioned-text'),path);
 assert.match(workflow('scs-positioned-text'),/scs-positioned-text-browser\.mjs --chrome/);
 assert.match(workflow('scs-positioned-text'),/scs-positioned-text-browser\.mjs --webkit/);
 assert.match(workflow('secundus-original-artwork'),/--ship=centauri-secundus-v2-2e-sf --sheet-only/);
 const full=planPaths([],{forceFull:true});
 assert.ok(full.specialists.jobs.includes('css')&&full.specialists.jobs.includes('vorlon')&&full.specialists.jobs.includes('first-one-dimensional'));
 assert.ok(!full.specialists.jobs.includes('gpu-compression'));
 assert.ok(full.designer);
});

 test('Shadow mechanic edits select staged regression suites centrally',()=>{
 const plan=specialistPlan(['shared/shadow-phasing.mjs']);
 for(const name of 'shadow-diffusers shadow-fighter-bombs shadow-fighter-stage7-adapters shadow-outpost shadow-phased-weapons shadow-phasing shadow-primordial-adapters shadow-primordial shadow-slicer shadow-special-adapters shadow-special-scenarios shadow-stage1 shadow-stage6-weapons'.split(' '))assert.ok(plan.tests.includes('tests/'+name+'.test.mjs'),name);
 });

test('planet runtime and high asset changes select the focused browser group',()=>{
 for(const path of ['src/terrain-model-layer.js','src/model-loaders.js','src/Map3D.jsx','shared/terrain-models.mjs','public/models/terrain/high/manifest.json','scripts/animated-planets-browser.mjs','tests/fixtures/animated-planets.jsx'])assert.ok(specialistPlan([path]).groups.includes('animated-planets'),path);
 assert.deepEqual(specialistPlan(['shared/terrain-hazards.mjs']).groups,[]);
});

test('tactical craft runtime and browser acceptance select the existing tactical browser group; unit-only edits stay focused',()=>{
 for(const path of ['src/Map3D.jsx','src/map-unit-scene.mjs','scripts/small-craft-tactical-browser.mjs','tests/fixtures/small-craft-tactical.jsx','scripts/tactical-lod-browser.mjs','tests/fixtures/tactical-lod.jsx'])assert.ok(specialistPlan([path]).groups.includes('tactical'),path);
 const unit='tests/map-unit-scene.test.mjs';
 assert.deepEqual(specialistPlan([unit]).groups,[]);
 assert.deepEqual(domainTestPlan([unit]).tests,[unit]);
 const mixed=specialistPlan([unit,'src/map-unit-scene.mjs']);
 assert.ok(mixed.groups.includes('tactical'));
 assert.ok(mixed.tests.includes(unit));
});

test('integrated rendering benchmark runs through the existing tactical gate',()=>{
 for(const path of ['scripts/gpu-optimisation-benchmark.mjs','tests/fixtures/gpu-optimisation-benchmark.jsx','tests/fixtures/gpu-optimisation-benchmark.html'])assert.ok(specialistPlan([path]).groups.includes('tactical'),path);
});

test('unit-test maintenance does not schedule unrelated specialist browser jobs',()=>{for(const path of ['tests/shadow-patrol-source-acceptance.test.mjs','tests/planet-killer-stage5.test.mjs','tests/earth-sketchfab-materials.test.mjs']){const p=specialistPlan([path]);assert.deepEqual(p.jobs,[]);assert.deepEqual(p.groups,[]);assert.deepEqual(p.tests,[]);}});
test('blast rule changes include focused specialist coverage',()=>{
 const plan=specialistPlan(['shared/freedom-refit-weapon-rules.mjs']);
 for(const suite of ['blast-cannons','blast-ui-render','freedom-refit-weapon-rules','battle-ai-combat'])assert.ok(plan.tests.includes('tests/'+suite+'.test.mjs'));
});

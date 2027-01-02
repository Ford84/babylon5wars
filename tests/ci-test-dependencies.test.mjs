import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {DOMAIN_DEPENDENCIES,domainTestPlan,directImportPaths} from '../scripts/ci-test-dependencies.mjs';
import {planPaths} from '../scripts/ci-plan.mjs';
const files=(...names)=>names.map(n=>'tests/'+n+'.test.mjs').sort();
const modelRegistrationTests=['model-registry','model-replacement'];
test('hybrid shield and storm edits select the Constellation battle regression',()=>{
 for(const path of ['shared/confederation-rules.mjs','shared/burst-beam-resolution.mjs','shared/terrain-hazard-events.mjs'])
  assert.ok(domainTestPlan([path]).tests.includes('tests/confederation-constellation-battle.test.mjs'),path);
});
test('every explicitly mapped dependency names an existing test',()=>{
 for(const domain of DOMAIN_DEPENDENCIES)for(const path of files(...domain.tests))
  assert.ok(existsSync(new URL('../'+path,import.meta.url)),domain.domain+': '+path);
});
test('model, camera and artwork changes do not activate unrelated gameplay or dismissal',()=>{
 const asset=planPaths(['shared/ship-assets.mjs']);assert.deepEqual(asset.domainPlan.tests,files('ship-assets',...modelRegistrationTests));assert.deepEqual(asset.desktopScopes,[]);
 const geometry=planPaths(['src/showcase-model-geometry.js']);assert.deepEqual(geometry.domainPlan.tests,files('ship-assets','showcase-model-geometry'));assert.deepEqual(geometry.desktopScopes,[]);
 assert.deepEqual(planPaths(['src/showcase-camera.js']).desktopScopes,[]);
 assert.deepEqual(planPaths(['src/showcase-camera.js']).domainPlan.tests,[]);
 assert.deepEqual(planPaths(['src/ModelViewport.jsx']).desktopScopes,[]);
 assert.deepEqual(planPaths(['src/ShowcaseSheet.jsx']).desktopScopes,[]);
 // Registry edits validate model associations and sizes, not historical battle tests.
 assert.deepEqual(planPaths(['public/models/ships/example.glb.gz']).domainPlan.tests,[]);
 assert.deepEqual(planPaths(['public/models/ships/example.glb.gz','shared/model-imports.json']).domainPlan.tests,files(...modelRegistrationTests,'showcase-model-geometry','visual-size-catalogue'));
 assert.deepEqual(planPaths(['shared/weapon-effects.mjs']).domainPlan.tests,files('weapon-effects','terrain-meteor-strikes','terrain-hazards','guided-combat','battle-dice'));
});
test('Shadow hull imports and size catalogue changes require only the focused sizing regressions',()=>{
 const required=files('showcase-model-geometry','visual-size-catalogue');
 for(const path of ['shared/ships/shadow/example.mjs','shared/ships/shadows/example.mjs','shared/visual-size-catalogue.mjs','scripts/audit-visual-sizes.mjs']){
  assert.deepEqual(domainTestPlan([path]).tests,required,path);
 }
 assert.deepEqual(domainTestPlan(['shared/ships/earth/example.mjs']).tests,[]);
});
test('model registration and Shadow asset retirement do not schedule historical combat suites',()=>{
 assert.deepEqual(domainTestPlan(['scripts/model-import-review.mjs']).tests,files(...modelRegistrationTests));
 for(const name of ['patrol','battle','double'])assert.deepEqual(domainTestPlan(['public/models/ships/shadow-'+name+'-cruiser.glb.gz']).tests,files('shadow-model-integration-stage5','model-registry'));
 const map=domainTestPlan(['src/Map3D.jsx']).tests;
 for(const n of files('shadow-patrol-source-acceptance','shadow-stage13-corrections','model-replacement','model-registry'))assert.ok(!map.includes(n),n);
});
test('rules changes select targeted dependency tests even when test filenames differ',()=>{
 const p=path=>domainTestPlan([path]);
 const minefieldTests=['battle-minefield','specialist-warfare','centauri-phase9h-source','automated-battle','fighter-ew','fighter-support','operations-module-architecture','advanced-movement-integration'];
 assert.deepEqual(p('shared/battle-command-movement.mjs').tests,files('movement-rules','advanced-movement','guided-combat','battle-phase-registry','hyperspace-currents','movement-legal-options-audit','shadow-destroyer-movement','first-one-environment-completion','hyperspace-scenario-setup','map-environment','planet-killer-stage5','terrain-editor','terrain-hazards','terrain-models','terrain-stage3','terrain-meteor-strikes','battle-dice','weapon-effects',...minefieldTests,'dew-mine-research','mine-attack-lifecycle','battle-tractors','captured-pilot-battle','carrier-registration','combat-flyer-integration','hangar-bays','shared-weapon-coordination','tractor-beams','jump-power','vorchan-operations'));
 assert.deepEqual(p('shared/weapon-readiness.mjs').tests,files('tfs-system-monitor-cannon','confederation-power-loss','weapon-targeting','fire-orders','guided-combat','shadow-primordial-battle-cruiser-stage6','plasma-charge-cycle','weapon-resolution'));
 for(const path of ['shared/weapon-rate-of-fire.mjs','src/WeaponChargeStatus.jsx','src/weapon-charge-display.mjs']){
  assert.deepEqual(p(path).tests,files('plasma-charge-cycle','weapon-resolution','weapon-targeting'),path);
 }
 assert.deepEqual(p('shared/weapon-resolution.mjs').tests,files('tfs-system-monitor-cannon','confederation-power-loss','weapon-resolution','weapon-targeting','fire-orders','guided-combat','mass-driver-combat','mass-driver-integration'));
 assert.deepEqual(p('shared/terrain-hazards.mjs').tests,files('terrain-hazards','hyperspace-currents','map-environment','movement-rules','first-one-environment','first-one-environment-completion','advanced-defences','battle-scenarios','guided-combat','ballistic-integration','fighter-ew','advanced-movement-integration','terrain-editor','terrain-models','terrain-stage3','hyperspace-scenario-setup','planet-killer-stage5','terrain-meteor-strikes','battle-dice','weapon-effects'));
 assert.ok(p('shared/advanced-armour.mjs').tests.includes('tests/first-one-armour-completion.test.mjs'));
 assert.ok(p('shared/advanced-sensors.mjs').tests.includes('tests/first-one-sensor-completion.test.mjs'));
 assert.ok(p('shared/battle-structure-repair.mjs').tests.includes('tests/structure-self-repair.test.mjs'));
 assert.ok(p('shared/battle-hyperspace-whirlpool.mjs').tests.includes('tests/hyperspace-whirlpool-battle.test.mjs'));
 assert.ok(p('shared/shadow-equipment.mjs').tests.includes('tests/specialist-combat-integration.test.mjs'));
 assert.deepEqual(p('shared/battle-command-ew.mjs').tests,files('elint','close-combat-ew','weapon-targeting','guided-combat',...minefieldTests));
 assert.deepEqual(p('shared/fighter-orders.mjs').tests,files('fighter-combat','fighter-catalog','fire-orders','battle-dice'));
 assert.deepEqual(p('shared/battle-command-power.mjs').tests,files('guided-combat','battle-phase-registry','vorlon-power-stage2','jump-closure','jump-power','vorchan-operations','shadow-stage6-weapons','shadow-capital-family-stage3','advanced-jump-recharge','forced-jump-entry','automated-battle','power-actions-render','confederation-fighter-shields','confederation-runtime','fighter-combat','fighter-support','vorlon-fighter-petals'));
 assert.ok(p('src/PowerActions.jsx').tests.includes('tests/power-actions-render.test.mjs'));
 assert.deepEqual(p('worker/battle-persistence.mjs').tests,files('battle-persistence','automated-api','worker-smoke'));
});
test('physical terrain and scenario entry points select consolidated terrain and FO interoperability tests',()=>{
 const required=files('terrain-editor','terrain-models','terrain-stage3','first-one-environment-completion','hyperspace-scenario-setup','planet-killer-stage5');
 for(const path of ['shared/terrain-physical.mjs','shared/terrain-surface.mjs','shared/terrain-hazard-damage.mjs','shared/planet-cracker-battle.mjs','shared/battle-command-movement.mjs','shared/hyperspace-scenario-setup.mjs','worker/lobby-routes.mjs','src/TerrainHazardSetup.jsx']){
  const plan=domainTestPlan([path]);for(const name of required)assert.ok(plan.tests.includes(name),path+' must select '+name);
 }
});
test('model loading and terrain scene rendering select the loader and resource ownership tests without expanding rules-only changes',()=>{
 const required=files('model-loader','model-lease-cache');
 for(const path of ['src/model-loaders.js','src/model-lease-cache.mjs'])assert.deepEqual(domainTestPlan([path]).tests,required);
 const terrain=domainTestPlan(['src/terrain-model-layer.js']).tests;
 for(const name of [...required,...files('terrain-models','terrain-model-layer')])assert.ok(terrain.includes(name),name);
 for(const path of ['shared/terrain-hazards.mjs','shared/battle-command-movement.mjs'])assert.ok(!domainTestPlan([path]).tests.includes('tests/model-loader.test.mjs'));
 for(const n of files('terrain-hazards','movement-rules','planet-killer-stage5','guided-combat'))assert.ok(!terrain.includes(n),n);
});
test('mixed changes union all relevant dependencies and keep source-only imports narrow',()=>{
 const paths=['shared/weapon-readiness.mjs','shared/terrain-hazards.mjs','src/showcase-camera.js'];
 const expected=[...new Set(paths.flatMap(p=>domainTestPlan([p]).tests))].sort();
 const plan=planPaths(paths);
 assert.deepEqual(plan.domainPlan.tests,expected);
 assert.deepEqual(plan.desktopScopes,[]);
 const hull='shared/ships/earth/example.mjs';
 assert.deepEqual(planPaths([hull]).domainPlan.tests,[]);
 assert.deepEqual(planPaths([hull,paths[0]]).domainPlan.tests,domainTestPlan([paths[0]]).tests);
});
test('unmapped runtime and UI changes have explicit conservative fallbacks',()=>{
 const p=domainTestPlan(['shared/new-rule.mjs','src/NewInterface.jsx']);
 assert.deepEqual(p.unmapped,['shared/new-rule.mjs']);
 assert.deepEqual(p.unmappedUI,['src/NewInterface.jsx']);
 assert.deepEqual(p.tests,files('battle-phase-registry','guided-combat','automated-api'));
 assert.deepEqual(domainTestPlan(['docs/testing-guide.md']).tests,[]);
});

test('direct-import scan is limited to runtime code and does not expand routine model or hull imports',()=>{
 assert.deepEqual(directImportPaths(['shared/weapon-readiness.mjs','shared/breaching-pod-battle.mjs','worker/game-routes.mjs','src/MovementActions.jsx','shared/ship-assets.mjs','src/showcase-model-geometry.js','shared/ships/earth/example.mjs','public/models/ships/example.glb.gz','docs/testing-guide.md']),['shared/weapon-readiness.mjs','shared/breaching-pod-battle.mjs','worker/game-routes.mjs','src/MovementActions.jsx']);
});

// Stage 4A: changes in the capture lifecycle must retain the existing focused
// capture suite, including movement, physical bays and individual fighter slots.
test('tractor capture dependencies include the complete capture regression',()=>{
 const expected=files('captured-pilot-battle','tractor-beams','battle-tractors','hangar-bays','carrier-registration','combat-flyer-integration','battle-phase-registry','guided-combat','shared-weapon-coordination');
 for(const name of ['fighter-tractor-capture','battle-command-movement','battle-movement-phase','carrier-bay-operations','fighter-hangar','partial-fighter-launch','hangar-bays']){
  const plan=domainTestPlan(['shared/'+name+'.mjs']);for(const p of expected)assert.ok(plan.tests.includes(p),name+' must select '+p);
 }
});

test('specialist shuttle lifecycle and offensive bonus changes select the mine and carrier regressions',()=>{
 for(const name of ['combat-flyers','breaching-pod-rules','carrier-operations','flyer-shuttle']){
  const plan=domainTestPlan(['shared/'+name+'.mjs']);for(const p of files('battle-minefield','combat-flyer-integration','carrier-registration'))assert.ok(plan.tests.includes(p),name+' must select '+p);
 }
});

test('Mass Driver conversion and strategic campaign modules select their dedicated regression suites',()=>{
 assert.ok(domainTestPlan(['shared/mass-driver-conversions.mjs']).tests.includes('tests/mass-driver-conversions.test.mjs'));
 assert.ok(domainTestPlan(['shared/planetary-bombardment.mjs']).tests.includes('tests/planetary-bombardment.test.mjs'));
 assert.ok(domainTestPlan(['src/WeaponActions.jsx']).tests.includes('tests/mass-driver-integration.test.mjs'));
});

// Stage 8: require the actual jump rules and integration tests while retaining
// the established specialist dependencies and central tactical browser route.
test('jump placement, forced transit and reinforcements select their integrated regressions',()=>{
 for(const [path,names] of [['shared/jump-operations.mjs',['confederation-power-loss','jump-power','jump-closure','jump-direction','jump-reinforcements','vorchan-operations','forced-jump-entry']],['shared/forced-jump-entry.mjs',['forced-jump-entry','gravity-net-phase','terrain-hazards','hyperspace-rapids-battle','hyperspace-whirlpool-battle']],['shared/jump-reinforcements.mjs',['jump-reinforcements','vortex-scatter','automated-api','dimensional-battle-controller']]]){
  const actual=domainTestPlan([path]).tests;for(const name of files(...names))assert.ok(actual.includes(name),path+' must select '+name);
 }
 assert.ok(planPaths(['scripts/jump-point-browser.mjs']).groups.includes('tactical'));
});

test('unit-test changes select only the edited unit tests, without implicit domain expansion',()=>{const paths=['tests/centurion-preparation.test.mjs','tests/shadow-patrol-source-acceptance.test.mjs','tests/planet-killer-stage5.test.mjs'];assert.deepEqual(domainTestPlan(paths).tests,[...paths].sort());});
test('blast rules changes select weapon and AI coverage',()=>{
 for(const path of ['shared/freedom-refit-weapon-rules.mjs','shared/weapons/freedom-refit-cards.mjs','shared/battle-ai-combat.mjs']){
  const plan=domainTestPlan([path]);
  for(const suite of ['blast-cannons','blast-ui-render','freedom-refit-weapon-rules','battle-ai-combat'])assert.ok(plan.tests.includes('tests/'+suite+'.test.mjs'));
 }
});

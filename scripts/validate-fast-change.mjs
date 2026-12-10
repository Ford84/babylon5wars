// Fast PRs use targeted checks; Three.js tests and unmapped UI install locked dependencies only when needed.
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {git} from './acceptance-revision.mjs';
import {posix} from 'node:path';
import {domainTestPlan,directImportPaths} from './ci-test-dependencies.mjs';
const [base,route]=process.argv.slice(2);
assert.match(base??'',/^[a-f0-9]{40}$/);
assert.ok(['documentation','maintenance','model-import','designer','presentation','test-maintenance','gameplay','ship-import'].includes(route));
const paths=git(['diff','--no-renames','--name-only','-z',base,'HEAD']).split('\0').filter(Boolean);
const run=(args)=>{const r=spawnSync(process.execPath,args,{stdio:'inherit'});if(r.error)throw r.error;assert.equal(r.status,0,args.join(' ')+' failed');};
for(const path of paths){
 if(!existsSync(path))continue;
 if(/\.(?:mjs|cjs|js)$/.test(path))run(['--check',path]);
 if(path.endsWith('.json')&&!path.startsWith('public/'))JSON.parse(readFileSync(path,'utf8'));
}
const domainPlan=domainTestPlan(paths);
console.log('Domain test plan: '+JSON.stringify(domainPlan));
const related=new Set(domainPlan.tests);
const has=p=>paths.includes(p);
const model=route==='model-import';
const modelFilesChanged=paths.some(p=>p.startsWith('public/models/')&&/\.(?:glb(?:\.gz)?|stl)$/.test(p));
const modelTool=paths.some(p=>/^(?:scripts\/(?:replace-model|model-import-review|audit-assets|build-tactical-models|verify-tactical-models)|tests\/(?:model-replacement|model-registry|tactical-models|gpu-models|asset-audit))/.test(p));
if(model||modelTool){
 const {verifyModelImports}=await import('./model-import-review.mjs');
 const {packModel}=await import('./replace-model.mjs');
 const {validateAssetBytes}=await import('./audit-assets.mjs');
 verifyModelImports(base);
 for(const path of paths.filter(p=>p.startsWith('public/models/')&&existsSync(p))){
  const bytes=readFileSync(path);
  if(path.endsWith('.glb.gz')&&!/^public\/models\/(?:tactical|compressed|gpu-candidates)\//.test(path))packModel(bytes);
  else if(path.endsWith('.glb.gz'))validateAssetBytes(bytes,'glb-gzip');
  else if(path.endsWith('.glb'))validateAssetBytes(bytes,'glb');
  else if(path.endsWith('.stl'))validateAssetBytes(bytes,'stl');
 }
 for(const path of paths.filter(p=>/^public\/images\/.*\.svg$/.test(p)&&existsSync(p)))validateAssetBytes(readFileSync(path),'svg');
 // Asset imports require only the technical validation above. Tool-only edits
 // may exercise the importer itself, never unrelated model/ship suites.
 if(modelTool&&!modelFilesChanged)related.add('tests/model-replacement.test.mjs');
}
if(!modelFilesChanged&&paths.some(p=>p.startsWith('.github/workflows/')||p.startsWith('scripts/ci-')||p==='scripts/validate-fast-change.mjs'||p==='tests/ci-plan.test.mjs'))related.add('tests/ci-plan.test.mjs');
if(paths.some(p=>/^(?:scripts\/(?:import-ship|ship-import-schema|ship-development|write-imported-ships|ship-capability-report|ship-promotion|ship-acceptance-ci|acceptance-revision|verify-ship-activation)|shared\/(?:ship-activation|imported-ship-serialization))/.test(p))){
 for(const name of ['acceptance-revision','ship-activation-registry','ship-capability-report','imported-ship-modules','ship-import','ship-development'])related.add('tests/'+name+'.test.mjs');
}
// Source preparation and registration must retain their end-to-end transaction
// tests even on importer-only fast PRs. Full mode still runs the full suite.
if(paths.some(p=>/^scripts\/(?:import-ship\.mjs|prepare-scs\.(?:mjs|py)|assemble-scs-bundles\.mjs|validate-scs-archives\.mjs|scs-archive-inventory\.py|scs-archive-manifest\.json|scs-(?:components|arcs|sections|refits|fighters)\.py|ship-import-schema\.mjs|write-imported-ships\.mjs|verify-ship-activation\.mjs)$/.test(p)||/^tests\/(?:assemble-scs-bundles\.test\.mjs|validate-scs-archives\.test\.mjs|ship-import-fixtures\.mjs|ship-import-transaction\.test\.mjs|minbari-four-staged-import\.test\.mjs)$/.test(p))||route==='ship-import'){
 for(const name of ['ship-import-transaction','minbari-four-staged-import','assemble-scs-bundles','validate-scs-archives'])related.add('tests/'+name+'.test.mjs');
}
// For gameplay changes, only directly named test files are selected, not
// fleet-wide acceptance. Other regression remains a manual diagnostic.
if(route==='ship-import'){
 // Only inspect integrated data/registration, not repeated full battles.
 const {IMPORTED_SHIP_DEFINITIONS,IMPORTED_SHIP_SOURCES}=await import('../shared/imported-ships.mjs');
 const {registryProblems,activationManifest}=await import('../shared/ship-activation-registry.mjs');
 const {verifyActivation}=await import('./verify-ship-activation.mjs');
 const {git:readGit}=await import('./acceptance-revision.mjs');
 assert.deepEqual(registryProblems(IMPORTED_SHIP_DEFINITIONS),[]);
 const old=JSON.parse(readGit(['show',base+':shared/ship-activations.json']));
 const {bundleDifferences}=await import('./audit-ship-bundles.mjs');
 for(const h of IMPORTED_SHIP_SOURCES.filter(h=>h.selectable&&h.importContractVersion===2)){
  assert.deepEqual(await verifyActivation(h),[],h.id);
  if(!old.enabled.includes(h.id)&&existsSync('ship-imports/'+h.id+'/ship.json')){
   const archive=JSON.parse(readFileSync('ship-imports/'+h.id+'/ship.json','utf8'));
   assert.deepEqual(bundleDifferences(archive,h),[],h.id+' runtime source transcription drift');
  }
  if(!old.enabled.includes(h.id))assert.equal(h.activationEvidence?.approvalMode,'source-reviewed','New imports require one source review');
 }
 for(const id of activationManifest.enabled)assert.ok(IMPORTED_SHIP_SOURCES.some(h=>h.id===id&&h.selectable));
 for(const path of paths.filter(p=>/^public\/images\/.*\.svg$/.test(p)&&existsSync(p))){const {validateAssetBytes}=await import('./audit-assets.mjs');validateAssetBytes(readFileSync(path),'svg');}
 for(const path of paths.filter(p=>/^public\/models\/.*\.glb\.gz$/.test(p)&&existsSync(p))){const {validateAssetBytes}=await import('./audit-assets.mjs');validateAssetBytes(readFileSync(path),'glb-gzip');}
 for(const name of ['ship-import','ship-development','imported-ship-modules'])related.add('tests/'+name+'.test.mjs');
}
// Preserve direct basename coverage and specialist direct-import dependencies.
// Do not traverse the entire battle graph for small changes.
const testNames=readdirSync('tests').filter(n=>n.endsWith('.test.mjs'));
const knownTests=new Set(testNames);
for(const path of paths){
 const name=path.split('/').at(-1)?.replace(/\.(?:mjs|js|cjs|jsx)$/,'');
 if(knownTests.has(name+'.test.mjs'))related.add('tests/'+name+'.test.mjs');
}
const changed=new Set(directImportPaths(paths));
if(changed.size){
 const designerTests=new Set(readdirSync('modules/starship-designer/tests').filter(n=>n.endsWith('.test.mjs')));
 for(const name of testNames){
  if(designerTests.has(name)||['hull-battle-acceptance.test.mjs','centauri-fleet-review.test.mjs'].includes(name))continue;
  const path='tests/'+name,source=readFileSync(path,'utf8');
  const specs=[...source.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)['"]([^'"]+)['"]/g)].map(m=>m[1]);
  if(specs.some(s=>s.startsWith('.')&&changed.has(posix.normalize(posix.join('tests',s)))))related.add(path);
 }
}
// Shared Vorlon card and capacitor changes must exercise the original hull
// regressions as well as the new capability contract, even on a fast PR.
if(paths.some(p=>['shared/vorlon-power.mjs','shared/vorlon-modern-weapons.mjs','shared/vorlon-combat-bridge.mjs'].includes(p))){
 for(const name of ['vorlon-power-stage2','vorlon-modern-weapons','vorlon-light-cruiser-profile','vorlon-light-cruiser-battle','vorlon-destroyer-import','vorlon-destroyer-source-combat','vorlon-combat-bridge.integration','vorlon-registered-battle','vorlon-activation-blockers','vorlon-armour-stage2d','vorlon-stage1-capabilities'])related.add('tests/'+name+'.test.mjs');
}
// First One armour crosses damage, boarding, and specialist effect boundaries.
if(paths.some(p=>p==='shared/advanced-armour.mjs')){
 for(const name of ['first-one-armour-completion','first-one-fighter-armour','first-one-module-separation','vorlon-armour-stage2d','vorlon-destroyer-source-combat','vorlon-activation-blockers','molecular-disruptor-combat','shock-cannon-integration','shock-cannon-rules','adaptive-armour','ship-missile-technology','ballistic-craft-impact','ballistic-integration','boarding-battle','boarding-eligibility','boarding-rules','grappling-claw-lifecycle','grappling-claw-rules','tractor-beams','battle-tractors','narn-burst-replay','guided-combat'])related.add('tests/'+name+'.test.mjs');
}
// FO3: exercise live targeting, ELINT and CSS privacy as well as pure policies.
if(paths.some(p=>p==='shared/advanced-sensors.mjs')){
 for(const name of ['first-one-sensor-completion','first-one-module-separation','first-one-technology','vorlon-technology-stage2c','advanced-defences','jammers','elint','multiple-sensors','white-star-defence-integration','battle-chameleon','chameleon-sensors','chameleon-combat','chameleon-private-workflow','chameleon-interactive-research','guided-combat','ballistic-integration','ballistic-craft-impact','vorlon-destroyer-source-combat'])related.add('tests/'+name+'.test.mjs');
}
// FO4: repair ledger, restored-but-offline consumers, and separate structure repair.
if(paths.some(p=>['shared/self-repair.mjs','shared/structure-self-repair.mjs','shared/battle-structure-repair.mjs','shared/repair-restoration.mjs'].includes(p))){
 for(const name of ['self-repair','battle-self-repair','critical-repair','first-one-repair-completion','structure-self-repair','repair-draft','advanced-defences','multiple-sensors','command-systems','hangar-bays','vorlon-power-stage2','vorlon-destroyer-source-combat','battle-ai-specialists','guided-combat'])if(existsSync('tests/'+name+'.test.mjs'))related.add('tests/'+name+'.test.mjs');
}
// FO5: exercise real terrain reducers, small-craft profiles, event visibility and combat.
if(paths.some(p=>['shared/terrain-hazards.mjs','shared/terrain-hazard-events.mjs','shared/dark-matter-battle.mjs','shared/terrain-unit-profile.mjs'].includes(p))){
 for(const name of ['first-one-environment','terrain-hazards','first-one-environment-completion','advanced-defences','gravitic-shields','battle-scenarios','guided-combat','ballistic-integration','fighter-ew','advanced-movement-integration'])if(existsSync('tests/'+name+'.test.mjs'))related.add('tests/'+name+'.test.mjs');
}
// FO6: current and source-backed hazard rules.
if(paths.some(p=>['shared/hyperspace-currents.mjs','shared/hyperspace-hazards.mjs','shared/battle-hyperspace-waveforms.mjs','shared/battle-hyperspace-rapids.mjs','shared/battle-hyperspace-whirlpool.mjs','shared/hyperspace-craft-whirlpool.mjs','shared/hyperspace-map-objects.mjs','shared/hyperspace-scenario-setup.mjs'].includes(p))){
 for(const name of ['first-one-hyperspace-resistance','hyperspace-currents','hyperspace-interactions','first-one-hyperspace-hazards','hyperspace-waveform-battle','hyperspace-rapids-battle','hyperspace-whirlpool-battle','hyperspace-craft-hazards','hyperspace-scenario-setup','advanced-movement-integration','first-one-environment-completion','vorlon-destroyer-source-combat'])if(existsSync('tests/'+name+'.test.mjs'))related.add('tests/'+name+'.test.mjs');
}
// Explicitly edited tests always run, including mixed asset/maintenance PRs.
for(const path of paths.filter(p=>/^tests\/[^/]+\.test\.mjs$/.test(p)&&existsSync(p)))related.add(path);
// The asset ownership regression must actually execute on maintenance PRs.
if(has('tests/asset-audit.test.mjs')||has('scripts/audit-assets.mjs'))related.add('tests/asset-audit.test.mjs');
// Explicit fleet-review diagnostic, not a gate for routine future imports.
// Reuse the existing real guided battles and focused mechanic tests.
if(has('tests/centauri-fleet-review.test.mjs')){
 related.add('tests/centauri-fleet-review.test.mjs');
 related.add('tests/asset-audit.test.mjs');
 for(const name of ['lakrit-assault-shuttle','lakrit-carrier-integration','mobile-enormous-garut','garut-import-capability','orbital-satellite','fleet-initiative','hangar-bays','cargo-rules','ship-traits','armed-yacht','sentinel-mechanics','kendari-ventrus-weapons','kendari-refit-deployment','advanced-movement','elint','terrain-hazards','centauri-special-mechanics','ordinary-called-shots','stored-osat-cargo','starbase-rules','fire-orders','guided-combat']){
  related.add('tests/'+name+'.test.mjs');
 }
 // Use the name filter to exercise only registered Centauri configurations.
 run(['--test','--test-name-pattern=Complete guided battle acceptance: centauri-','tests/hull-battle-acceptance.test.mjs']);
}
for(const path of related)assert.ok(existsSync(path),'Missing planned test: '+path);
const npm=args=>{const r=spawnSync('npm',args,{stdio:'inherit'});if(r.error)throw r.error;assert.equal(r.status,0,'npm '+args.join(' ')+' failed');};
// Three.js geometry checks use the locked dependencies, but never launch a browser.
if(related.has('tests/showcase-model-geometry.test.mjs')||domainPlan.unmappedUI.length)npm(['ci','--no-audit','--no-fund']);
if(related.size)run(['--test',...related]);
if(domainPlan.unmappedUI.length){
 console.log('Unmapped UI modules require a frontend compile: '+domainPlan.unmappedUI.join(', '));
 npm(['run','build']);
}
console.log('Fast validation complete: '+route+'; '+related.size+' relevant test files; no full acceptance.');

// Classify the actual change, not merely the presence of importer code.
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {git,classifyPaths} from './acceptance-revision.mjs';
import {domainTestPlan} from './ci-test-dependencies.mjs';
import {specialistPlan} from './ci-specialists.mjs';
export const GROUPS=Object.freeze(['ship-scs','ship-centauri','ship-minbari','small-craft','interface','tactical','performance','planet-cracker','ai','api','gpu-runtime','fleet-comparison','animated-planets','battle-fullscreen']);
export const FOCUSED_TESTS=Object.freeze(['acceptance-revision','ci-plan','ship-activation-registry','ship-capability-report','imported-ship-modules','ship-catalog','fleet-setup','fighter-catalog','worker-smoke','minbari-existing-batch'].map(x=>'tests/'+x+'.test.mjs'));
export const DESKTOP_SCOPES=Object.freeze(['dismissal','showcase','map']);
// Native desktop tests are planned by affected interaction domain, not by model asset changes.
// Shared viewer lifecycle/style changes remain conservative because the original Chrome
// dismissal regression occurred with a loaded WebGL canvas.
export function desktopScopesFor(paths,{forceFull=false}={}){
 if(forceFull||!paths.length)return [...DESKTOP_SCOPES];
 const scopes=new Set();
 const all=()=>DESKTOP_SCOPES.forEach(s=>scopes.add(s));
 for(const p of paths){
  if(['src/style.css','src/model-loaders.js','package.json','package-lock.json','scripts/showcase-scs-desktop-browser.mjs','.github/workflows/scs-desktop-dismiss.yml'].includes(p)){all();continue;}
  if(p==='src/ShowcaseSheet.jsx')scopes.add('dismissal');
  if(p==='src/VorchanShowcase.jsx'||p==='src/ModelViewport.jsx'){scopes.add('dismissal');scopes.add('showcase');}
  if(p==='src/showcase-camera.js')scopes.add('showcase');
  if(p==='src/Map3D.jsx'||/^tests\/fixtures\/viewer-scroll\./.test(p))scopes.add('map');
  if(p==='src/viewer-wheel.mjs'||p==='tests/viewer-wheel.test.mjs'){scopes.add('showcase');scopes.add('map');}
 }
 return DESKTOP_SCOPES.filter(s=>scopes.has(s));
}
const MODEL=/^public\/models\/[a-zA-Z0-9_./-]+\.(?:glb(?:\.gz)?|stl)$/;
const SCS=/^public\/images\/[a-zA-Z0-9_-]+-(?:live|(?:v\d+-)?schematic)\.svg$/;
const modelMetadata=new Set(['shared/model-imports.json','shared/tactical-variant-manifest.mjs','shared/gpu-variant-manifest.mjs','shared/ship-assets.mjs','shared/ship-races.mjs','shared/showcase-sheets.mjs','src/ShowcaseSheet.jsx','shared/small-craft-card.mjs']);
const maintenance=new Set(['scripts/ci-plan.mjs','scripts/ci-specialists.mjs','tests/ci-specialists.test.mjs','scripts/ci-test-dependencies.mjs','tests/ci-test-dependencies.test.mjs','scripts/showcase-scs-desktop-browser.mjs','.github/workflows/scs-desktop-dismiss.yml','scripts/validate-fast-change.mjs','scripts/run-ci-browser.mjs','scripts/ci-browser-suites.mjs','scripts/preflight.mjs','scripts/preflight-worktree.mjs','scripts/install-preflight-hook.mjs','scripts/test-game.mjs','scripts/import-ship.mjs','scripts/import-scs.py','scripts/audit-scs.py','scripts/prepare-scs.py','scripts/scs-components.py','scripts/scs-arcs.py','scripts/scs-sections.py','scripts/scs-refits.py','scripts/scs-fighters.py','scripts/prepare-scs.mjs','scripts/assemble-scs-bundles.mjs','scripts/validate-scs-archives.mjs','scripts/scs-archive-inventory.py','scripts/scs-archive-manifest.json','tests/validate-scs-archives.test.mjs','scripts/test-prepare-scs.py','tests/assemble-scs-bundles.test.mjs','scripts/audit-scs.mjs','scripts/test-audit-scs.py','scripts/ship-import-schema.mjs','scripts/ship-development.mjs','scripts/write-imported-ships.mjs','scripts/ship-capability-report.mjs','scripts/ship-promotion.mjs','scripts/ship-acceptance-ci.mjs','scripts/acceptance-revision.mjs','scripts/verify-ship-activation.mjs','scripts/model-import-browser.mjs','scripts/model-import-review.mjs','scripts/replace-model.mjs','scripts/audit-assets.mjs','scripts/profile-models.mjs','scripts/build-tactical-models.mjs','scripts/verify-tactical-models.mjs','shared/ship-activation.mjs','shared/ship-activation-registry.mjs','shared/imported-ship-serialization.mjs','.githooks/pre-commit','.github/workflows/regression.yml','.github/workflows/first-one-dimensional-acceptance.yml','.github/workflows/planet-cracker-stage4.yml','.github/workflows/ci-change-scope.yml','.github/workflows/ship-designer-v1.yml','.github/workflows/ship-revision-acceptance.yml','.github/workflows/replace-registered-model.yml','.github/workflows/tactical-mesh-candidates.yml','.github/workflows/deploy.yml','tests/ship-import-fixtures.mjs','tests/ship-import-transaction.test.mjs','tests/minbari-four-staged-import.test.mjs','tests/ci-plan.test.mjs','tests/acceptance-revision.test.mjs','tests/ship-activation-registry.test.mjs','tests/ship-capability-report.test.mjs','tests/imported-ship-modules.test.mjs','tests/model-registry.test.mjs','tests/model-replacement.test.mjs','tests/tactical-models.test.mjs','tests/gpu-models.test.mjs','tests/asset-audit.test.mjs']);
const doc=p=>p==='AGENTS.md'||p==='README.md'||/^docs\/[a-zA-Z0-9_./-]+\.md$/.test(p);
const ship=p=>/^ship-imports(?:-pending)?\//.test(p)||/^shared\/ships\//.test(p)||p==='shared/imported-ships.mjs'||p==='shared/ship-activations.json'||p==='shared/ship-acceptance-evidence.json'||p==='shared/ship-catalog.mjs'||p==='shared/hull-registry.mjs'||p==='shared/fighter-catalog.mjs';
const designer=p=>p==='.github/workflows/ship-designer-v1.yml'||p.startsWith('modules/starship-designer/')||/^(?:src|shared|worker|scripts|tests)\/[^/]*(?:designer|shipyard|valuation|module-features|optional-modules)[^/]*$/i.test(p);
export function planPaths(paths,{forceFull=false,mode=classifyPaths(paths),scriptOnlyPackage=false}={}){
 const full=(route='full',designerRequired=true)=>({mode:'full',route,groups:[...GROUPS],desktopScopes:[...DESKTOP_SCOPES],specialists:specialistPlan(paths,{full:true}),converter:route!=='gameplay',designer:designerRequired,reason:'Ship data or actual shared/unknown runtime changes'});
 const scopedPaths=paths.filter(p=>!(p==='package.json'&&scriptOnlyPackage));
 const desktopScopes=desktopScopesFor(scopedPaths);
 const domainPlan=domainTestPlan(scopedPaths);
 const specialists=specialistPlan(scopedPaths);
 const fast=(route,designerRequired=false)=>({mode:'fast',route,groups:specialists.groups, specialists,desktopScopes:route==='documentation'?[]:desktopScopes,domainPlan,converter:false,designer:designerRequired,reason:'No ship acceptance needed; validate only the changed domain'});
 if(forceFull||!paths.length)return full();
 const runtime=paths.filter(p=>!doc(p)&&!(p==='package.json'&&scriptOnlyPackage));
 if(!runtime.length)return fast('documentation');
 // The integrated campaign touches persistence, tactical rules and presentation.
 // Select the existing complete merge gate for any campaign runtime change.
 if(runtime.some(p=>/^(?:shared\/campaign-[^/]+\.mjs|worker\/campaign-[^/]+\.mjs|src\/(?:Campaign[^/]+\.jsx|campaign-ui\.mjs|campaign\.css)|migrations\/\d+_(?:tactical_campaigns|campaign_battle_links|campaign_snapshot_pages)\.sql)$/.test(p)))return full('full',true);
 const design=runtime.some(designer);
 const isMaintenance=p=>maintenance.has(p)||modelMetadata.has(p)||MODEL.test(p)||SCS.test(p);
 // Introducing/changing a complete new power architecture is not a routine
 // ship import. Run the full integrated release checks when it accompanies
 // new ship data, but leave subsequent ordinary source-only imports focused.
 if(runtime.some(ship)&&runtime.includes('shared/vorlon-power.mjs')&&runtime.includes('shared/vorlon-combat-bridge.mjs'))return full('full',true);
 // Consolidation across Shadow mechanics and the shared damage/phase engine is a release-level change, not a routine hull import.
 if(runtime.some(p=>/^shared\/shadow-[^/]+\.mjs$/.test(p))&&runtime.includes('shared/vorchan-damage.mjs')&&runtime.includes('shared/automated-battle.mjs'))return full('full',true);
 // A change to actual ship data is a ship import even when models/tooling are included.
 if(runtime.some(ship))return fast('ship-import',design);
 if(runtime.every(p=>isMaintenance(p)||designer(p))){
  if(design)return fast('designer',true);
  return fast(runtime.some(p=>MODEL.test(p)||SCS.test(p)||modelMetadata.has(p))?'model-import':'maintenance');
 }
 // Ordinary test-only edits exercise only the changed tests; no ship/browser acceptance.
 if(runtime.every(p=>/^tests\/[^/]+\.test\.mjs$/.test(p)||isMaintenance(p)))return fast('test-maintenance');
 if(runtime.every(p=>p.startsWith('src/')||p.startsWith('public/')||isMaintenance(p)||designer(p)))return fast('presentation',design);
 // Ordinary rules/API maintenance is not a ship import. Only changed
 // domain checks are mandatory; the full suite remains manually available.
 return fast('gameplay',design);
}
export function planRevision(base,event,options={}){
 if(event!=='pull_request'||!(/^[a-f0-9]{40}$/.test(base??'')))return planPaths([],{forceFull:true});
 try{
  const paths=git(['diff','--no-renames','--name-only','-z',base,'HEAD'],options).split('\0').filter(Boolean);
  let scriptOnlyPackage=false;
  if(paths.includes('package.json')){
   const read=ref=>JSON.parse(git(['show',ref+':package.json'],options));
   const {scripts:a,...old}=read(base),{scripts:b,...next}=read('HEAD');
   const keys=new Set([...Object.keys(a??{}),...Object.keys(b??{})]);
   scriptOnlyPackage=JSON.stringify(old)===JSON.stringify(next)&&[...keys].every(k=>a?.[k]===b?.[k]||/^(?:import:|audit:|verify:|preflight|stage:|accept:|activate:|test:|profile:)/.test(k));
  }
  return planPaths(paths,{scriptOnlyPackage});
 }catch{return planPaths([],{forceFull:true});}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [base,event]=process.argv.slice(2);console.log(JSON.stringify(planRevision(base,event)));
}

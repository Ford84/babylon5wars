// Automatic specialist coverage belongs to the central planner.
// Heavy historical comparisons and candidate generation are opt-in, except
// the dedicated GPU compression pipeline when its own implementation changes.
const entry=(id,paths,tests='',group=null)=>Object.freeze({id,paths,tests:tests.split(' ').filter(Boolean),group});
export const SPECIALISTS=Object.freeze([
 entry('heavy-gunboat-artwork',/^(?:scripts\/(?:heavy-gunboat-artwork-browser\.mjs|outline-heavy-gunboat-artwork\.py)|tests\/fixtures\/heavy-gunboat-artwork\.(?:html|jsx)|ship-imports-pending\/belt-alliance-heavy-gunboat-v2-2e-sf2\/.*\.svg|docs\/historical-scs\/typography\/belt-alliance-heavy-gunboat-v2-2e-sf2\.json)$/,'','heavy-gunboat-artwork'),
 entry('tfs-models',/^(?:scripts\/tfs-model-visual-browser\.mjs|tests\/fixtures\/tfs-model-visual\.(?:html|jsx))$/,"","tfs-models"),
 entry('federation-constellation-visual',/^(?:scripts\/federation-constellation-browser\.mjs|shared\/federation-constellation-(?:damage-overlay|shield-overlay)\.mjs|public\/images\/federation-constellation-v4-schematic\.svg)$/,'federation-constellation-propulsion','ship-scs'),
 entry('tactical-campaign-integration',/^(?:shared\/campaign-[^/]+\.mjs|worker\/(?:campaign-[^/]+|game-view-routes)\.mjs|src\/(?:Campaign[^/]+\.jsx|campaign-ui\.mjs|campaign\.css)|migrations\/\d+_(?:tactical_campaigns|campaign_battle_links|campaign_snapshot_pages)\.sql|tests\/campaign-(?:stage11|specialist)[^/]*\.test\.mjs)$/,'campaign-stage11 campaign-stage11-worker campaign-stage11-playthrough campaign-stage11-storage campaign-specialist-fighters campaign-specialist-engine','interface'),
 entry('tactical-campaign-interface',/^(?:src\/(?:Campaign[^/]+\.jsx|campaign-ui\.mjs|campaign\.css|main\.jsx|OptionalModuleBoundary\.jsx)|shared\/(?:module-features|campaign-[^/]+)\.mjs|worker\/campaign-[^/]+\.mjs|scripts\/campaign-browser-smoke\.mjs|tests\/campaign-stage10\.test\.mjs)$/,'campaign-stage10','interface'),
 entry('battle-fullscreen',/^(?:src\/(?:useBattleFullscreen\.jsx|battle-fullscreen\.css)|scripts\/battle-fullscreen-browser\.mjs)$/,'','battle-fullscreen'),
 entry('battle-fullscreen',/^(?:src\/(?:useBattleFullscreen\.jsx|MapNavigation\.jsx|battle-fullscreen\.css)|scripts\/battle-fullscreen-browser\.mjs)$/,'','battle-fullscreen'),
 entry('jump-point-visuals',/^(?:shared\/jump-point-visuals\.mjs|src\/(?:jump-point-effects-3d\.js|JumpPoint2D\.jsx|DimensionalBattle\.jsx)|public\/images\/effects\/gold-jump-vortex-v1\.jpg|tests\/(?:jump-point-visuals\.test\.mjs|fixtures\/jump-point\.(?:html|jsx))|scripts\/jump-point-browser\.mjs)$/,'jump-point-visuals','tactical'),
 entry('tactical-craft-instancing',/^(?:src\/(?:Map3D\.jsx|map-unit-scene\.mjs)|tests\/map-unit-scene\.test\.mjs|scripts\/(?:small-craft-tactical|tactical-lod)-browser\.mjs|tests\/fixtures\/(?:small-craft-tactical|tactical-lod)\.(?:jsx|html))$/,'map-unit-scene','tactical'),
 entry('integrated-gpu-benchmark',/^(?:scripts\/gpu-optimisation-benchmark\.mjs|tests\/fixtures\/gpu-optimisation-benchmark\.(?:jsx|html))$/,'','tactical'),
 entry('first-one-dimensional',/^(shared\/(?:first-one-[^/]+|dimensional-[^/]+|special-dimensional-drives|vortex-scatter|advanced-jump-recharge|specialist-combat-state|shadow-[^/]+)\.mjs|worker\/(?:dimensional-game|private-fleet|automated-game)\.mjs|src\/(?:DimensionalBattle|FleetSetup|OperationsActions)\.jsx|tests\/(?:first-one-[^/]+|dimensional-[^/]+|vortex-scatter|special-dimensional-drives|advanced-jump-recharge|specialist-combat-integration|shadow-[^/]+)\.test\.mjs|scripts\/first-one-dimensional-browser\.mjs|\.github\/workflows\/first-one-dimensional-acceptance\.yml)$/,'first-one-release-policy dimensional-combat dimensional-battle-controller dimensional-worker dimensional-worker-persistence vortex-scatter shadow-diffusers shadow-fighter-bombs shadow-fighter-stage7-adapters shadow-medium-fighter-stage2 shadow-capital-family-stage3 shadow-outpost shadow-phased-weapons shadow-phasing shadow-primordial-adapters shadow-primordial shadow-stage8-enhancements shadow-slicer shadow-special-adapters shadow-special-scenarios telepathic-attacks shadow-stage10a-telepathy shadow-stage10b-autonomous shadow-stage10c-cloud shadow-stage12-acceptance shadow-stage13-corrections shadow-stage1 shadow-stage6-weapons'),
 entry('css',/^(shared\/(?:chameleon-[^/]+|battle-chameleon|private-fleet)\.mjs|worker\/(?:chameleon-[^/]+|private-fleet)\.mjs|src\/(?:CSSBattlePreview|ChameleonProgramming)\.jsx|scripts\/css-final-browser\.mjs|tests\/(?:chameleon-[^/]+|battle-chameleon|dargan-css-integration|private-fleet)\.test\.mjs|\.github\/workflows\/css-final-diagnostics\.yml)$/,'chameleon-combat chameleon-grouped-tier chameleon-interactive-research chameleon-orchestration chameleon-private-workflow chameleon-sensors battle-chameleon dargan-css-integration dargan-release private-fleet breaching-pod-lifecycle grappling-claw-lifecycle boarding-battle marine-missions pod-collateral armed-breaching-pods larisi-assault-shuttle combat-flyer-integration minbari-assault-flyer-integration'),
 entry('centauri',/^(ship-imports-(?:prepared|pending)\/centauri-(?:lias|dargan)[^/]*\/.+|ship-imports\/centauri-(?:lias|dargan)[^/]*\/.+|shared\/ships\/centauri\/centauri-(?:lias|dargan)[^/]*\.mjs|public\/images\/(?:lias|dargan)-[^/]+\.svg|tests\/(?:centauri-stage8[^/]*\.test\.mjs|dargan-release\.test\.mjs|fixtures\/centauri-stage8c-scs\..+)|scripts\/centauri-stage8c-browser\.mjs|\.github\/workflows\/centauri-stage8c-import\.yml)$/,'dargan-release centauri-stage8-source-candidates centauri-stage8c-operations'),
 entry('vorlon',/^(shared\/(?:vorlon-(?:power|modern-weapons|combat-bridge|ship-petals|fighter-petals|assault-fighter(?:-source)?|heavy-fighter-source|autonomous-shuttles|deployment|[^/]*specialist[^/]*)|fighter-(?:weapons|advanced-defences|support|repair|hangar)|battle-self-repair|small-craft-movement)\.mjs|tests\/(?:vorlon-specialist-guided\.test\.mjs|vorlon-stage4-(?:battle|specialists-staged)\.test\.mjs|fixtures\/vorlon-specialist-.+)|scripts\/vorlon-specialist-browser\.mjs|\.github\/workflows\/vorlon-specialist-acceptance\.yml)$/,'vorlon-specialist-guided vorlon-stage4-battle vorlon-stage4-specialists-staged'),
 entry('positioned-text',/^(public\/fonts\/city-medium\.ttf|src\/(?:scs-positioned-text\.mjs|ScsArtwork\.jsx|ShadowFighterSheet\.jsx)|public\/images\/shadow-(?:medium-fighter|cruiser|carrier|dreadnought)-v2-2e-sf-(?:live|v1-schematic)\.svg|fighter-imports\/shadow-medium-fighter-v2-2e-sf\/source-artwork\.svg|tests\/scs-positioned-text\.test\.mjs|scripts\/(?:scs-positioned-text-browser|shadow-patrol-artwork-browser|restore-shadow-patrol-artwork|shadow-destroyer-artwork-browser|restore-shadow-destroyer-artwork|shadow-fighter-artwork-browser|restore-shadow-fighter-artwork|shadow-capital-artwork-browser|restore-shadow-capital-artwork|shadow-primordial-artwork-browser|reconstruct-shadow-primordial-drafts)\.mjs|tests\/fixtures\/shadow-(?:patrol|destroyer|fighter|capital|primordial)-artwork\.(?:jsx|html)|ship-imports-pending\/shadow-(?:cruiser|carrier|dreadnought)-v2-2e-sf\/source-artwork\.svg|ship-imports-pending\/shadow-patrol-cruiser-v1-2e-wa\/(?:source-artwork\.svg|shadow-patrol-cruiser-v1-2e-wa-(?:live|v1-schematic)\.svg|typography-review\.json)|\.github\/workflows\/scs-positioned-text\.yml)$/,'scs-positioned-text'),
 entry('secundus',/^(public\/images\/secundus-live\.svg|scripts\/rebuild-secundus-live\.mjs|tests\/secundus-original-artwork\.test\.mjs|\.github\/workflows\/secundus-original-artwork\.yml)$/,'secundus-original-artwork secundus-integration'),
 entry('worker-parity',/^(worker\/(?:index|route-dispatch|router)\.mjs|tests\/worker-route-parity\.test\.mjs|\.github\/workflows\/worker-route-parity\.yml)$/,'worker-smoke automated-api worker-ship-data-version'),
 entry('gpu-compression',/^(scripts\/(?:build-gpu-candidates|verify-gpu-candidates)\.mjs|src\/ktx2-support\.js|tests\/fixtures\/gpu-comparison\..+)$/,'gpu-models'),
 entry('ai',/^(shared\/(?:battle-ai[^/]*|battle-passive|opponent-behaviour)\.mjs|scripts\/ai-[^/]+\.mjs|tests\/ai-[^/]+\.mjs|\.github\/workflows\/ai-integration\.yml)$/,'battle-ai ai-battle-simulation ai-journal-pagination','ai'),
 entry('planet-cracker',/^(shared\/(?:planet-cracker-[^/]+|planet-killer-[^/]+)\.mjs|shared\/ships\/vorlon\/vorlon-planet-killer-[^/]+\.mjs|ship-imports\/vorlon-planet-killer-[^/]+\/.+|src\/(?:PlanetCrackerSetup|ScenarioMapOverlay)\.jsx|scripts\/planet-cracker-browser\.mjs|tests\/(?:planet-cracker|planet-killer)-[^/]+\.test\.mjs|\.github\/workflows\/planet-cracker-stage4\.yml)$/,'planet-cracker-beam planet-cracker-battle planet-cracker-scenario-ui planet-killer-registration weapon-effects visual-size-catalogue planet-killer-stage5','planet-cracker'),
 entry('gpu-runtime',/^(scripts\/gpu-runtime-browser\.mjs|src\/ktx2-support\.js|tests\/fixtures\/gpu-runtime\..+)$/,'gpu-models','gpu-runtime'),
 entry('animated-planets',/^(?:src\/(?:HyperspaceCalibration\.jsx|hyperspace-background\.js|terrain-model-layer\.js|meteor-swarm-object\.js|dust-cloud-object\.js|planet-atmosphere-placement\.js|gravity-flow-object\.js|energy-cloud-objects\.js|hyperspace-rapids-object\.js|hyperspace-waveform-object\.js|hyperspace-whirlpool-object\.js|black-hole-object\.js|earth-render-profile\.js|earth-sketchfab-materials\.js|model-loaders\.js|Map3D\.jsx)|shared\/terrain-(?:models|dust|gravity-flow|energy-clouds|hyperspace-rapids|hyperspace-waveforms|hyperspace-whirlpool|meteor-swarm)\.mjs|public\/models\/terrain\/(?:(?:high|earth-materials)\/.+|meteor-rock\.glb)|tests\/earth-sketchfab-materials\.test\.mjs|assets\/earth-relief\/.+|scripts\/(?:assemble-earth-relief\.mjs|generate-earth-relief\.py)|scripts\/(?:animated-planets|tactical-graphics)-browser\.mjs|tests\/fixtures\/(?:animated-planets|tactical-graphics)\..+|src\/tactical-graphics\.mjs)$/,'','animated-planets'),
 entry('hyperspace-terrain',/^(?:src\/(?:HyperspaceHazardSetup|TerrainHexPicker)\.jsx|shared\/(?:hyperspace-scenario-setup|hyperspace-effect-stack)\.mjs|tests\/fixtures\/hyperspace-terrain\.(?:html|jsx)|scripts\/hyperspace-terrain-browser\.mjs)$/,'hyperspace-scenario-setup','hyperspace-terrain'),
 entry('fleet-comparison',/^(scripts\/stage3-fleet-performance\.mjs|tests\/fixtures\/stage3-performance\..+)$/,'','fleet-comparison'),
]);
// Designer is its own module with three independent runtime checks.
export const SPECIALIST_JOBS=Object.freeze(SPECIALISTS.filter(s=>!s.group).map(s=>s.id));
export const FULL_SPECIALIST_JOBS=Object.freeze(SPECIALIST_JOBS.filter(id=>id!=='gpu-compression'&&id!=='worker-parity'));
export const MANUAL_ONLY_WORKFLOWS=Object.freeze(['ai-integration','planet-cracker-stage4','maintenance-regression','gpu-combined','seam-mesh-review','stage3-final']);
export const WORKFLOW_JOBS=Object.freeze({
 'first-one-dimensional':'first-one-dimensional-acceptance',
 css:'css-final-diagnostics',
 centauri:'centauri-stage8c-import',
 vorlon:'vorlon-specialist-acceptance',
 'positioned-text':'scs-positioned-text',
 secundus:'secundus-original-artwork',
 'worker-parity':'worker-route-parity',
 'gpu-compression':'gpu-compression'
});
export function specialistPlan(paths,{full=false}={}){
 const shipSheetTests=paths.some(p=>/^(?:scripts\/scs-catalogue\/(?:ship-sheet-data\.(?:mjs|py)|ship-inventory\.py|compose\.py)|tests\/ship-sheet-data\.test\.mjs|tests\/scs-catalogue\/test_ship_inventory\.py|shared\/hull-registry\.mjs)$/.test(p));
 // Unit test edits are selected by the domain runner, not by browser/job fan-out.
 // Browser fixtures, scripts, workflows and actual runtime code remain triggers.
 paths=paths.filter(p=>!/^tests\/[^/]+\.test\.mjs$/.test(p));
 const matched=SPECIALISTS.filter(s=>paths.some(p=>s.paths.test(p)));
 const jobs=full?[...FULL_SPECIALIST_JOBS,...matched.filter(s=>!s.group).map(s=>s.id)]:matched.filter(s=>!s.group).map(s=>s.id);
 const tests=new Set(matched.flatMap(s=>s.tests.map(n=>'tests/'+n+'.test.mjs')));
 if(paths.some(p=>/^(?:scripts\/scs-catalogue\/(?:clean-historical-presentations|migrate-bulk-sheets|release-sheets)\.py|shared\/scs-historical-presentations\.json|docs\/scs-sheet-migration\/stage-8\/.+|tests\/scs-catalogue\/test_historical_presentations\.py)$/.test(p)))tests.add('tests/scs-historical-presentations.test.mjs');
 if(paths.some(p=>/^(?:shared\/(?:compact-scs-encoding|imported-ship-serialization)\.mjs|scripts\/import-ship\.mjs)$/.test(p)))tests.add('tests/compact-scs-import.test.mjs');
 if(paths.some(p=>/^(?:shared\/(?:scs-component-types|scs-type-definitions|compact-scs)\.mjs|assets\/scs-catalogue\/(?:component-type-definitions|shared-components|critical-links|weapon-records|custom-artwork\/card-approvals)\.json)$/.test(p)))tests.add('tests/compact-scs-import.test.mjs');
 if(paths.some(p=>/^(?:scripts\/scs-catalogue\/(?:review-components\.py|component-review\.html|component-library\.py|component-key\.py|compose\.py)|assets\/scs-catalogue\/component-artwork-reviews\.json|tests\/scs-catalogue\/test_(?:hull_structure|component_review|approved_artwork)\.py)$/.test(p)))tests.add('tests/scs-catalogue.test.mjs');
 if(paths.some(p=>/^(?:scripts\/scs-catalogue\/(?:component-library|source-artwork)\.py|assets\/scs-catalogue\/component-artwork-reviews\.json|tests\/scs-catalogue\/test_component_library\.py)$/.test(p)))tests.add('tests/scs-catalogue.test.mjs');
 if(paths.some(p=>/^(?:scripts\/scs-catalogue\/audit-source-artwork\.py|tests\/scs-catalogue\/test_source_artwork_audit\.py)$/.test(p)))tests.add('tests/scs-catalogue.test.mjs');
 if(paths.some(p=>/^(?:scripts\/scs-catalogue\/(?:compact_scs|compact-sheet|ship-sheet-data|compose)\.py|shared\/(?:compact-scs|hull-registry)\.mjs|tests\/scs-catalogue\/test_compact_scs\.py|tests\/compact-scs\.test\.mjs)$/.test(p))) {
  tests.add('tests/scs-catalogue.test.mjs'); tests.add('tests/compact-scs.test.mjs');
 }
 if(paths.some(p=>/^(?:scripts\/scs-catalogue\/(?:build-component-type-definitions|component-types|compose)\.py|shared\/scs-component-types\.mjs|assets\/scs-catalogue\/component-type-definitions\.json|tests\/scs-catalogue\/test_component_type_definitions\.py|tests\/scs-component-types\.test\.mjs)$/.test(p))) {
  tests.add('tests/scs-catalogue.test.mjs'); tests.add('tests/scs-component-types.test.mjs');
 }
 if(paths.some(p=>/^(?:scripts\/scs-catalogue\/catalogue-component-types\.py|tests\/scs-catalogue\/test_component_type_catalogue\.py|docs\/scs-sheet-migration\/component-types\/)/.test(p)))tests.add('tests/scs-catalogue.test.mjs');
 if(paths.some(p=>/^(?:scripts\/scs-catalogue\/(?:audit-sheet-migration\.py|export-migration-registry\.mjs)|tests\/scs-catalogue\/test_sheet_migration_audit\.py)$/.test(p)))tests.add('tests/scs-catalogue.test.mjs');
 if(paths.some(p=>p==='scripts/scs-catalogue/migrate-preserved-sheet.py' ||
  p==='tests/scs-catalogue/test_preserved_migration.py' ||
  p.startsWith('docs/scs-sheet-migration/stage-4/') ||
  /^shared\/ships\/raider\/raider-battlewagon-v3-2e-sf(?:-scs)?\.mjs$/.test(p) ||
  p==='public/images/raider-battlewagon-v4-schematic.svg' || p==='shared/scs-sheet-presentations.mjs')) {
  tests.add('tests/scs-catalogue.test.mjs'); tests.add('tests/compact-scs.test.mjs');
  tests.add('tests/scs-sheet-presentations.test.mjs');
 }
 if(paths.some(p=>p==='scripts/scs-catalogue/migrate-bulk-sheets.py' ||
  p==='scripts/scs-catalogue/migrate-bulk-systems.py' || p==='scripts/scs-catalogue/promote-bulk-sheets.py' ||
  p==='shared/scs-preserved-presentations.json' || p==='src/ScsArtwork.jsx' ||
  p==='tests/scs-catalogue/test_bulk_migration.py' || p==='tests/compact-scs-cells.test.mjs' ||
  p.startsWith('docs/scs-sheet-migration/stage-5/'))) {
  tests.add('tests/scs-catalogue.test.mjs'); tests.add('tests/compact-scs.test.mjs'); tests.add('tests/compact-scs-cells.test.mjs');
 }
 if(shipSheetTests)tests.add('tests/ship-sheet-data.test.mjs');
 if(paths.some(p=>/^(?:assets\/scs-catalogue\/custom-artwork(?:\.json|\/)|tests\/scs-catalogue\/test_card_approvals\.py$)/.test(p)))tests.add('tests/scs-catalogue.test.mjs');
 if(paths.some(p=>/^(?:shared\/(?:freedom-refit-weapon-rules|battle-ai-combat)\.mjs|shared\/weapons\/freedom-refit-cards\.mjs|src\/(?:FleetSetup|WeaponActions)\.jsx)$/.test(p)))for(const name of ['blast-cannons','blast-ui-render','freedom-refit-weapon-rules','battle-ai-combat'])tests.add('tests/'+name+'.test.mjs');
 if(paths.some(p=>p.startsWith('shared/ships/confederation/')||p.includes('confederation-constellation')||p.includes('confederation-weapon-profiles'))){
  for(const suite of ['registration','battle','scs','weapons','propulsion','shields','source'])tests.add('tests/confederation-constellation-'+suite+'.test.mjs');
 }
 if(paths.some(p=>/^(?:shared\/battle-year\.mjs|tests\/battle-year\.test\.mjs)$/.test(p)))tests.add('tests/battle-year.test.mjs');
 if(paths.some(p=>/^(?:shared\/(?:later-tier-defence|interception-policy|weapon-interception|ballistic-weapons|fighter-defensive-fire|fighter-ship-combat|fighter-ship-tier|fighter-combat|weapon-mode-profile|vorlon-modern-weapons|automated-battle)\.mjs|tests\/shared-weapon-coordination\.test\.mjs)$/.test(p)))tests.add('tests/shared-weapon-coordination.test.mjs');
 if(paths.some(p=>/^(?:scripts\/stage3-installed-mechanics\.mjs|tests\/stage3-installed-mechanics\.test\.mjs)$/.test(p)))tests.add('tests/stage3-installed-mechanics.test.mjs');
 if(paths.some(p=>/^(?:shared\/(?:starbase-rules|weapon-targeting|vorchan-damage|guided-combat|vorchan-tier-adjudicator|beam-damage)\.mjs|tests\/lightning-called-shots\.test\.mjs)$/.test(p)))tests.add('tests/lightning-called-shots.test.mjs');
 if(paths.some(p=>/^(?:shared\/(?:captured-pilot-battle|fighter-tractor-capture|battle-tractors|carrier-operations|carrier-bay-operations|hangar-bays|fighter-hangar|partial-fighter-launch|battle-movement-phase|battle-command-movement|battle-phase-actors|battle-phase-commands|automated-battle|vorchan-damage|battle-view)\.mjs|src\/FighterActions\.jsx|tests\/captured-pilot-battle\.test\.mjs)$/.test(p)))tests.add('tests/captured-pilot-battle.test.mjs');
 if(paths.some(p=>/^(?:tests\/stage3e-cross-faction\.test\.mjs|shared\/(?:advanced-defences|later-tier-defence|fighter-ballistic|weapon-mode-profile|captured-pilot-battle|starbase-rules|weapon-targeting)\.mjs)$/.test(p)))tests.add('tests/stage3e-cross-faction.test.mjs');
 if(paths.some(p=>/^(?:shared\/(?:ablative-reserves|regenerative-shields|adaptive-armour|weapon-types|advanced-fire-resolution|vorchan-damage|vorchan-tier-adjudicator)\.mjs|tests\/confederation-defence-mechanics\.test\.mjs)$/.test(p)))tests.add('tests/confederation-defence-mechanics.test.mjs');
 if(paths.some(p=>/^(?:shared\/(?:confederation-constellation-test|confederation-rules|burst-beam-resolution|terrain-hazard-events|beam-damage|ballistic-flash|ballistic-ship-tier|ballistic-ship-impact|ballistic-profiles|ballistic-battle|flash-damage|fire-orders|weapon-targeting|guardian-array|vorchan-damage)\.mjs|shared\/weapons\/confederation-(?:photon-torpedo|em-missile)\.mjs|tests\/confederation-constellation-battle\.test\.mjs)$/.test(p)))tests.add('tests/confederation-constellation-battle.test.mjs');
 if(paths.some(p=>/^shared\/(?:interceptor-rules|guardian-array|advanced-defences)\.mjs$/.test(p)))tests.add('tests/confederation-runtime.test.mjs');
 if(paths.some(p=>/^(?:shared\/(?:confederation-torpedoes|ballistic-weapons)\.mjs|tests\/confederation-torpedoes\.test\.mjs)$/.test(p)))tests.add('tests/confederation-torpedoes.test.mjs');
 if(paths.some(p=>/^(?:research\/confederation\/constellation-test-profile\.json|shared\/confederation-weapon-profiles\.mjs|tests\/confederation-constellation-source\.test\.mjs)$/.test(p)))tests.add('tests/confederation-constellation-source.test.mjs');
 if(paths.some(p=>/^(?:research\/confederation\/.+|tests\/confederation-baseline\.test\.mjs)$/.test(p)))tests.add('tests/confederation-baseline.test.mjs');
 if(paths.some(p=>/^(?:shared\/(?:federation-constellation-propulsion|warp-drive|battle-warp|impulse-drive|staged-movement|movement-rules)\.mjs|tests\/federation-constellation-propulsion\.test\.mjs)$/.test(p)))tests.add('tests/federation-constellation-propulsion.test.mjs');
 if(paths.some(p=>/^(?:shared\/warp-drive\.mjs|tests\/warp-drive\.test\.mjs)$/.test(p)))tests.add('tests/warp-drive.test.mjs');
 if(paths.some(p=>/^(?:shared\/(?:fighter-shield-configuration|fighter-prebattle-options|fighter-weapons|fighter-support|vorlon-fighter-petals|fighter-catalog|battle-command-power)\.mjs|src\/PowerActions\.jsx)$/.test(p))) {
  for(const n of ['confederation-fighter-shields','fighter-support','fighter-combat','vorlon-fighter-petals'])tests.add('tests/'+n+'.test.mjs');
 }
 if(paths.some(p=>/^(?:shared\/(?:confederation-(?:sensors|weapon-profiles)|advanced-sensors|aegis-sensor-pods|elint|battle-command-ew|ship-damage-dice)\.mjs|tests\/advanced-fire-resolution\.test\.mjs)$/.test(p))) {
  tests.add('tests/confederation-runtime.test.mjs');
  tests.add('tests/advanced-fire-resolution.test.mjs');
 }
 if(paths.some(p=>/^(?:shared\/(?:battle-warp|impulse-drive|regenerative-combat|advanced-ship-state|battle-command-power|ship-condition|manoeuvre-thrusters|movement-options|guided-combat|ballistic-ship-impact|fighter-ship-combat|flash-damage|automated-battle|weapon-resolution|weapon-targeting|starbase-rules)\.mjs|tests\/confederation-runtime\.test\.mjs|src\/(?:ConfederationPowerActions|PowerActions)\.jsx)$/.test(p)))tests.add('tests/confederation-runtime.test.mjs');
 if(paths.some(p=>/^(?:shared\/(?:permanent-power-loss|ship-condition|advanced-ship-state|advanced-defences|command-systems|vorchan-damage|vorchan-tier-adjudicator|guided-combat|fighter-ship-combat|burst-beam-rules|self-repair|weapon-readiness|weapon-resolution|guided-criticals|jump-operations|ballistic-ship-impact|ballistic-ship-tier|ballistic-craft-impact|confederation-em-fighter|automated-battle|ballistic-weapons|ballistic-profiles)\.mjs|shared\/weapons\/confederation-(?:ionic-rocket-pod|em-missile)\.mjs|tests\/confederation-power-loss\.test\.mjs)$/.test(p)))tests.add('tests/confederation-power-loss.test.mjs');
 if(paths.some(p=>/^(?:shared\/(?:regenerative-combat|guided-combat)\.mjs|src\/GuidedCombat\.jsx|tests\/confederation-shield-facing\.test\.mjs)$/.test(p)))tests.add('tests/confederation-shield-facing.test.mjs');
 if(paths.some(p=>/^(?:shared\/(?:campaign-[^/]+|ship-condition|critical-repair)\.mjs|worker\/campaign-[^/]+\.mjs|tests\/campaign-stage7[^/]*\.test\.mjs)$/.test(p)))for(const n of ['campaign-stage7','campaign-stage7-catalogue'])tests.add('tests/'+n+'.test.mjs');
 if(paths.some(p=>/^(?:shared\/campaign-[^/]+\.mjs|worker\/campaign-[^/]+\.mjs|tests\/campaign-stage9[^/]*\.test\.mjs)$/.test(p)))tests.add('tests/campaign-stage9.test.mjs');
 // Economy tests are core tests only; no separate workflow or merge-gate job.
 if(paths.some(p=>/^(?:shared\/campaign-[^/]+\.mjs|worker\/campaign-[^/]+\.mjs|tests\/campaign-stage8[^/]*\.test\.mjs)$/.test(p)))for(const n of ['campaign-stage8','campaign-stage8-catalogue'])tests.add('tests/'+n+'.test.mjs');
 // Campaign tests are core tests only; no separate workflow or merge-gate job.
 if(paths.some(p=>/^(?:shared\/campaign-[^/]+\.mjs|worker\/campaign-[^/]+\.mjs|worker\/automated-game\.mjs|tests\/campaign-stage6[^/]*\.test\.mjs)$/.test(p)))for(const n of ['campaign-stage6','campaign-stage6-craft','campaign-stage6-engine'])tests.add('tests/'+n+'.test.mjs');
 // Core test only: no standalone specialist workflow or merge-gate job.
 if(paths.some(p=>/^(?:shared\/historical-reactor-refits\.mjs|tests\/historical-reactor-refits\.test\.mjs)$/.test(p)))tests.add('tests/historical-reactor-refits.test.mjs');
 // Ordinary Worker edits retain API/version checks, not a historical benchmark.
 if(paths.some(p=>/^worker\/.+\.mjs$/.test(p)))for(const n of ['worker-smoke','automated-api','worker-ship-data-version'])tests.add('tests/'+n+'.test.mjs');
 if(paths.some(p=>/^(?:ship-imports-prepared\/centauri-(?:seltat|leevan|soladon)[^/]*\/[^/]+|docs\/centauri-phase9h-source\.json|shared\/(?:minefield-scenario|operations-initialisation|battle-minefield|carrier-operations|breaching-pod-rules|variant-deployment|mass-driver-combat)\.mjs|tests\/centauri-stage4b5-acceptance\.test\.mjs)$/.test(p)))tests.add('tests/centauri-stage4b5-acceptance.test.mjs');
 if(paths.some(p=>/^(?:shared\/(?:fleet-setup|hangar-bays)\.mjs|shared\/ships\/raider\/raider-strike-carrier[^/]*\.mjs|ship-imports\/raider-strike-carrier[^/]*\/.+|tests\/raider-strike-carrier\.test\.mjs)$/.test(p)))tests.add('tests/raider-strike-carrier.test.mjs');
 return {jobs:[...new Set(jobs)],groups:[...new Set(matched.filter(s=>s.group).map(s=>s.group))],tests:[...tests].sort()};
}

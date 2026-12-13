// Explicit change-to-test dependencies, independent of source/test basename matching.
// Rules are additive: a mixed PR receives the union, never the last matched domain.
// Keep expensive fleet acceptance and full-browser suites on the existing manual route.
const entry=(domain,paths,tests)=>Object.freeze({domain,paths,tests:tests.split(' ').filter(Boolean)});
export const DOMAIN_DEPENDENCIES=Object.freeze([
 entry('weapon-charge-display',/^(?:src\/(?:WeaponActions\.jsx|WeaponChargeStatus\.jsx|weapon-charge-display\.mjs)|shared\/weapon-(?:rate-of-fire|readiness)\.mjs|tests\/plasma-charge-cycle\.test\.mjs)$/,'plasma-charge-cycle weapon-resolution weapon-targeting'),
 entry('tactical-graphics',/^src\/(?:tactical-graphics\.mjs|TacticalGraphicsSelect\.jsx|terrain-model-layer\.js|Map3D\.jsx)$/,'tactical-graphics terrain-model-layer'),
 entry('battle-music',/^src\/(?:music-playback\.mjs|useBattleMusic\.jsx|main\.jsx)$/,'music-playback'),
 entry('battle-year',/^(?:shared\/battle-year\.mjs|src\/(?:LobbyScreen|BattleSetupPanel|FleetSetup)\.jsx|worker\/(?:lobby-routes|staging-routes|private-fleet|automated-game)\.mjs)$/,'battle-year fleet-setup automated-api private-fleet'),
 entry('historical-reactor-refits',/^(?:shared\/(?:historical-reactor-refits|hull-registry|weapon-catalog)\.mjs|src\/ShipSystems\.jsx|shared\/showcase-sheets\.mjs|scripts\/audit-ship-bundles\.mjs)$/,'historical-reactor-refits guided-combat'),
 entry('first-one-armour',/^shared\/advanced-armour\.mjs$/,'first-one-armour-completion first-one-fighter-armour first-one-module-separation vorlon-armour-stage2d vorlon-destroyer-source-combat vorlon-activation-blockers molecular-disruptor-combat shock-cannon-integration shock-cannon-rules adaptive-armour ship-missile-technology ballistic-craft-impact ballistic-integration boarding-battle boarding-eligibility boarding-rules grappling-claw-lifecycle grappling-claw-rules tractor-beams battle-tractors narn-burst-replay guided-combat'),
 entry('first-one-sensors',/^shared\/advanced-sensors\.mjs$/,'first-one-sensor-completion first-one-module-separation first-one-technology vorlon-technology-stage2c advanced-defences jammers elint multiple-sensors white-star-defence-integration battle-chameleon chameleon-sensors chameleon-combat chameleon-private-workflow chameleon-interactive-research guided-combat ballistic-integration ballistic-craft-impact vorlon-destroyer-source-combat'),
 entry('first-one-repair',/^shared\/(?:self-repair|structure-self-repair|battle-structure-repair|repair-restoration)\.mjs$/,'self-repair battle-self-repair critical-repair structure-self-repair repair-draft advanced-defences multiple-sensors dual-command-systems hangar-bays vorlon-power-stage2 vorlon-destroyer-source-combat battle-ai-specialists guided-combat'),
 entry('first-one-environment',/^shared\/(?:terrain-hazards|terrain-hazard-events|dark-matter-battle|terrain-unit-profile)\.mjs$/,'first-one-environment terrain-hazards first-one-environment-completion advanced-defences battle-scenarios guided-combat ballistic-integration fighter-ew advanced-movement-integration'),
 entry('first-one-hyperspace',/^shared\/(?:hyperspace-[^/]+|battle-hyperspace-[^/]+)\.mjs$/,'first-one-hyperspace-resistance hyperspace-currents hyperspace-interactions first-one-hyperspace-hazards hyperspace-waveform-battle hyperspace-rapids-battle hyperspace-whirlpool-battle hyperspace-craft-hazards hyperspace-scenario-setup advanced-movement-integration first-one-environment-completion vorlon-destroyer-source-combat'),
 entry('first-one-specialist',/^(shared\/(?:first-one-[^/]+|advanced-jump-recharge|special-dimensional-drives|shadow-[^/]+|specialist-combat-state|guided-criticals|beam-damage|flash-damage)\.mjs|src\/(?:CriticalActions|RepairActions)\.jsx)$/,'first-one-technology first-one-fo7 first-one-supplementary first-one-release-policy advanced-jump-recharge special-dimensional-drives shadow-equipment shadow-weapon-rules specialist-combat-integration guided-combat vorchan-damage'),
 entry('model-facing',/^(shared\/ship-assets\.mjs|src\/showcase-model-geometry\.js)$/,'ship-assets'),
 entry('meteor-swarm-combat',/^(?:shared\/(?:terrain-meteor-(?:defence|strikes)|terrain-hazards|battle-command-(?:movement|dispatch)|battle-automatic-phases|automated-battle|battle-passive|battle-view|chameleon-interactive-research|weapon-effects)\.mjs|src\/(?:BattleActions|WeaponEffects)\.jsx|src\/weapon-effects-3d\.js|tests\/terrain-meteor-strikes\.test\.mjs)$/,'terrain-meteor-strikes terrain-hazards guided-combat battle-dice weapon-effects'),
 entry('meteor-swarm-visuals',/^(?:src\/meteor-swarm-object\.js|shared\/terrain-(?:meteor-swarm|debris)\.mjs|src\/terrain-model-layer\.js|tests\/meteor-swarm-object\.test\.mjs|tests\/fixtures\/meteor-swarm\.(?:html|js)|public\/models\/terrain\/asteroid-rocks\.(?:json|glb\.gz))$/,'meteor-swarm-object terrain-model-layer'),
 entry('model-loading',/^src\/(?:model-loaders\.js|terrain-model-layer\.js|model-lease-cache\.mjs)$/,'model-loader model-lease-cache'),
 entry('shadow-integration',/^shared\/(?:shadow-[^/]+|specialist-combat-state)\.mjs$/,'shadow-diffusers shadow-fighter-bombs shadow-fighter-stage7-adapters shadow-outpost shadow-phased-weapons shadow-phasing shadow-primordial-adapters shadow-primordial shadow-slicer shadow-special-adapters shadow-special-scenarios telepathic-attacks shadow-stage10a-telepathy shadow-stage10b-autonomous shadow-stage10c-cloud shadow-stage12-acceptance shadow-stage13-corrections shadow-stage1 shadow-stage6-weapons shadow-patrol-source-acceptance shadow-destroyer-source-acceptance shadow-capital-family-stage3 shadow-integrated-fleet-stage4 shadow-primordial-battle-cruiser-stage6 shadow-stage8-enhancements'),
 entry('preview-geometry',/^src\/showcase-model-geometry\.js$/,'showcase-model-geometry'),
 entry('shadow-model-consolidation',/^(?:shared\/(?:ship-assets\.mjs|model-imports\.json)|src\/(?:showcase-model-geometry\.js|Map3D\.jsx)|scripts\/model-import-review\.mjs|public\/models\/ships\/shadow-(?:patrol|battle|double)-cruiser\.glb\.gz)$/,'shadow-model-integration-stage5 shadow-stage13-corrections shadow-patrol-source-acceptance visual-size-catalogue showcase-model-geometry model-registry model-replacement'),
 entry('map-facing',/^shared\/ship-facing\.mjs$/,'ship-assets map-camera'),
 entry('planet-animation',/^(?:src\/(?:terrain-model-layer|dust-cloud-object|planet-atmosphere-placement|gravity-flow-object|energy-cloud-objects|hyperspace-rapids-object|hyperspace-waveform-object|hyperspace-whirlpool-object|black-hole-object|earth-render-profile)\.js|shared\/terrain-(?:dust|debris|models|gravity-flow|energy-clouds|hyperspace-rapids|hyperspace-waveforms|hyperspace-whirlpool)\.mjs|public\/models\/terrain\/high\/.+)$/,'terrain-model-layer terrain-models model-loader'),
 entry('model-scale',/^(?:shared\/visual-size-catalogue\.mjs|shared\/model-imports\.json|shared\/ships\/shadows?\/[^/]+\.mjs|scripts\/audit-visual-sizes\.mjs)$/,'visual-size-catalogue showcase-model-geometry'),
 entry('viewer-input',/^src\/viewer-wheel\.mjs$/,'viewer-wheel'),
 entry('jump-point-visuals',/^(?:shared\/jump-point-visuals\.mjs|src\/(?:jump-point-effects-3d\.js|JumpPoint2D\.jsx|DimensionalBattle\.jsx|Map[23]D\.jsx)|public\/images\/effects\/gold-jump-vortex-v1\.jpg|tests\/jump-point-visuals\.test\.mjs)$/,'jump-point-visuals vorchan-operations map-unit-scene dimensional-battle-controller'),
 entry('map-presentation',/^(src\/(Map[23]D\.jsx|map-unit-scene\.mjs)|shared\/(map-camera|map-unit-layout)\.mjs)$/,'map-camera map-unit-scene map-environment planet-cracker-scenario-ui'),
 entry('map-environment',/^(shared\/map-environment\.mjs|src\/(?:ScenarioMapOverlay|BattleSetupPanel)\.jsx)$/,'map-environment planet-cracker-scenario-ui'),
 entry('setup-panel',/^src\/BattleSetupPanel\.jsx$/,'fleet-setup'),
 entry('weapon-visuals',/^(shared\/weapon-effects\.mjs|src\/(?:WeaponEffects\.jsx|weapon-effects-3d\.js))$/,'weapon-effects'),
 entry('movement-primitives',/^shared\/(movement-rules|advanced-movement|movement-options|manoeuvre-thrusters|speed-integration|staged-movement|sustained-movement-history|bio-movement-options|vorchan-stage-server|battle-ai-speed)\.mjs$/,'movement-rules advanced-movement map-camera shadow-destroyer-movement'),
 entry('movement-integration',/^(shared\/(battle-movement-phase|battle-command-movement|battle-tractors)\.mjs|src\/MovementActions\.jsx)$/,'movement-rules advanced-movement guided-combat battle-phase-registry hyperspace-currents'),
 entry('movement-rules-integration',/^shared\/(movement-options|staged-movement|speed-integration)\.mjs$/,'guided-combat hyperspace-currents'),
 entry('initiative',/^shared\/(battle-initiative|fleet-initiative|initiative-sequence|command-systems|roll-presentation)\.mjs$/,'fleet-initiative initiative-sequence'),
 entry('electronic-warfare',/^(shared\/(elint|close-combat-ew|battle-ew-phase|battle-command-ew|sensor-arrays|chameleon-sensors)\.mjs|src\/(?:ElintActions|CloseCombatActions)\.jsx)$/,'elint close-combat-ew weapon-targeting guided-combat'),
 entry('weapon-catalogue',/^shared\/(weapons\/.+\.mjs|weapon-(catalog|types|modes|behaviours)\.mjs|advanced-weapon-profiles\.mjs|imported-weapons\.mjs)$/,'weapon-types weapon-modes weapon-behaviours weapon-targeting weapon-resolution fire-orders'),
 entry('weapon-targeting',/^(shared\/(weapon-targeting|weapon-readiness|fire-orders)\.mjs|src\/WeaponActions\.jsx)$/,'weapon-targeting fire-orders guided-combat shadow-primordial-battle-cruiser-stage6'),
 entry('weapon-resolution',/^shared\/(weapon-resolution|advanced-fire-resolution|vorlon-modern-weapons|ship-damage-dice|burst-beam-resolution|ballistic-ship-tier|ballistic-profiles|ballistic-battle|ship-missile-technology|energy-mine-battle|pulse-target-interface)\.mjs$/,'weapon-resolution weapon-targeting fire-orders guided-combat'),
 entry('combat-integration',/^shared\/(battle-command-combat|battle-combat-phase|guided-combat|vorlon-combat-bridge)\.mjs$|^src\/GuidedCombat\.jsx$/,'fire-orders weapon-targeting weapon-resolution guided-combat fighter-combat vorchan-damage battle-phase-registry'),
 entry('damage-and-criticals',/^shared\/(vorchan-damage|vorchan-tier-adjudicator|critical-modifiers|ship-condition|ablated-armour|advanced-defences|shield-decisions|reactor-survival)\.mjs$/,'vorchan-damage guided-combat ship-traits weapon-resolution'),
 entry('power',/^(shared\/(battle-command-power|jump-power|advanced-ship-state|vorlon-power)\.mjs|src\/PowerActions\.jsx)$/,'guided-combat battle-phase-registry vorlon-power-stage2'),
 entry('black-hole-battlefield',/^(?:shared\/(?:black-hole-battlefield|battle-initialisation)\.mjs|worker\/(?:game-access|lobby-routes|staging-routes)\.mjs|src\/(?:FleetSetup|TerrainHazardSetup)\.jsx)$/,'terrain-editor terrain-stage3 terrain-model-layer map-environment hyperspace-scenario-setup fleet-setup automated-api worker-smoke'),
 entry('terrain',/^(shared\/(terrain-[^/]+|dark-matter-battle|hyperspace-currents|planet-cracker-battle|battle-command-movement|hyperspace-scenario-setup)\.mjs|src\/(?:TerrainHazardSetup|Map[23]D|PlanetCrackerSetup)\.jsx|src\/terrain-model-layer\.js|worker\/lobby-routes\.mjs)$/,'terrain-hazards terrain-editor terrain-models terrain-stage3 first-one-environment-completion hyperspace-currents hyperspace-scenario-setup map-environment movement-rules planet-killer-stage5'),
 entry('fighters',/^(shared\/(fighter-(combat|orders|targeting|weapons|advanced-defences)|centauri-combat-data|small-craft-pulse)\.mjs|src\/FighterActions\.jsx)$/,'fighter-combat fighter-catalog fire-orders battle-dice'),
 entry('asturias-deployment',/^shared\/asturias-deployment\.mjs$/,'asturias-deployment fleet-setup private-fleet automated-api'),
 entry('centauri-phase9a-registration',/^(?:shared\/(?:cargo-rules|combat-flyers)\.mjs|shared\/ships\/centauri\/centauri-(?:civilian-freighter-v1-2e-rp2|orto-v3-2e-wcr|virlisi-v3-2e-s8)(?:-scs)?\.mjs|ship-imports\/ship\.schema\.json)$/,'centauri-phase9a-registration cargo-rules cargo-battle-integration lakrit-assault-shuttle lakrit-carrier-integration ship-import-schema'),
 entry('hangars-and-boarding',/^(shared\/(carrier-[^/]+|hangar-[^/]+|small-craft-(state|movement)|breaching-pod-[^/]+|grappling-claw-[^/]+|flyer-shuttle|flyer-fire|cargo-rules|vorchan-operations|operations-initialisation|battle-command-operations|jump-operations|crew-rules|recovery-objects)\.mjs|src\/OperationsActions\.jsx)$/,'hangar-bays cargo-rules fighter-catalog guided-combat fleet-setup'),
 entry('dice',/^(shared\/(dice|battle-dice)\.mjs|src\/(?:DiceRequest|AnimatedDice)\.jsx)$/,'battle-dice fleet-initiative'),
 entry('battle-orchestration',/^(shared\/(automated-battle|battle-phase-(data|registry|actors|commands|automatic)|battle-command-dispatch|battle-automatic-phases|battle-initialisation|battle-state-access|battle-view|battle-passive)\.mjs|src\/BattleActions\.jsx)$/,'battle-phase-registry guided-combat fleet-setup battle-dice automated-api shadow-stage10a-telepathy'),
 entry('ai',/^shared\/(battle-ai(?:-[^/]+)?|opponent-behaviour)\.mjs$/,'battle-ai ai-battle-simulation shadow-integrated-fleet-stage4'),
 entry('centauri-upgraded-unreliable',/^(?:shared\/(?:centauri-stage4-source|unreliable-systems|system-critical-outcomes|battle-unreliable|pre-existing-damage|battle-initialisation|automated-battle|battle-movement-phase)\.mjs|ship-imports\/centauri-(?:centaurum|optine|talvan)-upgraded[^/]*\/ship\.json|shared\/ships\/centauri\/centauri-(?:centaurum|optine|talvan)-upgraded[^/]*\.mjs)$/,'centauri-stage4-source centauri-phase9e-registration unreliable-systems battle-unreliable weapon-misfire pre-existing-damage guided-combat ship-traits'),
 entry('centauri-stage3-source',/^(shared\/centauri-stage3-source\.mjs|ship-imports\/centauri-(?:strela|equata)[^/]*\/ship\.json|shared\/ships\/centauri\/centauri-(?:strela|equata)[^/]*\.mjs)$/,'centauri-stage3-source fleet-setup elint'),
 entry('centauri-historical-fighter-source',/^(shared\/centauri-historical-fighter-(?:source|registration)\.mjs|fighter-imports\/centauri\/[^/]+\/source-review\.json|public\/images\/centauri-(?:glaive|phalan)[^/]*\.svg)$/,'centauri-historical-fighters-stage2 centauri-phase9c-registration fighter-catalog fleet-setup'),
 entry('fleet-catalogue',/^(shared\/(fleet-setup|ship-catalog|hull-registry|fighter-catalog|ship-traits|ship-enhancement-rules)\.mjs|src\/FleetSetup\.jsx)$/,'fleet-setup fighter-catalog ship-traits planet-cracker-scenario-ui shadow-integrated-fleet-stage4 centauri-historical-fighters-stage2'),
 entry('persistence',/^worker\/(battle-persistence|game-access|game-routes|staging-routes|lobby-routes)\.mjs$|^migrations\/.+\.sql$/,'battle-persistence automated-api worker-smoke'),
 entry('api',/^worker\/(index|account-routes|auth)\.mjs$/,'worker-smoke automated-api battle-persistence'),
]);
const exemptShared=new Set(['shared/imported-ships.mjs','shared/model-imports.json','shared/tactical-variant-manifest.mjs','shared/gpu-variant-manifest.mjs','shared/ship-races.mjs','shared/showcase-sheets.mjs','shared/small-craft-card.mjs','shared/ship-activation.mjs','shared/ship-activation-registry.mjs','shared/imported-ship-serialization.mjs']);
// Direct test imports supplement the explicit integration mapping for runtime
// code. Do not expand a model registry or source-only hull import into a
// transitive, fleet-wide dependency scan.
const directScanExempt=new Set(['shared/ship-assets.mjs','shared/visual-size-catalogue.mjs','src/showcase-model-geometry.js','src/showcase-camera.js','shared/ship-catalog.mjs','shared/hull-registry.mjs','shared/fighter-catalog.mjs']);
export function directImportPaths(paths){
 return paths.filter(p=>/^(shared|worker|src)\/.+\.(mjs|js|jsx)$/.test(p)&&!p.startsWith('shared/ships/')&&!exemptShared.has(p)&&!directScanExempt.has(p));
}
const exemptUI=new Set(['src/VorchanShowcase.jsx','src/ModelViewport.jsx','src/ShowcaseSheet.jsx','src/showcase-camera.js','src/model-loaders.js','src/style.css']);
export function domainTestPlan(paths){
 const domains=new Set(),tests=new Set(),unmapped=new Set(),unmappedUI=new Set();
 for(const p of paths){
  const matches=DOMAIN_DEPENDENCIES.filter(d=>d.paths.test(p));
  for(const d of matches){domains.add(d.domain);for(const t of d.tests)tests.add('tests/'+t+'.test.mjs');}
  // Data-only hull imports retain their own source-review gate. New or unknown
  // runtime rules must not silently receive syntax-only validation.
  if(!matches.length&&/^(shared|worker)\/.+\.(mjs|js)$/.test(p)&&!p.startsWith('shared/ships/')&&!exemptShared.has(p))unmapped.add(p);
  if(!matches.length&&/^src\/.+\.(jsx|js|mjs)$/.test(p)&&!exemptUI.has(p))unmappedUI.add(p);
 }
 if(unmapped.size){
  domains.add('unmapped-runtime');
  for(const t of ['battle-phase-registry','guided-combat','automated-api'])tests.add('tests/'+t+'.test.mjs');
 }
 if(unmappedUI.size)domains.add('unmapped-ui');
 return {domains:[...domains].sort(),tests:[...tests].sort(),unmapped:[...unmapped].sort(),unmappedUI:[...unmappedUI].sort()};
}

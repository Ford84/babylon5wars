// Automatic specialist coverage belongs to the central planner.
// Heavy historical comparisons and candidate generation are opt-in, except
// the dedicated GPU compression pipeline when its own implementation changes.
const entry=(id,paths,tests='',group=null)=>Object.freeze({id,paths,tests:tests.split(' ').filter(Boolean),group});
export const SPECIALISTS=Object.freeze([
 entry('jump-point-visuals',/^(?:shared\/jump-point-visuals\.mjs|src\/(?:jump-point-effects-3d\.js|JumpPoint2D\.jsx|DimensionalBattle\.jsx)|public\/images\/effects\/gold-jump-vortex-v1\.jpg|tests\/(?:jump-point-visuals\.test\.mjs|fixtures\/jump-point\.(?:html|jsx))|scripts\/jump-point-browser\.mjs)$/,'jump-point-visuals','tactical'),
 entry('first-one-dimensional',/^(shared\/(?:first-one-[^/]+|dimensional-[^/]+|special-dimensional-drives|vortex-scatter|advanced-jump-recharge|specialist-combat-state|shadow-[^/]+)\.mjs|worker\/(?:dimensional-game|private-fleet|automated-game)\.mjs|src\/(?:DimensionalBattle|FleetSetup|OperationsActions)\.jsx|tests\/(?:first-one-[^/]+|dimensional-[^/]+|vortex-scatter|special-dimensional-drives|advanced-jump-recharge|specialist-combat-integration|shadow-[^/]+)\.test\.mjs|scripts\/first-one-dimensional-browser\.mjs|\.github\/workflows\/first-one-dimensional-acceptance\.yml)$/,'first-one-release-policy dimensional-combat dimensional-battle-controller dimensional-worker dimensional-worker-persistence vortex-scatter shadow-diffusers shadow-fighter-bombs shadow-fighter-stage7-adapters shadow-medium-fighter-stage2 shadow-capital-family-stage3 shadow-outpost shadow-phased-weapons shadow-phasing shadow-primordial-adapters shadow-primordial shadow-stage8-enhancements shadow-slicer shadow-special-adapters shadow-special-scenarios telepathic-attacks shadow-stage10a-telepathy shadow-stage10b-autonomous shadow-stage10c-cloud shadow-stage12-acceptance shadow-stage1 shadow-stage6-weapons'),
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
 entry('animated-planets',/^(?:src\/(?:terrain-model-layer\.js|earth-render-profile\.js|model-loaders\.js|Map3D\.jsx)|shared\/terrain-models\.mjs|public\/models\/terrain\/high\/.+|scripts\/animated-planets-browser\.mjs|tests\/fixtures\/animated-planets\..+)$/,'','animated-planets'),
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
 const matched=SPECIALISTS.filter(s=>paths.some(p=>s.paths.test(p)));
 const jobs=full?[...FULL_SPECIALIST_JOBS,...matched.filter(s=>!s.group).map(s=>s.id)]:matched.filter(s=>!s.group).map(s=>s.id);
 const tests=new Set(matched.flatMap(s=>s.tests.map(n=>'tests/'+n+'.test.mjs')));
 if(paths.some(p=>/^(?:shared\/battle-year\.mjs|tests\/battle-year\.test\.mjs)$/.test(p)))tests.add('tests/battle-year.test.mjs');
 // Core test only: no standalone specialist workflow or merge-gate job.
 if(paths.some(p=>/^(?:shared\/historical-reactor-refits\.mjs|tests\/historical-reactor-refits\.test\.mjs)$/.test(p)))tests.add('tests/historical-reactor-refits.test.mjs');
 // Ordinary Worker edits retain API/version checks, not a historical benchmark.
 if(paths.some(p=>/^worker\/.+\.mjs$/.test(p)))for(const n of ['worker-smoke','automated-api','worker-ship-data-version'])tests.add('tests/'+n+'.test.mjs');
 return {jobs:[...new Set(jobs)],groups:[...new Set(matched.filter(s=>s.group).map(s=>s.group))],tests:[...tests].sort()};
}

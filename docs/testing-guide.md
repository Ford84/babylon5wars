# Testing and deployment — focused checks

**Current policy (16 December 2026):** a ship import is source transcription, reusable mechanical integration, SVG preparation and one independent source double-check. Import and enable together. A model is optional.

- Ship data imports and source-reviewed availability: targeted source/registration, structure, capability and changed-asset checks. Test newly implemented/changed mechanics only. No mandatory complete battle, browser, converter regression or Designer suite.
- Importer/CI maintenance: fast diff, syntax, JSON and directly relevant importer tests.
- Model-only changes: generic technical checks on changed assets/receipts and live dependency validation for deletion. No historical polygon counts, texture composition or original geometry checks as permanent regression constraints. Use generated minimal fixtures for loader algorithms. Historical metrics stay in import records; explicit comparison is only for the actual model being optimised or consolidated.
- Archive model removal is asset maintenance, not a ship-rule import. Mixed changes select the union of relevant rule, code and asset dependencies. Graphics registries do not run historical combat acceptance, and visual renderer edits do not run unrelated movement, terrain damage or Planet-Killer rules.
- Other gameplay changes: directly relevant rule/code tests, including integration tests that exercise shared changes. Even cross-engine or multi-ship changes use the affected-domain union. Full game/browser testing is an explicit manual release diagnostic (or conservative fallback when an exact change scope cannot be established).
- Deployment: build and deploy, without repeating acceptance.

The Consolidated merge gate retains its name and must pass. Manual workflow dispatch retains full regression; do not run it merely to import a ship. A source review declaration is not a test result. Check the actual original SCS/FCS rather than deriving an expected value from the runtime record. Existing historical approvals are retained. See [ship-import-guide.md](ship-import-guide.md).

### Planet-Cracker specialist browser workflow

The separate authenticated Planet-Cracker browser workflow auto-runs only for dedicated scenario logic, scenario UI, Planet-Killer source records, specialist tests/browser script and its own workflow changes. General visual-size, map, fleet and weapon-effect edits use the consolidated scoped gate with focused domain unit regressions (including relevant scenario UI tests for map/setup changes). The complete authenticated Planet-Cracker browser test remains available through workflow dispatch and the manual full regression group. Both Stage 4/5 registered-rules and authenticated browser jobs remain unchanged; the Stage 5 test remains in the registered-rules job. No checks inside the specialist workflow have been removed, and the Consolidated merge gate remains required.

## Historical implementation notes (superseded where inconsistent with the current policy)

The following describes the previous acceptance architecture and preserves historical context; its separate promotion, mandatory preflight and post-merge testing requirements no longer apply to new imports.

Install locked dependencies with npm ci --no-audit --no-fund. Use Node 22 (CI). For a focused test use node --test tests/<relevant>.test.mjs; discover actual filenames with rg --files tests before running.
| Change | Known test files / search |
|---|---|
| Hull records | ship-validation.test.mjs, ship-assets.test.mjs |
| Models | model-registry.test.mjs, asset-audit.test.mjs |
| Weapons | weapon-catalog.test.mjs; search targeting/resolution tests |
| Fighters | fighter-catalog.test.mjs, rutarian-data.test.mjs, fighter-armour-erosion.test.mjs, fighter-special-damage.test.mjs |
| Battle/API | automated-battle.test.mjs, automated-api.test.mjs, worker-smoke.test.mjs |
| UI/SCS | browser smoke test; structural tests alone cannot prove rendering |
Before release: npm run audit:assets && npm test && npm run build. Optional strict asset audit fails on warnings. Do not suppress failures or change assertions merely to pass. Full release regression is distinct from repeating individual ship acceptance.
GitHub regression workflow and Cloudflare production build independently validate main. Confirm actual run conclusion, test counts, pushed commit and Cloudflare build matching that commit. A successful GitHub build is not proof of deployment.
Browser checklist: login, fleet setup, phase progression, model facing/scale, SCS editable artwork and fonts, damage crosses, fighter launch/attack/interception/drop-out/recovery. Record scenario and exact build. Never delete production battles or accounts for testing without explicit approval.
Stage 15: npm run scenario -- --list, --all or a scenario ID. scripts/battle-scenarios.mjs contains deterministic command-level and subsystem scenarios; tests/battle-scenarios.test.mjs checks repeatability. No production database access. Browser checks, full carrier launch/recovery and ELINT battle scenarios remain outstanding.

Efficiency programme: tests/hull-acceptance.test.mjs automatically runs the common data/condition/weapon checks for each playable hull. Retain specific scenario and browser tests; this is not universal gameplay acceptance. npm run profile:models reports model bytes, mesh triangles and image bytes; CI publishes JSON for repeatable comparison. tests/battle-persistence.test.mjs verifies null-safe changed-row updates.

## Revision-based acceptance policy (6 December 2026)
Acceptance certifies tested inputs, not merely a Git commit. Activation consumes existing reviewed evidence; release verifies the integrated build. Keep exact tested commit/run/job, results, review scope and immutable source/record/asset/dependency fingerprints. Evidence can be carried forward only if the relevant inputs and dependencies are demonstrably unchanged. A hash proves identity, not source fidelity or test success. The activation verifier checks source/runtime/asset hashes; new approvals also require a dependency fingerprint and authenticated GitHub workflow/job proof. Existing approvals are migrated unchanged from the reviewed baseline. For historical evidence, inspect diffs from the tested revision and rerun if equivalence is uncertain. Never relabel historical results as a run on the new SHA.

| Change | Minimum checks (in addition to required CI) |
|---|---|
| Activation/evidence only | Activation verifier; exact approved/disabled catalogue IDs and Worker API; fleet selection, points, restrictions and applicable fighter purchase; build/release checks |
| Points, service or deployment data | Source review and affected fleet validation, cost/restriction tests; review changed record fingerprint |
| Hull statistics, systems, arcs or geometry | Source review, affected hull validation, damage/weapon and guided battle tests; editable SCS checks if geometry affected |
| Schematic/editable SVG or fonts | Asset audit, affected real editable SCS/browser checks; shared fonts or renderer changes expand scope |
| Model bytes/configuration | Asset audit, affected real model preview and tactical anchor/facing/scale checks; shared loader changes expand scope |
| Weapon card or shared equipment rules | Relevant weapon/subsystem tests and all dependent hulls/fighters; broad regression if impact unclear |
| Shared combat/phase/state/API rules, lockfile, CI policy or unknown changes | Full regression plus affected acceptance/browser tests and build |
| Documentation only | Review diff/links; no mechanical reacceptance; the always-running focused regression/build still applies |

Dependencies include expanded weapon cards, traits, deployment and fighter/hangar rules, relevant movement/damage/phase logic, SCS renderer/fonts and tactical model loaders/configuration, test harness and toolchain. Separate domain-specific fingerprints where useful; a shared dependency change invalidates all affected evidence. Conservative full regression is the fallback for missing/ambiguous dependency coverage. Never reuse passing evidence after a relevant source/data/asset correction without retesting the affected scope.

For final promotion, batch flags and evidence in one reviewed commit. Run `npm run verify:ship-activation` and focused catalogue, fleet and Worker smoke tests on that exact commit. Compare exact playable IDs with independently approved inventory, including explicit disabled checks; do not derive the expected set from the same runtime flags under test or repeatedly rely on hard-coded totals. Full release regression/build and Cloudflare verification remain required at release.

### CI routing and migration
The central activation registry and evidence store are implemented. The shared reusable CI scope workflow compares the exact integrated PR tree with its base. Only changes to `shared/ship-activations.json`, `shared/ship-acceptance-evidence.json` and recognised Markdown documentation qualify for focused checks. A broad SHA-256 fingerprint of Git tree entries binds all other tracked inputs, including code, data, models, art, tests, lockfile and CI definitions. This is intentionally conservative: new or changed data/assets use full CI, and ambiguous changes, missing history, pushes and manual dispatch fall back to full. The dedicated revision workflow can exercise an individually requested registered hull before promotion.

On an activation-only PR, Simulator regression retains its existing job/check name and always runs the asset audit, registry/asset verifier, changed-approval CI proof, focused catalogue/fleet/fighter/API tests and production build. All eleven specialised workflows report their scope and skip expensive jobs only for the focused classification. Documentation-only changes use the same small suite; full release testing remains mandatory on main. If a required job fails, resolve the cause; do not rerun unchanged acceptance unnecessarily or bypass branch protection. Repository branch protection settings are not modified by this change. The existing Simulator regression job is the always-running gate; continue to require all applicable specialised results for full-scope changes.

For the fast route, merge disabled accepted mechanical inputs first, then open the metadata-only promotion PR. A single PR still containing changes to mechanics, asset files or test harness is deliberately full scope, even if the last commit is a promotion. More granular automatic test invalidation by asset/hull/subsystem remains a potential refinement; the current fingerprint never assumes unmodelled dependencies are unaffected. The guarded commands and exact evidence review process are in [ship-import-guide.md](ship-import-guide.md). No historical test results are relabelled as new run results.

## Consolidated CI (supersedes historical workflow routing above)

The `Simulator regression` workflow preserves the existing `regression` job, classifies the integrated PR tree once, runs the full Node suite once for substantive changes, verifies activation evidence and builds the exact candidate. The consolidated merge gate requires the classifier, core, and every planned converter and browser group to succeed; skipping is valid only when explicitly planned. No branch protection or deployment settings are modified by this migration. Require this gate before merging, including when using repository tools that can bypass ordinary UI checks. The main branch and manual dispatch always run full acceptance. Superseded PR-triggered specialist workflows remain available for manual diagnostics, not as additional required automatic runs. Dedicated ship revision acceptance stays independent and authenticated; the broad acceptance dependency fingerprint is unchanged. Historical evidence is not regenerated from routine PR runs.

Seven permanent coverage areas: core simulation (including movement and traits), ship acceptance (source converter, all playable sheets and distinct candidate/service-period checks), small craft, interface/SCS, tactical graphics, performance, API/persistence. Browser manifest splits ship acceptance into three execution groups for parallelism. Eight browser/performance groups share one plan and the real Worker groups use the same build artifact. Each test invocation retains its own results and screenshots. New factions extend the shared catalogue-driven checks, not a new race-specific workflow by default. Existing special candidate scripts remain unchanged except for the explicit tactical regression-only switch preventing new evidence claims. Model and SCS presentation cases remain human-reviewable, not proof of source fidelity.

| Changed paths | Core | Browser plan |
|---|---|---|
| Documentation only | Focused verification + build | None |
| Activation/evidence only | Focused verification + authenticated prior CI proof + build | None |
| Isolated ship SVG artwork | Full | Ship sheets/candidates, small craft, interface; converter |
| Isolated model GLB/STL assets | Full | Ship sheets/candidates, small craft, interface, tactical, performance |
| Only approved small-craft/showcase presentation modules | Full | Ship sheets/candidates, small craft, interface |
| Any other or mixed runtime changes; unknown paths; workflow/toolchain; main or dispatch | Full | All groups and converter |

These narrow routes are presentation-only and do not narrow the acceptance evidence fingerprint. Keep conservative full testing when unsure; add new route exceptions only with dependency review and tests. Special GPU/mesh generation and dedicated activation workflows are retained. Production deployment verification remains independent; this change does not alter deployment triggers.

### Local pre-commit

Use Node 22, Git, npm, Python with `pip install -r scripts/scs-requirements.txt`, and Playwright Chromium system dependencies (Linux: install using `npx playwright install --with-deps chromium` in a suitable environment). Stage the intended changes, then:

- `npm run preflight -- --plan` shows the staged plan without running tests.
- `npm run preflight:quick` checks the staged diff, changed JS syntax, asset/activation checks, core tests and build. It deliberately omits converter and browser tests; it is not complete acceptance.
- `npm run preflight` also runs the planned converter and browser tests in an isolated temporary detached Git worktree. It creates an unreferenced local snapshot object, never moves or pushes a branch, never uses production credentials or existing local battle database, and cleans up the worktree. Test output is printed; screenshots in the temporary worktree are removed on exit. Node dependencies are installed from the staged lockfile; Playwright is installed at the existing pinned version. Stop the local game server before running browsers on the fixed test ports.
- `npm run preflight:install` opts a local clone into the version-controlled pre-commit hook. Existing custom hook paths are not overwritten; manually integrate the command instead. Connector/API commits do not execute local hooks; use integrated PR CI and verify the gate. The authenticated promotion check is CI-only unless separately run with proper credentials.

No tests were deleted. Historical source/model and manual visual review requirements still apply.

The small-craft tactical browser test now exercises all six stored facings for every registered fighter, Flyer, Larisi and Scion; extent, anchor, mesh count and resolved asset remain invariant. This validates rotational consistency, not the actual sculpted nose direction or artistic accuracy. Local preflight snapshot behaviour is independently tested with a staged/unstaged mismatch and Git hook environment variables.

### Routine model replacement
Follow [model-replacement-guide.md](model-replacement-guide.md) for checksum-bound import, targeted mesh generation, WebGL comparison, fingerprint/activation checks and paired registry updates. Do not reuse stale GPU variants. These checks precede and do not replace the consolidated merge gate or release acceptance.

### Importer transaction regression checks
On source-preparation/registration changes and ship-import PRs, fast validation includes `tests/ship-import-transaction.test.mjs` and `tests/minbari-four-staged-import.test.mjs`. These require a real SHA-256 match on a test-only synthetic PDF, reject missing or mismatched source reviews, verify dry-run non-mutation, central source-review activation, receipt fingerprints, exact archive bytes, prepared-model reuse, and rollback of assets, module writes and review registries. The five original Minbari records and their historical acceptance evidence are checked separately; original PDFs remain outside Git, and synthetic transaction fixtures do not constitute a source review of those ships. The manual full regression still runs every test; no unrelated failures are suppressed.

### Bundle assembly
`tests/assemble-scs-bundles.test.mjs` exercises source digest verification, unreviewed system/mount/arc status, missing/ambiguous fields, exact hit-chart links, duplicate cell and mount rejection, fighter track completeness, historical dependency isolation and non-importable output. It runs in scoped preparation/registration checks together with the source-reviewed transaction tests. `scripts/test-prepare-scs.py` also exercises the actual Node/Python `--prepare` path from a synthetic PDF through assembly. No test supplies a fabricated review receipt for a published source.

## Native desktop test routing (10 December 2026)
The central CI planner owns the Chrome and WebKit desktop diagnostic. The separate SCS desktop workflow is callable by the consolidated gate or manually dispatched for all three domains; it no longer independently auto-runs on broad PR path filters.

| Changed domain | Native desktop scope |
|---|---|
| Model asset bytes, registry orientation, size or texture metadata | None; technical asset checks and applicable model/facing unit checks |
| Tactical Map3D or map wheel fixture | Map controls |
| SCS modal component | SCS dismissal, including live WebGL pause/resume |
| Shared wheel input | Showcase and map controls |
| Combined showcase component | Showcase controls and SCS dismissal |
| Global styles, shared model loader, runtime dependency or desktop harness changes | All applicable desktop domains |
| Manual full regression | All three |

A combined showcase component remains a conservative shared boundary because the original Chrome defect occurred while a live WebGL canvas was open. Future ordinary orientation changes should be made in the shared asset registry rather than editing renderer lifecycle code. Further separation of camera, geometry and modal lifecycle code can narrow this boundary. No tests are deleted: the diagnostic defaults to all scopes, preserves mouse/Escape/keyboard/native/backdrop, focus, canvas identity, pause/resume, and wheel assertions, and is available manually. The consolidated gate requires each planned native desktop workflow to succeed, or be skipped only when unplanned. The existing gate name and branch protection are unchanged. Candidate CI verification is pending.

## Domain dependency routing and viewer separation (stage 2)
The fast gate uses `scripts/ci-test-dependencies.mjs` to map actual changed paths to explicit, additive test dependencies. The plan lists domains and test files in CI logs; the fast validator also selects directly imported specialist tests and explicitly changed test files. Mixed changes take the union; a new rule module with no mapping receives battle-phase, guided-combat and API integration smoke tests. Unmapped frontend modules receive a locked frontend compile. The two explicit fleet-wide diagnostics remain manual unless specifically edited, and source-only hull/model imports retain their existing focused verification.

| Changed domain | Selected coverage (plus directly dependent specialist tests) |
|---|---|
| Movement primitives / commands | Movement rules, manoeuvres, applicable map camera and integrated movement paths |
| Weapon catalogue, targeting, firing, damage | The applicable type/mode/behaviour, targeting, fire order, damage and integrated guided-combat tests |
| Terrain / hyperspace | Hazard resolution, environment, current and relevant movement checks |
| Initiative, EW, power, fighters, boarding, hangars, dice, AI, API/persistence | Respective domain tests and relevant shared command/phase integration |
| Model registry yaw | Ship-assets assertions, without desktop browsers |
| Preview geometry | Three.js geometry and formation assertions under Node, without desktop browsers |
| Camera configuration and controls | Showcase input checks, not SCS dismissal |
| SCS component / WebGL pause lifecycle | SCS dismissal, canvas identity and pause/resume; showcase checks for shared lifecycle |
| Pure model-file replacements | Existing asset integrity/import receipt checks |
| Unknown rules / frontend | Logged fallback, not a silent syntax-only pass |

The public viewer is split into `VorchanShowcase.jsx` (selection/modal state), `ModelViewport.jsx` (WebGL lifetime, asset leases and pause/resume), `showcase-camera.js` (camera and controls), and `showcase-model-geometry.js` (orientation, centring, scale and formation). Changes to camera or geometry no longer trigger the SCS dismissal suite by themselves. Shared styles, loaders and modal lifecycle remain conservative. Existing asset orientations, viewer controls, game rules and persistence are unchanged. All tests remain available in manual full regression. This is explicit routing with direct-import detection, not a complete transitive dependency proof; uncertain new modules use the documented fallback. Candidate automated and browser verification pending.

## Specialist workflow consolidation (stage 3)
The central `Simulator regression` workflow is the only independently PR-triggered test workflow. `scripts/ci-specialists.mjs` adds specialist unit tests, unique reusable jobs and scoped browser groups to the existing domain plan. The fast validator combines unit tests into its existing deduplicated set; the consolidated gate explicitly requires the result of every selected specialist and Designer job. Manual full regression continues to run the full game/standard browser suite plus the retained unique specialist acceptance. Experimental GPU candidate generation and historical Worker parity are opt-in or run on their own implementation changes.

| Affected capability | Automatic verification | Manual-only diagnostics |
|---|---|---|
| Chameleon / private fleet | Original focused mechanics and authenticated two-client acceptance | Full candidate/base comparison (optional baseline ref) |
| Lias / Dargan | Their source/operations checks and SCS fixture | Historical import packaging |
| Vorlon special capabilities | Original guided mechanics and specialist browser; specific shared fighter/repair dependencies | Independent full specialist diagnostic |
| Planet-Cracker | Stage 4/5 rules and both registered scenario browser cases | Original complete specialist workflow |
| AI | AI unit, journal and Worker browser regression | Extended seeded simulation matrix and maximum-fleet benchmark |
| Worker | API/version tests on Worker code; historical comparator only for entrypoint/route topology or its harness | Legacy comparator and performance benchmark together |
| SCS positioned text / Secundus | Original source tests and native typography/ship-specific browser cases | Independent manual checks |
| GPU / performance | Compression candidate checks only for compression implementation changes; independent GPU-runtime and fleet-comparison browser groups | Combined/seam experiments and complete comparative diagnostics |
| Starship Designer | Existing Designer verification, browser and workerd jobs selected once centrally | Independent complete Designer diagnostic |

Ordinary ship activation changes do not launch the historical Lias/Dargan suite: the existing import gate validates actual activation and source records. Model rotations and replacement assets do not select any of these specialist jobs. Generic fighter UI and operations UI changes no longer trigger unrelated Vorlon browser acceptance; changes to the shared fighter weapon/repair/hangar code used by that specialist remain conservatively included. No original diagnostic scripts or workflows were deleted. Manual full and extended specialist diagnostics have separate purposes. Earlier descriptions of independent PR triggers are superseded by this section. Historical branch-specific push workflows, repeated builds/caches and individual test execution profiling remain stages 4–6. Candidate CI must pass before merge; no runner-minute savings are claimed without measurement.

### First One acceptance
The shared dependency planner includes FO armour, sensors, repair, terrain, hyperspace and specialist mechanics. `first-one-dimensional` is selected through `ci-specialists.mjs`, with rule and persistence tests in the central focused run and unique two-client browser acceptance in the reusable workflow. PR #279 has an explicitly requested full regression comparison at exact PR base and head revisions; this diagnostic is restricted to that release PR and does not replace the scoped consolidated gate.

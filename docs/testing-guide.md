# Testing and deployment — change-specific policy

**Current policy (6 December 2026):** only actual ship data imports/activation require the full acceptance suite. Changing the importer or CI policy itself does not warrant running simulated battles or Designer mechanics. One integrated PR gate checks the affected domain; no repeat testing after merge or during deployment.

- Ship imports: stage reviewed source/availability together in one PR. Run game regression, source converter, ship/browser acceptance and build once. Designer is not part of ship acceptance unless Designer code is changed.
- Importer/CI maintenance: fast diff, syntax, JSON and relevant importer tests only. No install/build/browser or full game tests.
- Model registration/replacement: fast checks for valid bytes and registry/receipt history only; no test suite for actual model imports. Standalone tactical mesh candidate generation is manual. No ownership, attribution, licence or redistribution checks. No gameplay, Designer, SCS/ship acceptance or mandatory browser suite. Existing derivative generation/comparison remains optional for new assets and necessary when replacing an existing optimised source. Model preview scripts are manual diagnostics.
- Documentation and presentation: fast validation, no full test suite. A directly changed test file is tested on its own if applicable.
- Actual game mechanics/API changes: fast syntax and directly matching tests only; full game/browser regression is available manually. Actual Designer changes use its separate module checks, not game acceptance. No repeated full game test suite.
- Deployment: build and deploy; do not run npm test or activation again. Cloudflare status is separate from test success.

The existing required merge-gate name is retained. Do not merge a failed required check. GitHub runner startup and deployment are not instantaneous; fast PRs do not wait for game/browser/Designer suites. Branch protection settings are not changed. See ship-import-guide.md and model-replacement-guide.md for commands.

## Source-grounded acceptance (6 December 2026)

A green regression suite is not certification of rules accuracy. Distinguish runtime consistency, source fidelity, behaviour verified against independent rule expectations, and unresolved coverage. Never derive the expected source values from the runtime record being tested.

- `tests/source-datacards.test.mjs`: independently transcribed original Minbari PDF datacards, including source hashes, movement, defence, initiative, points and capacity. The Rolentha and Tradana Minbari service surcharges and the Torotha Assault Flyer classification are explicit source exceptions, not runtime-derived adjustments.
- `tests/reference-acceptance.test.mjs`: deeper source checks for three hulls, published rule examples and calculated boundary cases, invalid battle commands, deliberate source-data corruption, and a report of partial/unverified hull coverage.
- Hull acceptance checks damage boundaries and effects across every system rather than a sample system. These remain runtime consistency tests, not independent source certification.
- Run the independent reference checks with `node --test tests/reference-acceptance.test.mjs tests/source-datacards.test.mjs`. Both are included in the existing full game test suite for ship imports.

When a discrepancy appears, inspect the original SCS/rulebook and establish whether it is a runtime fault, transcription fault, rule interpretation or documented variant. Change an expectation only with independent source evidence; retain negative and boundary tests. Do not equate missing source evidence with success. The first reference corpus covers 21 Minbari datacards, three deeper hull audits and selected mechanics; remaining hulls, full system/arc geometry, independent visual comparisons, comprehensive phase/state auditing and engine mutation testing remain outstanding. A passing reference test only validates its explicit coverage.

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

## Independent source, transition and graphical audit

Regression is not a statement of fidelity to the printed game. The source must be independently read and matched by original PDF SHA-256 and page. A source candidate, ambiguous card, unmatched damage rectangle, missing field or unregistered faction is **unverified**, not a pass. Shared weapon statistics from an independently published Earth or Narn sheet do not prove Centauri installation power, arcs or variant values. Record printed-versus-rules exceptions explicitly (e.g. Molecular Disruptor Piercing). Do not make expected values from game data.

The focused Node suite now includes `tests/reference-acceptance.test.mjs`, `tests/source-datacards.test.mjs`, `tests/source-expanded.test.mjs` and `tests/battle-state-audit.test.mjs`. The transition observer independently computes resource conservation, axial movement, initiative, hit arithmetic, damage arithmetic and hidden-order boundaries from before/after states, dice and both player views. A test scenario must run through the real dispatcher; an unsupported journal event is reported, not certified. Coverage of all special rules and all phases is not yet complete.

Run the original-archive and manual graphical audits using an isolated checkout (original PDFs stay outside Git):

```sh
node scripts/export-audit-subjects.mjs > audit-subjects.json
python scripts/audit-original-sources.py --subjects audit-subjects.json --archives /path/to/original-zips --output source-audit.json
node --test tests/reference-acceptance.test.mjs tests/source-datacards.test.mjs tests/source-expanded.test.mjs tests/battle-state-audit.test.mjs
node scripts/test-acceptance-mutations.mjs
# With Vite running locally, capture real browser images and tactical facings.
node scripts/source-visual-browser.mjs
python scripts/audit-original-sources.py --subjects audit-subjects.json --archives /path/to/original-zips --screens browser-screens/source-visual --output source-visual-audit.json
```

The archive audit inventories every supplied PDF; extracts unambiguous printed fields; compares square geometry directly to the original vector PDF; compares actual SCS/FCS browser screenshots to original rasterisations; and enumerates weapon card candidates/conflicts. Install PyMuPDF and Pillow. The archive and screenshot reports distinguish match, mismatch, partial, review-required, and missing-source cases; `--strict` cannot certify incomplete coverage. A numeric screenshot difference is review evidence, not a fidelity verdict. Font changes, blank pages, scans, absolute model orientation and artistic texture/silhouette fidelity require independent visual review. Model aliases, fallback models and intentionally shared variant models must be reviewed as such. The mutation runner requires a passing baseline and an assertion failure after a single deliberate engine fault; crashes and broken test setup are inconclusive.

Run the full source/visual audit for source acceptance milestones and archive imports, not every routine model-only change. Existing merge gate rules remain unchanged. Do not commit generated screenshots, proprietary source PDFs, or raw audit subject dumps. Current work is an expansion of the audit framework, not certification of every faction, weapon or rule.

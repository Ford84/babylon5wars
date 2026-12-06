# Testing and deployment — single-pass import policy

**Current policy (6 December 2026):** the consolidated Simulator regression PR workflow is the sole mandatory automated acceptance suite for ship imports. Its Consolidated merge gate must pass on the integrated revision before merge. No repeated local test suite, dedicated acceptance dispatch, separate activation PR, or post-merge activation regression is required. Full preflight and manual workflow dispatch remain optional diagnostics. Main receives changes through tested PRs; do not bypass required checks or push untested imports directly.

Register the disabled source definition, perform actual source/rule and visual review, and run `npm run stage:ship -- ID --review=FILE --apply`. Commit availability and review metadata with the import. The review declaration records fingerprints, not fictitious passing results. The integrated suite exercises the enabled candidate, including guided battles, public fleet selection, and actual candidate model/SCS browser checks. Changed merge-gate declarations on metadata-only PRs also trigger full CI. Exact candidate cases are added unless already explicitly covered. Existing authenticated historical evidence is retained unchanged.

Shared, unknown and substantive changes retain full regression; isolated model/SCS/card changes retain conservative browser routing. The consolidated gate requires every planned check to pass. A changed candidate needs a fresh passing gate. No additional test runs for an unchanged passing revision.

The opt-in pre-commit hook now checks the staged diff and displays the test plan only. Full local preflight and the previous dedicated acceptance workflow are optional diagnostics. Cloudflare deployment status/commit is verified separately; no activation tests run after merge. The Designer module retains its independent checks. Branch protection settings have not been changed.

## Model-only changes

Register or replace assets using the model import registry and automatic receipt. New model-only registrations require no SCS or ship activation. Model-only PRs run the core suite/build once and exact changed model viewer checks; tactical/performance browser groups are added only when derivative files change. Shared gameplay changes still use full regression. Existing reviewed ship data and SCS approvals remain valid for a model-only replacement whose exact previous and new bytes are verified against the integrated PR base. Tactical derivative generation and comparison are asset preparation, not an additional regression suite. See model-replacement-guide.md.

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

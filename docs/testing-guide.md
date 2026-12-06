# Testing and deployment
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

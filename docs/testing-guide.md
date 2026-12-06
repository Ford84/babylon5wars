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
Acceptance certifies tested inputs, not merely a Git commit. Activation consumes existing reviewed evidence; release verifies the integrated build. Keep exact tested commit/run/job, results, review scope and immutable source/record/asset/dependency fingerprints. Evidence can be carried forward only if the relevant inputs and dependencies are demonstrably unchanged. A hash proves identity, not source fidelity or test success. Existing verifier checks source/runtime/asset hashes and recorded references; dependency tracking and CI authenticity are not yet automated. For historical evidence, inspect diffs from the tested revision and rerun if equivalence is uncertain. Never relabel historical results as a run on the new SHA.

| Change | Minimum checks (in addition to required CI) |
|---|---|
| Activation/evidence only | Activation verifier; exact approved/disabled catalogue IDs and Worker API; fleet selection, points, restrictions and applicable fighter purchase; build/release checks |
| Points, service or deployment data | Source review and affected fleet validation, cost/restriction tests; review changed record fingerprint |
| Hull statistics, systems, arcs or geometry | Source review, affected hull validation, damage/weapon and guided battle tests; editable SCS checks if geometry affected |
| Schematic/editable SVG or fonts | Asset audit, affected real editable SCS/browser checks; shared fonts or renderer changes expand scope |
| Model bytes/configuration | Asset audit, affected real model preview and tactical anchor/facing/scale checks; shared loader changes expand scope |
| Weapon card or shared equipment rules | Relevant weapon/subsystem tests and all dependent hulls/fighters; broad regression if impact unclear |
| Shared combat/phase/state/API rules, lockfile, CI policy or unknown changes | Full regression plus affected acceptance/browser tests and build |
| Documentation only | Review diff/links; no mechanical reacceptance; existing required checks still apply |

Dependencies include expanded weapon cards, traits, deployment and fighter/hangar rules, relevant movement/damage/phase logic, SCS renderer/fonts and tactical model loaders/configuration, test harness and toolchain. Separate domain-specific fingerprints where useful; a shared dependency change invalidates all affected evidence. Conservative full regression is the fallback for missing/ambiguous dependency coverage. Never reuse passing evidence after a relevant source/data/asset correction without retesting the affected scope.

For final promotion, batch flags and evidence in one reviewed commit. Run `npm run verify:ship-activation` and focused catalogue, fleet and Worker smoke tests on that exact commit. Compare exact playable IDs with independently approved inventory, including explicit disabled checks; do not derive the expected set from the same runtime flags under test or repeatedly rely on hard-coded totals. Full release regression/build and Cloudflare verification remain required at release.

### CI migration (planned, not installed)
Separate ship data from activation metadata, retain immutable revision/domain-specific evidence, and introduce a conservative semantic change classifier comparing reviewed inputs to the tested revision (not only PR base paths). Route activation-only changes to a targeted verification job; route changed assets/hulls to affected tests; unknown/shared changes to full regression. Use a single always-reported required release gate that fails if any necessary job or evidence is missing, failed, or stale. Do not change branch protection until the replacement gate and fallback are tested; no skipped required check or self-reported approval is acceptable. Until migration is implemented and validated, existing workflow triggers and required checks remain in force. The new policy guides evidence reuse and avoids unnecessary manual reruns, but does not itself change GitHub Actions behaviour.

# Earth Alliance reconciliation checkpoint

Exact EA head: 7aa113aac318695b8ac6e9acca906869cba3554c
Main snapshot: 4f52cc541808e202810ba83adcd75ce8b9687207
Common ancestor: bc47d49d3115c8d13ec3c698adfa917765d1bd51
PR #134 is still draft. No change to either original branch, no merge or deployment.

## Verified merge workspace
GitHub Actions audit 47919651023 found 48 actual conflict files (61 overlapping changes, 106 EA-only changes). Main was 215 commits ahead of common ancestor; EA 45 commits ahead.
Resolution script revision 9cd5fce9b614e44be2cb6aa46fb9120dd3f79a57, run 47920629527: 34 conflict files fully resolved at text level, 65 resolved hunks/registry operations, 14 files still unmerged. Artifact 16105581849 contains staged.patch against EA, report.json, merge-output.txt, unresolved-paths.txt and partially resolved worktree copies of the unresolved files. A successful audit run is NOT a passing game build or consolidated merge gate. The patch includes incoming main changes and preserves already-registered EA hulls; no new Phase 4E capital ship imports were attempted. Reproduce using scripts/ea-reconciliation-resolve.py after the exact Git three-way merge; never apply staged.patch alone as a complete merge.

## Remaining semantic conflicts
- shared/ballistic-profiles.mjs: retain main's explicit delegated ballistic route checks, register reviewed EA profiles without enabling Class-LH; preserve existing Tishann/Tarza profiles and ammo cadence.
- shared/ballistic-ship-tier.mjs: integrate starbase section ledger with Flash/Piercing missile replay and defender choice prompts; test all paths.
- shared/battle-view.mjs: keep collision, enormous EW, satellite pivot and navigator state, with EA ammunition redaction; audit secret orders and roll labels.
- shared/fighter-ballistic.mjs, shared/fighter-hangar.mjs, shared/fighter-support.mjs, shared/fleet-setup.mjs: unify typed reserves and navigator contracts; preserve existing reload rules, fighter criticals, EA dummy hardpoints, Badger restrictions and snap fire, and other races' existing purchases. Do not blindly choose either side.
- shared/missile-magazine-tracks.mjs: unify canonical missileMagazines/rectangles with EA sourceMechanics/printedData/magazines legacy format; validate capacity, duplicate tracks and owner-only overlays; avoid altering previously reviewed hull fingerprints.
- src/BallisticActions.jsx, src/FighterActions.jsx, src/FleetSetup.jsx, src/PowerActions.jsx, src/WeaponActions.jsx, worker/staging-routes.mjs: preserve main deployment, LOS, linked gun, called-shot, typed reserve and navigator workflows alongside EA missile and hybrid-mode functionality.

Review cleanly auto-merged neighbouring changes too (including weapon-behaviours.mjs and canonical ship schema). The resolver's structural unions and disjoint token edits are candidate changes, not proven semantic correctness. Confirm no earlier stage-3 ship approval is silently invalidated; leave the five separate capital ship SCS imports out of this task. After completing the remaining conflicts, run exact merged candidate scoped regressions, asset/activation checks and the required consolidated merge gate. Only then move earth-alliance-phase-1 using a non-force expected-head update. No change to main without explicit merge step.

Artifact: https://github.com/Ford84/babylon5wars/actions/runs/47920629527/artifacts/16105581849

# Architecture programme — Milestone 0

Baseline source revision: `cfabdc461e5c87cc7fde11d309a5f39fb81f4c90` (main after PR 236). This is the source baseline, not an assertion of a successful test or of the currently deployed code.

## Branch and isolation
- All architecture milestone PRs target `architecture-integration`. Never target main before final acceptance. Normal development can continue on main; regularly merge main into the integration branch and review conflicts.
- The development branch deliberately uses its own default Wrangler config: Worker `babylon5wars-architecture-test`, empty D1 `b5w-architecture-test`, writable R2 `b5w-architecture-images`. Do not copy production users, tokens, games or writable assets. Create synthetic test accounts.
- Production workflow runs only on main in this branch. The isolated deployment workflow runs only after integration-branch push checks pass, never from a milestone PR. The config allowlist rejects additional bindings and production targets. Existing repository Cloudflare CI credentials are used on the trusted branch only; separate least-privilege deployment credentials/environment are recommended. No credentials are committed.
- When synchronising main, retain the isolated config and guard. Before the final release PR, restore the latest main production Wrangler config on a dedicated release-candidate branch; review the deployment workflow and config diff explicitly. Do not deploy the test branch to the production Worker. A code rollback alone does not roll back D1.

## Gates
- Milestone PR: existing Consolidated merge gate plus Architecture equivalence and isolation; run changed-domain tests. Do not weaken tests to pass.
- Integration push: deterministic equivalence, full game/Designer tests and build; isolated deployment only after success. Record run IDs and exact commit. Confirm remote Worker bindings, migrations, health, separate account registration and a representative battle before declaring Milestone 0 complete.
- Baseline harness runs the same frozen six existing scenarios from the pinned baseline against both worktrees and compares commands, dice, phase/turn, journal and complete snapshots. This is a starting coverage set, not proof for all races, UI or privacy. Extend fixed command fixtures for specialist mechanics and add authorised views and saved-state fixtures before their refactors. Any intentional representation change needs reviewed compatibility and an explicit comparison projection; never silently strip differences.
- Preserve the initial baseline; record a second reviewed baseline after merging unrelated main changes if needed. Explain expected data additions and compare against latest main at final release. Record exact workflow results, not just checks configured.

## Final release acceptance
All 32 stages implemented; consolidated gate and full game, Designer and browser suites green; deterministic and saved-state parity; multiplayer secrecy; AI; SCS and model viewer; isolated multiplayer test and measured performance; latest main merged; production configuration restored and reviewed; rollback and migration plan; explicit user acceptance and merge approval. No auto-merge into main. Configure GitHub ruleset requiring PRs, both checks, up-to-date branch and no force pushes for the integration branch; repository settings enforcement must be verified separately.

## Status
Provisioned: dedicated D1 and R2; integration branch; isolated config; production workflow guard. Baseline/CI/deployment and remote isolation verification must be recorded after observed successful runs. GitHub branch protection is not implied by a written policy.

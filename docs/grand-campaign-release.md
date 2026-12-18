# Grand Campaign release preparation

## Candidate and evidence

Validation started from `d88ef0bc38672caab4e8d6074ea7c4c8ca058660`.
The tested working tree includes the D1 compatibility correction, local
preview options and release smoke test in the accompanying commit.

| Check | Result |
|---|---|
| Clean dependency installation and production build | Passed |
| Full Node test suite | 4,232 / 4,232 passed after the D1 test correction |
| Grand Campaign tests on CI Node 22 | 88 / 88 passed |
| Focused campaign and CI planner tests | 120 / 120 passed |
| Two-browser campaign acceptance | Passed with isolated test identities |
| Built application and local Worker | Real registration, login, invitation, readiness and sign-in resume passed |

The browser release smoke uses a temporary SQLite database. The D1 test
restarts a local Miniflare runtime. Hosted D1 and production authentication
have not been exercised.

## Release blockers

The candidate was five commits behind `main` at
`e7eb37c5577be33a96d2973f4d532f2043265659`. A read-only trial merge reported
conflicts in `docs/rules-index.md`, `scripts/ci-test-dependencies.mjs` and
`shared/battle-combat-phase.mjs`. No merge was performed. Reconcile with
current main, review the integrated result and rerun the required checks on
that exact revision before declaring it merge-ready.

The 13J operational restoration, conversion and salvage lifecycle remains
open. The implemented records and review decisions do not execute those
operations. Turn readiness remains advisory. The candidate is suitable for
review of the implemented scope, not a claim of full operational coverage.

## Release sequence

1. Resolve the integration blockers on the campaign branch with maintainer
   review. Preserve both branches' test dependencies and existing save readers.
2. Run the Consolidated merge gate and full integrated acceptance on the final
   pull request. Record the exact tested SHA and review the results.
3. Obtain separate approval for merge and deployment. Verify a current database
   backup and the target environment before any migration.
4. Apply the additive migrations in order to an isolated staging database
   first. The campaign additions are `20261218_grand_campaigns.sql` and
   `20261219_grand_campaign_tactical_links.sql`. The latter also requires the
   existing tactical campaign schema. Use Wrangler's migration inventory to
   confirm all prerequisites and pending migrations.
5. With approval, apply the reviewed migrations to the intended target and
   deploy the tested build. Keep `GRAND_CAMPAIGN_ENABLED` unset or false until
   staging acceptance and the release decision. Enable it only in the approved
   environment.
6. Verify login, invitation, private projections, persistence and reopening with
   isolated accounts. Monitor errors and revision conflicts. Record the
   deployed version and migration results.

## Local reproduction

Run `npm ci`, `npm run build` and
`node --test --test-concurrency=4 tests/grand-campaign-*.test.mjs`.
For browser checks install Playwright using the repository's isolated browser
tooling, then run `node scripts/grand-campaign-browser-acceptance.mjs` and
`node scripts/grand-campaign-release-smoke.mjs`. The release smoke starts a
local Worker with a temporary database and removes it on exit.

## Rollback

Disable the feature flag first if campaign access needs to be stopped.
Retain the additive schema and a compatible reader for saved campaign data.
Use the established Worker version rollback process for the application if
needed. Any database restore requires separate review because the database
also contains unrelated application data. No remote migration, deployment or
production data change was made during this validation.

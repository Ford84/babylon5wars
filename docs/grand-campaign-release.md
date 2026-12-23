# Grand Campaign release preparation

## Candidate and evidence

The integrated candidate combines campaign revision
`592af0a6906bb3fdcf569df13d8158733a213019` with main
`3970ae343a67d510f3b3166418abbdafb7c9547c`. The merge preserves both
sets of CI dependencies and rules-index entries. The tested tree includes
whitespace cleanup for the repository diff check.

| Check | Result |
|---|---|
| Clean dependency installation and production build | Passed |
| Full Node test suite | 4,240 / 4,240 passed on the integrated candidate |
| Grand Campaign tests on CI Node 22 | 88 / 88 passed |
| Focused campaign and CI planner tests | 120 / 120 passed |
| Two-browser campaign acceptance | Passed with isolated test identities |
| Built application and local Worker | Real registration, login, invitation, readiness and sign-in resume passed |

The browser release smoke uses a temporary SQLite database. The D1 test
restarts a local Miniflare runtime. Hosted D1 and production authentication
have not been exercised.

## Release blockers

Main was merged into the campaign branch. The rules-index conflict was
resolved by retaining both documentation changes. The CI dependency planner
and workflow merged cleanly. The final Consolidated merge gate must pass
on the published candidate before merge approval. Recheck main if it advances.

The 13J operational restoration, conversion and salvage lifecycle remains
open. The implemented records and review decisions do not execute those
operations. Turn readiness remains advisory. The candidate is suitable for
review of the implemented scope, not a claim of full operational coverage.

## Release sequence

1. Review the reconciled candidate and preserve both branches' test
   dependencies and existing save readers.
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
also contains unrelated application data. No merge into main, remote migration, deployment or
production data change was made during this validation.

## Operational scheduling follow-up

The strategic scheduler now supports reviewed facility work and salvage
accounting. It requires trusted scenario initialization and does not
automatically enable tactical condition changes. The remaining operational
limits are listed in the roadmap and source audit. Run the Consolidated
merge gate on the updated PR revision before any merge decision.


## 13J.11 acceptance evidence

The campaign suite passed 108/108 locally and the production build passed.
The new file-backed test covers cleanup, custody, restoration, service
certification, replay and private views across database reopenings.

The full Node suite passed 4,260/4,260. Two-player browser acceptance and
the local Worker release smoke passed using isolated Chromium. Run the
Consolidated merge gate on the published revision. Tactical target catalogue binding
and whole-location armour replacement remain outstanding. No merge or deployment
was performed.

## Catalogue identity checkpoint

Converted assets now require a trusted, registry-checked catalogue identity
before service certification and tactical linking. Existing structural evidence
must match the target identity. Different-hull condition reconciliation and
whole-location armour replacement remain unresolved. Earlier roadmap
exclusions for industry, intelligence, strategic movement and published
availability also remain open. The published revision requires the
Consolidated merge gate.

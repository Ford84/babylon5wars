# Tactical Campaign — development roadmap and standing instructions

**Established:** 14 December 2026
**Branch:** `feature/tactical-campaign` (created from `main`)
**Status:** Stages 0–1 complete for isolated development; Stage 2 implementation complete, full-checkout catalogue/Worker integration verification pending; Stage 3 is the next implementation milestone.
**Release model:** one feature branch, milestone commits, one final PR to main, one integrated release gate; no intermediate production deployments.

## Start here in every future chat

1. Work on this branch, not main. Read this document, AGENTS.md, development-map.md, architecture.md and relevant project-status.md entries. Check branch HEAD and actual files before trusting historical status. If using a local checkout, verify clean state and current branch before edits; preserve other work.
2. Resume the first incomplete stage below; do not repeat completed work without evidence of a defect. Reopen the relevant original rules before implementing each mechanic. Record source/page, interpretation and tests in rules-index.md.
3. Commit coherent milestone changes to this same branch. Update the progress table with commit, changed areas, targeted test results, outstanding limitations and decisions. Do not open milestone PRs or merge to main. No separate user approval per milestone unless a consequential unresolved rule/design choice or permission requires it.
4. Keep full regression and broad browser acceptance for the final integrated candidate. Run only inexpensive syntax/build checks as needed and targeted tests of new/changed mechanics during implementation. Do not invoke full preflight or manually dispatch full regression for each milestone. Do not disable, weaken, skip required tests, or change branch protection. Existing regression.yml triggers on pull_request and workflow_dispatch, not ordinary pushes (verified at setup); other automation/deployment triggers must be checked before implementing or pushing runtime changes.
5. Keep production data and deployment separate; any preview must use isolated bindings/database and test accounts. Never use production battles for destructive testing. Do not claim tests, deployment or functionality that have not been verified.
6. Before final PR, integrate latest main into this branch, resolve conflicts, complete source and dependency review, then open ONE PR. Existing Consolidated merge gate must pass; use it as the full integrated regression run if it covers the final candidate and all required suites. Add new tests to existing CI domain/specialist planners; no independent PR-triggered campaign regression workflow. If gate coverage is insufficient, run only missing required acceptance; fix failures on this same branch/PR and rerun affected required checks. A single successful regression cycle is the aim, not a guarantee. Do not duplicate acceptance after deployment; verify Cloudflare deployment status and exact merged revision independently.
7. User acceptance and final merge/deployment require the established project release procedure. Do not merge simply because implementation is complete. If the branch is merged or renamed, update this roadmap with the final PR and release SHA.

## Scope and source authority

Implement a persistent tactical/operational campaign mode above the existing B5W 2E combat game; standalone skirmishes remain unchanged. The campaign uses several star systems connected by jump paths, system hex maps and simultaneous pulses. Primary campaign reference: *Advent of Galactic Wars — Completely Unauthorized Kitchen Sink Edition* (draft 17 April 2013), chapter 13, pp. 267–269 (project file aogwarskitchensink.pdf). It is unofficial; ordinary battles use the original B5W Second Edition and Rules Compendium as authoritative sources. Chapter 14 and Appendix C describe large-scale campaigns and are NOT the tactical turn sequence. Full empire economics, research, diplomacy, conquest/colonisation and grand campaign rules are out of scope. Do not assume all playable hulls support all combat rules; use existing reviewed availability and report unsupported mechanics. No invented statistics.

The stage order and pulse phase ordering below are implementation decisions, not a numbered published sequence. Document ambiguities, including detection-table overlap/typos, jump scatter wording, repair cost examples and rounding, before making a rule authoritative. Scenario-specific starting conditions, duration, costs, income and facility capacities belong in campaign definitions rather than undocumented global defaults.

## Architecture and invariants

- Proposed boundary: dedicated shared campaign rules/state module, Worker campaign routes and persistence, campaign UI; choose paths after inspecting existing repository layout. Reuse auth, membership, revision guards, catalogues, map primitives and existing battle API. Follow development-map.md and architecture.md. Existing optional-module feature flags may be a suitable isolation mechanism; inspect before deciding.
- Campaign state is server authoritative and versioned; orders private until appropriate; simultaneous pulse resolution deterministic with persisted RNG/roll outcomes. Guard duplicate/replayed commands and stale revisions; resolve pulses atomically or via durable idempotent checkpoints. Support save/reload and existing account access; additive migrations, no destructive schema changes.
- Campaign battle adapter is the only bridge to normal combat: stable ship/fighter IDs, legal roster and deployment, explicit damage/critical/ammunition/crew state mapping, scenario readiness and return results. Never duplicate tactical weapon, EW, movement or critical rules. No damage reset on transfer, no double application of outcomes, no campaign battle completion without a valid result.
- Keep campaign and skirmish UI/navigation distinguishable, with shared catalogue/SCS/models where practical. Use a feature flag or equivalent controlled enablement until final release. No unrelated refactors.
- Prefer deterministic fixtures, small unit tests and independent source examples. Track targeted results honestly, including skipped checks and unsupported rules.

## Stage 0 — branch and planning

Create branch from main; commit this roadmap and link from AGENTS.md. Inspect workflow/deploy triggers and source availability; capture baseline revision and any existing known failures without running full regression. Confirm test environment isolation before runtime changes. Exit: branch and plan verifiable; no PR or production deployment.

## Stage 1 — architecture and campaign persistence

Define campaign, participants/permissions, campaign definitions, systems, hexes, routes, task forces, persistent individual units, orders, contacts, queues, resources, pulse status and battle links. Define schema/versioning, D1 migration strategy, repository interfaces, private/public projections and idempotent command/revision handling. Establish deterministic seeded fixtures and feature isolation. Exit: create/load/save roundtrip; authorization and stale/duplicate guards; standalone battle data untouched. Targeted tests: state validation, persistence, access and migration.

## Stage 2 — campaign creation, maps and initial deployment

Implement new campaign configuration: participants, date/service period, starting fleet and legal deployment, objectives, systems and linked jump routes with pulse durations, economic resources, repair/production capacities and optional rule switches (open/secret movement, endurance, missions). Reuse reviewed fleet catalogue and points validation. Supply one small clearly labelled test campaign definition; fictional scenario values are not official rules. Exit: save and reopen a playable starting map, legal roster, owned assets and route graph. Tests: config validation, map boundaries, ownership, service dates and fleet legality.

## Stage 3 — orders, movement and pulse resolution

Source: §13.2–13.3, §13.6–13.8. Implement order submission/locking, simultaneous movement, one hex per pulse normally, convoys two, silent running one move every two pulses (not fractional hexes), ambush stationary, intercept/shadow movement after target where applicable and simultaneous mutual pursuit. Track hyperspace transit and arrival, jump capability and ELINT/scatter requirements after source clarification. Handle invalid moves, fleet splits/merges only as supported or explicitly documented design choices, and battle pauses. Exit: deterministic repeatable multi-pulse travel with no illegal teleports or order leaks. Tests: movement, adjacency, route timing, mutual pursuit, duplicates and reload.

## Stage 4 — detection and intelligence

Source: §13.3 Table 16 and §13.8. Implement open map or secret movement, sensor/ELINT/advanced sensor detection bands, ship versus fighter detection, mission modifiers, contact projections and concealment. Clarify conflicting printed thresholds before adopting them; keep stale contact handling explicit. Server must filter all payloads, logs, battle notifications and map details by membership/visibility. Exit: two players see only permitted contacts and orders; hidden ambush remains concealed. Tests: detection boundaries, silent running, convoy, ambush, leakage and reload.

## Stage 5 — tactical combat integration

Source: §13.4, §13.8; B5W 2E combat rules. When opposing fleets share a hex, either side may elect combat. Create one linked normal battle with appropriate fleets, readiness, surprise and deployment. Transfer existing unit condition and supported consumables; use battle engine for all combat resolution. Lock involved units and prevent further incompatible movement until result. Define how multiple simultaneous encounters are queued without resolving order unfairly. Exit: campaign launches a legal battle and resumes safely. Tests: encounter triggers, decline, simultaneous requests, legal roster, readiness, battle link and authorization.

## Stage 6 — battle aftermath and persistent damage

Source: §13.0, §13.4–13.5; relevant 2E recovery rules. Record destroyed/withdrawn/captured units where supported, damage and criticals, surviving fighters/pilots, ammunition and other persistent state; apply victory occupation and defeated retreat to adjacent hex on next move. Define draw, escape, unresolved battle and nonrecoverable fighter handling explicitly with sources. Process results exactly once; preserve audit journal. Exit: subsequent battle starts with correct surviving roster and damage; duplicate result cannot alter resources. Tests: damage roundtrip, destruction, retreat, recovery, result replay and reload.

## Stage 7 — repairs, resupply and endurance

Source: §13.5 Table 17, §13.7/printed endurance section Table 18. Implement one pulse per five system boxes (surviving systems only) plus critical repair time; no self-repair of structure or destroyed systems unless source-backed exceptions apply. Facility primary structure before external (4/3 pulses), repair capacity, section replacement at shipyard (capital 15%, HCV 25% of construction time), source-based cost and rounding policy. Optional endurance: fighter 2, LCV 8, MCV 25, HCV 40, capital 60 pulses; implement applicable penalties, attrition, resupply and derelict handling precisely after reviewing wording. Supply contact one pulse to reset endurance. Exit: repairs/supply consume correct time/resources and persist. Tests: costs, capacity, scheduling, criticals, boundaries, penalties, resupply, destroyed systems.

## Stage 8 — economy, production and reinforcement

Source: §13.1 and §13.8.2. Implement campaign-defined Economic Points and Commerce Points, convoy routes/income, build costs, hull size limits, queue and completion times, payment convention (instalments or upfront selected per campaign), legal reinforcement deployment and repair expenditure. Fighter production only where scenario parameters support it. Prevent negative balance, double spending, duplicate completion and building unavailable units. Exit: income funds a legal construction order and ship joins campaign once at completion. Tests: balances, queues, time, facility limits, interrupted convoys and legal reinforcement.

## Stage 9 — objectives, progression and campaign completion

Implement campaign objective definitions, victory checks, pulse advancement, event journal and end-state summary. Define timing/order for economy, repairs, endurance, contacts and multiple battles explicitly as implementation conventions where chapter 13 is silent. Permit resume after unresolved encounters, prevent commands after final completion, preserve history. Exit: small campaign can run from setup to victory with no deadlock. Tests: objectives, simultaneous outcomes, pulse boundaries, persistence and completion.

## Stage 10 — interface, presentation and integration

Provide campaign entry from lobby, creation/setup, star-system overview and local hex maps, route/transit indicators, fleet and ship condition panel with existing SCS, mission orders, contacts/fog of war, pulse confirmation/status, encounter launch, repairs/supply/production queues, journal and victory summary. Match existing City body font and Babylon 5 headings where consistent with current style. Preserve existing skirmish navigation and accessibility; provide meaningful error/loading/reconnect states. Reuse assets rather than introduce unnecessary copies. Exit: two authenticated players can complete a campaign using the UI; no secret data exposure. Targeted component and API smoke checks; broad browser matrix deferred.

## Stage 11 — integrated release candidate and regression

All previous stages complete or explicitly excluded with user agreement. Sync main, review integrated diff, migrations, source traceability, security/privacy, deterministic campaign tests, database isolation and CI dependency classification. Add campaign integration and browser cases to consolidated planners; verify they will be selected by final gate. Full end-to-end fixture: two factions, multi-system movement, hidden orders/detection, combat, persistent damage, repair, resupply, economy, construction, victory, save/reload and stale/duplicate commands. Check normal skirmish, existing saved games, AI/passive mode, ship/fighter catalogue, SCS/rendering, existing browser and specialist suites, build and asset audit. Open one final PR only when ready for full CI; record integrated tested SHA/run/job, counts and browser evidence. Fix on branch if needed; never bypass failures. Exit: consolidated gate passes on exact candidate; required full suite coverage confirmed, remaining limitations disclosed, user acceptance ready.

## Stage 12 — release

One final PR to main (opened in stage 11), approval according to project policy, merge after all required checks and user approval, deploy via existing Cloudflare process. Verify production build/revision and non-destructive availability; no duplicate full regression post-deploy. Migration rollout and rollback plan must be documented before release; do not roll back schema destructively. Update project-status.md and this roadmap with PR, merge SHA, deployment and known limitations. Exit: verified release or explicitly reported blocker.

## Progress ledger

| Stage | State | Evidence / next action |
|---|---|---|
| 0 — planning | Complete for isolated development | Baseline `35b9146217bfc595cc319901b42cf271abeb8f39`; regression PR/manual only; isolated local test. Confirm remaining deployment triggers before exposing routes or previews. |
| 1 — architecture | Complete | Implementation and tests through `14a1c5e51f3050b73d10f1bedf0949ddca549f02`; targeted Node tests 3/3 passed on hash-matched files. Stage 2 next. |
| 2 — setup | Implemented; integration verification pending | Scenario setup, maps, deployment, consent and default-off API committed through `ac35c839a73b8756de1102629eadd1cbcbf24603`; isolated Node tests 5/5 (includes Stage 1), disabled route smoke passed. Real catalogue test added but not executed. |
| 3 — orders/movement | Pending | — |
| 4 — intelligence | Pending | — |
| 5 — combat integration | Pending | — |
| 6 — aftermath | Pending | — |
| 7 — logistics/repair | Pending | — |
| 8 — economy/production | Pending | — |
| 9 — progression | Pending | — |
| 10 — UI | Pending | — |
| 11 — regression/PR | Pending | — |
| 12 — release | Pending | — |

At each checkpoint record: date, commit, stage status, changes, source references, targeted tests run/results, unresolved decisions or blockers, and next stage. Update this ledger on the same branch. No implementation or test results are claimed by this initial planning document.

## Stage 1 implementation record — 14 December 2026

- `shared/campaign-state.mjs`: versioned private snapshot, structural validation, ownership, maps/routes/task forces, persistent unit condition placeholders, orders, contacts, queues, resources, battle links, private history, deterministic xorshift32 RNG, per-member projections. Feature flag defaults off. Open-map visibility and detailed rule-specific field validation deferred. Membership immutable through ordinary commands; define invitations/consent and account lifecycle in Stage 2.
- `worker/campaign-persistence.mjs`: internal insert/load/command API; existing-user and membership checks; synchronous trusted reducer, canonical command fingerprints and receipts; atomic compare-and-swap revision update. Replay returns current filtered view plus original applied revision. Do not accept raw client snapshot, reducer, seed or actor ID. Derive actor from authenticated currentUser; enforce per-action permissions in trusted reducers. No public route registered yet. Validate nested fields and prevent cross-player data leakage as features are added.
- `migrations/20261214_tactical_campaigns.sql`: additive table only; JSON and ID/version/revision constraints. No deployed database migration. Snapshot limit 450,000 characters; review history/receipt archival strategy before release without silently truncating state or evicting receipts.
- `tests/campaign-stage1.test.mjs`, `tests/campaign-stage1-sqlite.test.mjs`: `node --test tests/campaign-stage1*.test.mjs` on Node 22.16.0, 3/3 passed, zero failed/skipped. Both source modules passed node --check. All five local file hashes matched GitHub blobs. Real temporary SQLite with D1-shaped adapter, not deployed D1. An initial syntax error in the uncommitted SQLite test was fixed before commit. No full build/regression/browser tests, PR or deployment requested.
- Source: Kitchen Sink Edition chapter 13 pp. 267–269 supplies campaign structures and simultaneous pulses, not a database schema. Storage, revision protection, private views, RNG and replay are engineering conventions, not new tactical rules.
- Baseline: feature branch was two documentation commits ahead of main, zero behind. regression.yml PR/manual only; Wrangler preview D1/R2 bindings separate. Cloudflare build-trigger query returned empty list, not conclusive proof of complete deployment configuration; GitHub workflow directory inventory could not be fully retrieved. Confirm deployment triggers and preview bindings before registering/exposing routes or deploying. Direct Git clone blocked by DNS; tests used hash-matched isolated source files, not a complete checkout.
- Next: Stage 2 campaign definitions, validated map/roster/economic setup, authenticated API behind default-off flag, participant consent policy, isolated D1/Worker smoke test. No production changes.

## Stage 2 implementation record — 14 December 2026

- Source revisited: Kitchen Sink Edition chapter 13 pp. 267–269, especially §§13.0–13.3, 13.5–13.8. Initial configuration, hex layouts, starting resources, construction timings/capacities, jump route durations and campaign conditions are designer-specific. No grand campaign economics introduced. The bundled Border Patrol is an explicitly fictional test definition, not a historical scenario: 2259, two 5×5 axial systems, 3-pulse jump route, 1500 combat points/1000 EP/300 CP per player, one supply/repair/production facility per side, 30-pulse limit and hold-hex objectives. Objective resolution belongs to Stage 9; construction schedules/pricing and convoy income to Stage 8.
- `shared/campaign-setup.mjs`: strict custom scenario configuration, connected system graph, generated hexes, valid unique deployment zones, resource/facility/objective definitions, open/secret and endurance/mission switches. Implementation limits are 2 human players, 2–12 systems, 1000 total hexes, 17 ships/player, 1–1000 pulses. Faction restriction optional; budgets and faction choices must permit a viable roster. No movement or victory resolution implemented here.
- `shared/campaign-fleet.mjs`: production adapter calls existing validateFleet, validateFleetPurchaseGroups and fleetEntryPoints, including existing service-year, variant and equipment rules. Uses temporary tactical coordinates solely for validation and removes them from saved purchases. Allows only reviewed built-in catalogue IDs; preserves validated purchase options and source data revision. Each player deploys only own units in own allowed hexes, creating one task force per occupied starting hex. Starting conditions use initial marker for Stage 5 battle adapter, not an invented damage track. Combined roster is revalidated on start; movement restrictions for stationary hulls remain Stage 3. Independent fighter unit materialisation and battle transfer belong to Stage 5.
- `worker/campaign-routes.mjs` and `worker/optional-modules.mjs`: authenticated GET /api/campaigns/template; GET /api/campaigns; POST /api/campaigns (commandId, opponentId, optional scenario); GET /api/campaigns/:id; POST /api/campaigns/:id/setup (commandId, expectedRevision, command). Commands accept, decline, deploy (ships with catalogId, systemId, hexId, supported purchase options), start. Actor comes from existing auth. Existing account ID required for invitation; only invitee can consent/decline. Pending invitees see invitation metadata only, not roster; decline completes unstarted campaign; owner cannot start before both accept/deploy. No arbitrary client snapshot or RNG seed; deterministic creation ID scoped to owner/command, payload fingerprint prevents conflicting replay; Stage 1 revision/CAS guards reused. Current roster views private even in open scenario until Stage 4. No changes to existing login or battle routes, feature disabled by default unless TACTICAL_CAMPAIGN_ENABLED is explicitly true. No UI added (Stage 10); API feature discovery can be added there. No DB schema change needed beyond Stage 1 migration.
- Verification: Node 22.16.0, `node --test tests/campaign-stage1*.test.mjs tests/campaign-stage2.test.mjs` 5/5 passed (three Stage 1 tests plus two Stage 2 tests), zero failures/skips. Real temporary SQLite, real auth/session and HTTP request/response helpers, D1-shaped adapter, injected catalogue test double; verifies invalid config/hex/date/budget/faction/ownership, consent, replay, stale revision, save/reopen and active status; existing games unchanged. Disabled optional route and unrelated route return checked separately; syntax checks on new modules; local source/test files matched GitHub blob hashes. `tests/campaign-stage2-catalogue.test.mjs` added for real Vorchan/Primus catalogue and shared validator integration; not executed (container cannot resolve GitHub DNS to obtain full checkout/dependencies). Full actual Worker/D1 integration also unverified; no live or preview deployment, migration, full regression, PR or merge requested. Confirm automatic deployment triggers and use isolated preview bindings before any preview. Main changes remain for final integration.
- Next: run the new real-catalogue test in a complete checkout and isolated Worker smoke when available, then Stage 3 orders/movement. If blocked, record explicitly and do not claim full Stage 2 acceptance. Preserve current campaign snapshot/API contract and extend field validation as mechanics are introduced. Final regression remains deferred to Stage 11.

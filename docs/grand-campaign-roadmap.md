# Grand Campaign Roadmap

## Scope and branch

Branch `feature/grand-campaign` starts at tactical campaign candidate `ab4ca38bdc6bfc214442aa94ff95855d2067f7cd` (PR #408). That PR remains unmerged at the initial checkpoint. This branch includes its dependencies. Reconcile with main after PR #408 lands and preserve any intervening changes. No production deployment is authorised.

Stage 13 is the large-scale campaign layer described by the Kitchen Sink chapter 14 and Appendix C. The tactical campaign remains a separate subsystem. Strategic turns and tactical pulses have distinct clocks. Appendix C describes four tactical turns per strategic turn. The mapping to existing campaign pulses requires explicit source and scenario review.

## Milestones

| Stage | Deliverable | Status |
|---|---|---|
| 13A | Source audit, boundaries, decisions and architecture | Complete |
| 13B | Persistent empires and territories | Complete |
| 13C | Planetary economy and resource ledger | Complete |
| 13D | Industry and production queues | Factory subset complete |
| 13E | Strategic geography and routes | Complete |
| 13F | Diplomacy and trade | Complete |
| 13G | Intelligence and private information | Privacy subset complete |
| 13H | Research and availability | Accounting and scenario eligibility complete |
| 13I | Colonies and administration | Administration implemented |
| 13J | Tactical campaign and battle-record integration | Strategic lifecycle complete; target condition integration pending |
| 13K | Grand campaign interface and turn management | Interface and advisory readiness implemented |
| 13L | Multiplayer persistence and acceptance | Local SQLite, D1 and two-browser acceptance complete |
| 13M | Integrated validation and release preparation | Integrated local validation passed; final gate pending |

## Standing instructions

1. Resume the first incomplete milestone. Read AGENTS.md, the source audit, development map and architecture. Verify branch and actual code before relying on status.
2. Review original source sections before implementing. Record page, interpretation, test coverage and unresolved decisions in the source audit and rules index. Avoid invented values.
3. Reuse shared identity, authentication, persistence and campaign interfaces. Keep strategic state authoritative, versioned and private by audience. Use idempotent commands and deterministic resolution.
4. Use additive migrations and isolated test data. Preserve existing saves and standalone games. Never use live games for destructive testing.
5. Commit coherent changes on this branch. Update this document after each milestone with commit, tests, limitations and decisions. Run targeted checks while developing and the integrated gate for the final candidate. Do not weaken required checks.
6. Obtain designer input for consequential ambiguities. Keep unsupported features unavailable with explicit reasons. No automatic merge, deployment or production data changes.

## Progress

Initial checkpoint on 18 December 2026. Branch created from PR #408 candidate. Source audit started in [grand-campaign-source-audit.md](grand-campaign-source-audit.md). No runtime implementation or deployment yet.

## 13A reconciliation checkpoint

Detailed source reconciliation and architecture decisions are recorded in the source audit and [architecture decisions](grand-campaign-architecture.md). Runtime implementation has not begun. Confirm the clock mapping, rounding and trade stacking before enabling affected rules. The implementation sequence remains subject to these decisions.

## 13B checkpoint

Persistent empire identities, system ownership, member consent, invitation and participant views are implemented behind GRAND_CAMPAIGN_ENABLED (default off). The additive migration and revision-guarded store preserve ownership rulings and replay receipts. The test scenario is fictional. No economy, diplomacy, tactical clock advancement or public ownership mutation is enabled yet. Focused Node/SQLite tests passed 5/5 locally. The implementation commit is the commit containing this checkpoint. Next is 13C.

## 13C checkpoint

Planetary profiles, economic tiers, finite deposits, strategic upkeep, food consumption, additive trade bonuses and resource receipts are implemented. Focused Node/SQLite tests passed 15/15 locally. New examples use fictional scenario values. Existing 13B snapshots remain readable; an explicit server-side initialisation is required to add an economic definition to a legacy snapshot. The feature remains opt-in. No production deployment was made.

Next is 13D, industry and production queues. The strategic scheduler and diplomacy interface are later integration stages.

## 13D checkpoint

Source-defined factory construction, serial queues, resource reservation, facility closure and reactivation, maintenance and turn resolution are implemented. Commands are authenticated, revision guarded and replay safe. Participant views expose only their own industry records. The scheduler commits upkeep and production together.

Focused Node/SQLite tests passed 20/20 locally. This checkpoint covers factory construction only. Shipyard, dry dock and training facility production, captured facility retooling, other products and full scenario setup remain unavailable pending their authoritative adapters. No production deployment or merge was made. The complete 13D milestone remains open until those capabilities are reconciled and tested.

## 13E checkpoint

Strategic axial coordinates, seeded galaxy generation, unknown hex markers, beacon topology, access policies, route quotes, gate works and maintenance are implemented. The turn boundary resolves economy, industry and gate upkeep in one revision-guarded write. Gate fees transfer credits atomically through the ledger. Private access lists remain owner-only.

The bundled map is fictional. Generated maps require a scenario ruling for home systems and valid initial links. Impossible link rolls are rejected for scenario review. Actual fleet movement, off-beacon navigation, exploration results and encounter resolution remain for later integration. Route quotes do not move fleets. No deployment or merge was made.

Focused Node/SQLite tests passed 29/29 locally. Next is 13F, diplomacy and trade. The earlier 13D factory-only exclusions remain open.

## 13F checkpoint

First-contact rolls and communications guards, ambassador rendezvous, travel, treaty consent, trade bonuses, peace and war records, public news and cargo exchanges are implemented. The authenticated API accepts diplomatic intent. Trusted adjudicators record first contact, encounter completion and cargo delivery. Strategic turns advance diplomacy alongside economy, industry and geography.

The example scenario supplies explicit ambassador travel times. Travel requires an approved itinerary. A meeting without a neutral base requires ambassadors to return home after closure. War ends existing trade at the next unposted boundary and retains previous ledger entries. Cargo transfers require both parties to have their agreed stock at delivery.

Focused Node/SQLite tests passed 36/36 locally. Actual encounter completion and physical cargo delivery still require the later tactical and movement adapters. Legacy snapshots need explicit diplomacy initialisation. No merge or deployment occurred. Stage 13D's earlier exclusions remain open. Next is 13G, intelligence and private information.

## 13G privacy checkpoint

Audience-controlled administrative notices and restricted map projections are implemented. Participant route quotes, diplomatic meeting requests and travel requests respect map disclosure. Trusted rulings support grants, revocation and replay-safe persistence. Legacy maps remain public by default.

Focused Node/SQLite tests passed 41/41 locally. Observation generation and espionage adjudication remain unimplemented, so the full 13G milestone remains open. No merge or deployment occurred. Stage 13D exclusions also remain open.

## 13H checkpoint

Research purchases, year advancement, centre construction and upkeep, and bilateral joint programmes are implemented. Research advances with the strategic turn. Owner projections exclude other empires' research and the random stream. Scenario catalogue entries provide year-based eligibility through a shared check.

Focused Node/SQLite tests passed 46/46 locally. The example catalogue is fictional. Published asset-specific availability data and production adapters must be integrated before those assets can use the check. Legacy saves require explicit research initialisation. No merge or deployment occurred. Next is 13I, colonies and administration. Earlier 13D and 13G exclusions remain open.

## 13I checkpoint

Colony control, population groups, growth, mixed-population choices, belt eligibility and civic unrest are implemented. Economic ownership follows the colony controller. End-of-turn events and production adjustments are recorded, including civil administration checks. Founding and control changes require trusted rulings.

Focused Node/SQLite tests passed 55/55 locally. Food shortages pause growth by scenario convention. Civil administration outcomes require explicit rulings; no combat or automatic political partition is simulated. Legacy saves require explicit colony initialisation. No merge or deployment occurred. Next is 13J, tactical campaign and battle-record integration. Earlier 13D and 13G exclusions remain open.

## 13J record integration checkpoint

A consent-based adapter links a local tactical campaign to strategic unit identities. Both participants supply their own mappings. Registration is a trusted scenario operation. Tactical snapshots remain authoritative and are read through the existing membership-checked storage interface. Link activation and settlement use additive SQL guards and revision-checked atomic writes. Settlements retain battle revision references and copy recorded dispositions once. Player projections omit the other participant's unit mappings.

The authenticated tactical-records endpoint accepts propose, answer and settle requests. Settlement reads stored results and cannot accept player-supplied outcomes. Legacy saves require explicit initialisation. Only single-system campaigns without routes are supported. Unmapped reinforcements and other unrecognised identities require reconciliation. Reusing a previously linked strategic identity in another campaign is currently blocked.

The full 13J milestone remains open. Crew experience, restoration, conversion, salvage and strategic clock coordination require their own reviewed adapters. The record adapter does not advance strategic turns or simulate tactical actions. Later interface and multiplayer acceptance stages remain pending.

Focused local Node/SQLite tests passed 59/59. No merge or deployment was performed.

## 13J administration and clock checkpoint

Crew identity, exact experience balances, grade thresholds, trusted experience awards and reassignment records are implemented. Administrative cases track restoration, conversion and salvage decisions without changing unit condition or producing assets. Previously settled unit identities can be linked to a later local campaign.

The optional strategic clock accepts trusted, consecutive tactical-turn certifications. Every fourth certification resolves the existing strategic boundary atomically. Campaign pulses do not certify turns. The direct strategic scheduler is disabled for clock-managed campaigns. Clock activation and certifications require trusted integration.

Focused Node/SQLite tests passed 63/63 locally. Operational lifecycle adapters remain pending. The full 13J milestone remains open. No merge or deployment occurred.


### 13J.1 — automatic tactical-turn certification

Implemented for an explicitly designated linked battle. The adapter reads the persisted battle turn and revision, checks the matching snapshot, and certifies only local turns that have advanced. Successful game requests reconcile the clock, with reads also retrying deferred work. The fourth certification commits the strategic boundary with the clock. Source revisions are rechecked on write.

Binding and handover are trusted scenario operations. A mid-turn binding excludes that partial turn. A finished battle's final turn is not counted unless the persisted counter advanced. Handover requires the previous source to be finished and fully reconciled. Other battles and campaign pulses do not advance this clock. Long backlogs reconcile in batches of 64 turns.

Focused Node/SQLite tests passed 66/66 locally. No deployment or merge occurred. Remaining 13J work includes end-to-end experience adjudication and operational lifecycle integration.


### 13J.2 — battle experience adjudication

Implemented verified experience posting for settled linked campaigns. Activation captures the crew roster; older links require an explicitly reviewed roster backfill. Participation and winners come from the validated campaign result. Exceptional modifiers and recorded rolls require trusted assessments. Missing or contradictory assessments, changed ownership requiring crew reconciliation and stale battle revisions fail closed.

Awards are posted once with stable receipts and private crew balances. Expert-roll entitlements and recorded chart results are tracked separately. The local policy counts positive earnings towards each 1,000-point entitlement, without re-earning thresholds after penalties or reassignment. No officer ability effects are applied.

Focused Node/SQLite tests passed 71/71 locally. The trusted assessment and roster-review boundaries require an authorised adjudicator. Operational lifecycle work remains open. No merge or deployment occurred.


### 13J.3 — restoration record checkpoint

Restoration review records now reference a settled unit outcome and its source revision. Trusted decisions record eligibility evidence and preserve a private audit trail. Duplicate cases, stale revisions and mismatched battle evidence are rejected. Approval records a decision only and leaves unit condition unchanged.

Focused Node/SQLite tests passed 74/74 locally. Operational restoration remains unimplemented. Existing generic cases require separate review before migration. No merge or deployment occurred.


### 13J.4 — conversion review checkpoint

Private conversion dossiers record the settled source identity and distinct externally reviewed source and target references. Trusted decisions require eligibility evidence. Duplicate dossiers, stale source revisions and mismatched battle evidence are rejected.

Approval records a decision only. Asset configuration and identity remain unchanged. Existing generic cases require separate reconciliation. Focused Node/SQLite tests passed 77/77 locally. Operational conversion remains unimplemented. No merge or deployment occurred.


### 13J.5 — salvage attribution checkpoint

Private salvage dossiers link a settled unit outcome to an externally reviewed decision. Approved records require a unique recovery reference. A unit cannot receive a second approved attribution, even through a different linked campaign. Replays, stale source revisions and conflicting decisions are checked.

The adapter records attribution only. It creates no assets or credits and changes no unit condition. Legacy generic cases require separate reconciliation. Focused Node/SQLite tests passed 80/80 locally. Operational salvage remains unimplemented. No merge or deployment occurred.


### 13J.6 — end-to-end validation

The administrative integration test exercises a file-backed SQLite save, close and reopen. It links two participants, certifies a strategic boundary from persisted turn metadata, settles a seeded result, posts experience and records restoration, conversion and salvage reviews. It verifies private HTTP projections, replay protection, stale evidence rejection and disabled-feature access.

The battle boundary is a seeded fixture. This test does not execute battle actions, change unit condition or create recovered assets. The full 13J operational lifecycle remains open. Browser acceptance, Cloudflare D1 integration and release validation remain for later stages.

Focused Node/SQLite tests passed 81/81 locally. No merge or deployment occurred.


### 13K — interface and turn management

The opt-in campaign dashboard provides campaign creation and invitation acceptance, a known-space map, route quotes, gate controls, economic records, industrial queues, research, diplomacy, colony priorities and private administrative records. The server remains responsible for command validation and privacy.

Players can mark themselves ready or reopen readiness for the current strategic turn. Signals use command receipts and revision checks. Readiness is advisory and does not freeze orders or advance the clock. Strategic advancement continues to depend on trusted tactical-turn certification.

The dashboard does not implement the operational restoration, conversion or salvage lifecycle described in the 13J checkpoints. Multiplayer persistence and full acceptance remain in 13L. No deployment or merge is implied.

### 13L — multiplayer persistence and acceptance

Completed the persistence and interface acceptance scope on top of
`96507adde6fd56550e08ee1ec2403424b3e43836`. Two independent browser contexts
exercise invitation acceptance, readiness, replay, stale revisions, private
research views, outsider denial and reopening a file-backed database. The
fixture uses the production screen and Worker route with test identities.

Independent SQLite connections exercise competing writes and replay after
reopen. A separate Miniflare D1 test applies the additive migration, writes
through the Worker route, restarts the local D1 runtime and checks persistence,
privacy and replay. The central CI planner selects the focused browser and
persistence checks for grand campaign changes.

Local validation passed for the grand campaign Node/SQLite and D1 tests and the
two-player Chromium acceptance. The browser fixture supplies identities at the
route boundary, so production authentication and a hosted D1 deployment are
outside this evidence. The 13J operational lifecycle remains open. No merge,
remote migration or deployment occurred. 13M remains the integrated release
validation and preparation stage.

### 13M — integrated validation and release preparation

The full local test suite and production build passed on the campaign
candidate. The D1 test now supports the installed Miniflare API. The browser
suite also exercises the built application with real local account routes
and an isolated database. See [release preparation](grand-campaign-release.md)
for evidence, the current main conflicts, deployment safeguards and rollback.

The trial integration with main has unresolved conflicts. The final
Consolidated merge gate must run on the reconciled candidate. No merge,
remote migration or deployment occurred. The operational lifecycle noted in
13J remains open.

### Main reconciliation

Merged main `3970ae343a67d510f3b3166418abbdafb7c9547c` into the campaign
branch. The rules-index documentation conflict retained both changes. The
integrated Node suite passed 4,240 tests. The published candidate requires
the final Consolidated merge gate. See the release preparation record.

### 13J strategic lifecycle accounting

Trusted lifecycle commands reserve strategic availability, post approved
costs, and record certified completion or cancellation. Conversion changes
only an opaque strategic classification reference. Reviewed abandoned assets
can be disposed of with approved proceeds or discarded. Replays, stale
source revisions, duplicate jobs and insufficient funds fail closed.

The adapter does not implement physical repairs, equipment changes or
tactical recovery. Completion requires external certification. The full
operational lifecycle remains open. Four focused lifecycle tests and the
grand campaign suite passed locally. No deployment occurred.

### 13J operational scheduling follow-up

Added optional strategic facility scheduling, repair-point stock purchases,
structural work accounting, variant timing and reviewed salvage dispositions.
Completed work rechecks settled tactical evidence in the database write.
The interface displays owned facilities and work. Focused campaign tests
cover scheduling, recovery followed by restoration, conversion timing,
replay and changed battle evidence.

The scheduler uses reviewed scenario profiles. Tactical component state,
armour replacement, tug execution, cross-empire custody and battlefield
cleanup remain open. The full operational lifecycle therefore remains
incomplete. No merge or deployment occurred.

### 13J operational completion stages

| Stage | Scope | Status |
|---|---|---|
| 13J.7 | Single-battle battlefield cleanup scheduling and evidence | Complete |
| 13J.8 | Cross-empire strategic custody and salvage disposition | Complete |
| 13J.9 | Tactical condition provenance and structural restoration integration | Complete |
| 13J.10 | Strategic variant eligibility and return-to-service validation | Complete |
| 13J.11 | Integrated lifecycle, persistence, privacy and release acceptance | Complete for strategic scope; final CI required |

13J.7 schedules cleanup for a settled local campaign containing exactly one
battle. The trusted adjudicator supplies a complete reviewed derelict inventory
and combat-point values. Cleanup takes one strategic turn plus one for each
complete 4,000 points. This rounding convention is recorded in the source
audit. Duplicate fields and stale battle evidence are rejected. Completion
does not transfer ownership or recover an asset. Multi-battle field evidence
requires a separate review.

The campaign suite passed 98/98 locally. The updated PR must pass its
Consolidated merge gate. No merge or deployment was performed.

### 13J.8 cross-empire strategic custody

Trusted adjudication transfers a reviewed abandoned asset to a different
empire following a verified tug receipt. Retention requires an explicit
eligibility decision. Sale posts proceeds to the recipient once, while
disposal posts no proceeds. The original crew stays with its original empire
and is detached from the transferred asset. Retained assets remain unavailable
until their restoration and return-to-service checks are satisfied.

The transfer rechecks settled tactical and battle revisions atomically.
Historical records retain their original provenance. The recipient may open
restoration or conversion reviews against the retained asset. Participant
projections exclude the other empire's private evidence and financial details.

The campaign suite passed 101/101 locally at that checkpoint. Stage 13J.9 follows.

### 13J.9 structural condition integration

Complete for source-backed ship hull structures. Settled tactical snapshots
supply version-bound structural tracks, including abandoned-ship condition
from battle outcomes. Scheduled structural work updates the strategic track
ledger primary first. Original evidence remains immutable. Preparing a fresh
local campaign carries the structural marks into its tactical hull; linking
rejects mismatched condition or catalogue revisions.

Legacy or unrecognised hulls without structural evidence retain their
existing reviewed-profile path. Structural preparation never changes other
condition fields. Whole-location armour replacement remains outside the
structural adapter. Return-to-service decisions are covered in 13J.10. The campaign suite passed 103/103 locally.

### 13J.10 strategic eligibility and service certification

Directional variant relationships are checked against the asset's reviewed
source classification at start and during scheduling. Legacy in-progress
conversions without relationship evidence pause until a trusted backfill.
Completion of restoration, conversion or retained salvage creates a service
hold. A separate trusted certificate must identify condition, eligibility and
catalogue evidence before the asset becomes available. Structural work must
be complete and no tactical link or work may remain active. Later work
supersedes the earlier hold.

Service certification rechecks the settled source revisions atomically.
Participants see only their own review records. No player route accepts
certificates. This is strategic certification of externally reviewed condition
and catalogue evidence; it does not change tactical equipment or implement
whole-location armour replacement. Those limits require separate integration
before claiming complete tactical conversion or armour support.

The campaign suite passed 107/107 locally. 13J.11 integrated acceptance remains
pending. No merge or deployment occurred.


### 13J.11 integrated acceptance

The file-backed acceptance test exercises cleanup, foreign retention,
restoration, certification, repeated commands and private participant views.
It closes and reopens SQLite at multiple boundaries. It verifies the original
crew remains detached, structural evidence remains immutable, the recipient
cannot use the asset before certification, and completed work is recorded once.

The campaign suite passed 108/108 and the full Node suite passed 4,260/4,260.
The production build, two-player browser acceptance and local Worker release
smoke passed. Run the Consolidated merge gate on the published revision before
release approval.

This validates the strategic lifecycle. Catalogue identity attestation now
checks the registered hull ID and revision before converted assets can return
to service or link. Existing structural provenance must match the target.
Whole-location armour replacement and reconciliation of differing hull
identities remain outstanding.
No merge or deployment has been performed.

### Post-13J catalogue identity checkpoint

Trusted reviewers can bind a completed conversion to a registered hull ID and
revision. Certification requires the same catalogue reference, and tactical
linking checks the bound identity. Replayed attestations are idempotent;
changed commands and stale source evidence are rejected. No player endpoint
accepts attestations. Existing structural provenance must match the target
identity. No tactical component state is changed.

Further work before a complete Grand Campaign release includes the remaining
13D facility and production exclusions, 13G observation and espionage
adjudication, 13E fleet movement and exploration integration, 13H published
availability data, differing-hull condition reconciliation and whole-location
armour replacement. Review the earlier checkpoints for exact boundaries.
The Consolidated merge gate and release approval remain required.

### Priority 1 identity validation follow-up

The service review now displays whether a converted asset's catalogue identity
is awaiting attestation or has been attested. The trusted identity comparison
reports a provenance conflict when the proposed identity differs from the
recorded one. Existing evidence is retained and conflicting attestations are
rejected. No condition records are rewritten.

This does not complete Priority 1. Differing-hull condition reconciliation
and whole-location armour support remain unresolved. The campaign suite passed
108/108 locally. The published revision requires the Consolidated merge gate.

### Full condition handoff checkpoint

For newly settled recognised hulls with a complete portable condition, the
structural record retains that condition and prepares it for the next local
campaign. Completed structural work updates the corresponding saved tracks.
This is an initial handoff and does not implement general SCS repair,
whole-location armour replacement or differing-hull condition reconciliation.
Those requirements remain open, as does integrated battle acceptance.

### Priority 1 Stage 1 — persistent SCS contract

The condition inventory, capture and restore boundary, privacy, provenance,
legacy-save handling and required acceptance are documented in
[the persistent SCS contract](grand-campaign-persistent-scs.md). The existing
portable adapter copies the full condition object but selects inventory and
advanced fields. Full specialist coverage, immutable full-condition evidence,
general repairs, armour replacement and differing-hull reconciliation remain
open. The existing partial handoff is not a complete persistent SCS lifecycle.

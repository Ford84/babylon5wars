# Grand Campaign Architecture Decisions

## Boundaries

- Add a distinct grand campaign domain under shared modules. Keep versioned definitions, state validation, order validation, phase resolution and projections separate. Avoid dependencies from standalone battle code to the grand campaign.
- Add Worker routes behind a new opt-in flag. Reuse authentication and membership checks. Every mutation checks campaign membership, expected revision, phase and an idempotency key.
- Use additive database migrations for campaign metadata, membership, revision-bound state, private orders, ledger and resolution receipts. Use atomic compare-and-swap batches. Retain existing tactical snapshot readers and migrations unchanged.
- Keep immutable source profiles separate from campaign instances. Persist generated values, random outcomes, phase receipts and scenario policy versions. Do not reroll on load.
- Expose public, owner and referee projections independently. Filter all API responses and event feeds. Treat inaccessible objects as absent in player views.
- Use a narrow tactical adapter with stable campaign/unit IDs, linked battle IDs, revision checks and exactly-once result application. Reuse existing battle services. Pause only the affected strategic scope where supported.
- UI routes include an empire overview, map, economy ledger, production queues, diplomacy and orders. Show phase readiness, outstanding decisions and the last committed revision. Avoid changing standalone navigation.

## Interfaces and invariants

| Boundary | Contract |
|---|---|
| Definitions | Versioned scenario, body/facility profiles, initial state and explicit optional policies |
| Commands | Actor, campaign ID, expected revision, request ID and validated intent |
| Resolver | Immutable phase snapshot plus persisted random stream produces next state and events |
| Ledger | Typed debit/credit entries balance against inventory; no negative spendable stock |
| Persistence | Atomic revision update, receipts and ledger; replay returns previous result |
| Projection | Audience-specific read model; no private order or intelligence leakage |
| Tactical adapter | Stable identity, legal transfer, immutable result and idempotent return |

## Turn lifecycle

1. Resolve strategic upkeep once, including completions, income, maintenance and status checks.
2. Accept private strategic orders and government choices under phase guards.
3. Freeze the order set at the defined boundary. Resolve tactical order and action phases in the published sequence.
4. Persist encounter handoffs and wait for valid receipts before advancing affected state.
5. After four tactical turns, advance to the next strategic boundary under the approved clock policy.

The sequence above is a proposed software lifecycle. The source does not define how existing tactical campaign pulses map to Appendix C turns. No automatic conversion is enabled until the mapping is approved.

## Delivery and verification

13B establishes identity, membership and persistence. 13C adds a pure economic ledger with source fixtures. 13D adds facility queues and resource reservation. 13E adds map and route validation; its geometry contract must be available to 13B fixtures. 13F and 13G add agreements and private information. 13H and 13I add research and colony state. 13J connects existing tactical records through the adapter. 13K builds the interface. 13L exercises two independent accounts, save/reopen, replay and privacy. 13M runs the integrated gate and prepares release documentation.

Each milestone requires targeted tests, source references and a recorded commit. Include migration rollback compatibility, duplicate requests, stale revisions, deterministic replay, insufficient funds, visibility and concurrent updates. Full release validation belongs at 13M.

## Release safeguards

Keep the feature disabled by default. Use isolated preview databases and accounts. Never alter production campaign records for testing. A rollback must retain readers for any persisted new format. No automatic merge or deployment.

## 13B implementation boundary

The grand campaign state module validates stable empire, system, body and member IDs. The owner creates a two-empire example and the second account must accept its invitation. Pending members see only the invitation summary. Accepted members see the example's public territory map. Ownership decisions use an internal, idempotent adjudication interface with revision-guarded persistence; no player-facing transfer endpoint is available. Database tables are additive. Runtime routes are opt-in through GRAND_CAMPAIGN_ENABLED. Later intelligence rules must introduce audience-specific projections before hidden territories are enabled.

## 13C persistence and execution

Economic state is optional for legacy snapshots. New bundled scenarios initialise it explicitly. The internal operation boundary applies consecutive strategic upkeep, ratified agreements and charges through revision-guarded persistence. Replays do not post twice. The API exposes only the member's empire account, owned body details and ledger. No public endpoint can advance time or issue arbitrary credits.

Economic ownership follows the system owner at upkeep. Mixed populations and contested colony administration remain for 13I. Upkeep does not yet advance the tactical clock or run automatically. Use a future authorised scheduler to coordinate these boundaries. Long ledger history will require pagination or archival before large-scale release.

## 13E geography boundary

Geography is an optional versioned snapshot section. New bundled campaigns initialise a fixed example map. The generator returns scenario definitions and rolled link requests for review. Existing snapshots require an explicit trusted initialisation. Gate policies, works and route quotes use the authenticated membership projection. Link rulings and transit receipts are internal interfaces for future scenario and movement adjudicators. Gate upkeep is included in the atomic strategic turn operation. The public quote does not execute movement.

## 13F diplomacy boundary

Diplomacy stores contact outcomes, ambassadors, meeting consent, offers, wars and public news in a versioned snapshot. Player commands use membership-derived identity and revision guards. Private offers and contacts are projected only to the participating empires. Travel uses scenario-defined times. Trusted adjudicators record encounter completion and physical cargo delivery. Trade income remains in the existing economic ledger and is not posted twice.

## 13G audience boundary

Versioned visibility policies govern system-map disclosure and administrative notices. Participant projections filter map references and route quotes using the authenticated empire. Trusted rulings change audiences through the existing revision-guarded store. Legacy snapshots retain the public-map default until explicitly initialised. Public news remains separate from restricted notices.

## 13H research boundary

Research state records per-empire years and remainder points, scenario catalogue eligibility, centres, joint agreements, ledger entries and private random state. Purchases use the economic ledger. Joint agreements originate through bilateral diplomacy. Strategic turn resolution advances research in the same revision-guarded write. The participant projection contains only the participant's research records and omits the random stream. Production adapters must check eligibility at acceptance and completion using the shared research boundary.

## 13I colony boundary

Colony records own population groups, growth progress and control. System ownership remains a separate geographic record. The economy uses the colony controller for income and food. The strategic turn resolves growth and civic events after upkeep, diplomacy and research. Player growth choices use the authenticated membership and revision guard. Founding, control changes and civil administration outcomes use trusted rulings. Legacy initialisation captures a historical event baseline.

## 13J administrative record adapter

Strategic identities are registered by trusted scenario setup. Each participant maps only their own tactical units. Activation requires an unchanged tactical revision and complete mappings. A unique database link prevents a tactical campaign being attached twice. The settled result is derived from the validated tactical snapshot and finished battle revisions. SQL guards recheck revisions in the same transaction as the strategic update. Player-facing projections include only the viewer's unit mappings and outcomes.

The adapter currently accepts local single-system campaigns. It records dispositions without inferring missing outcomes, crew awards or facility work. Unmapped units and changes to linked results fail closed. Administrative and clock boundaries are described below.

## 13J administration and clock

Crew records remain distinct from unit records. Experience uses exact rational balances for reassignment. Trusted decisions carry source references and replay protection. Case records preserve decisions and do not execute work or modify unit condition. Player views contain only the player's administrative records.

An opt-in clock stores certified tactical-turn ordinals and unique source references. The fourth certification invokes the existing strategic boundary in the same revision-guarded write. A pulse has no implicit duration. Certification is an internal integration boundary, and the direct scheduler cannot bypass an enabled clock. Legacy saves require explicit initialisation.


## 13J.1 designated battle clock

A trusted scenario binding designates one linked battle as the clock source. Persisted local turn increments certify completed turns. Matching game and snapshot revisions and turn counters are required, and the same evidence is guarded during the strategic write. Campaign pulses remain independent.

The first persisted battle revision at turn one can be bound from its start. Later bindings begin with the next full turn. A handover requires the previous source to be finished and all advanced turns reconciled. Other battles do not contribute to this source. This policy requires explicit scenario selection and does not establish a universal simultaneous-battle clock.

Authenticated game requests retry reconciliation after successful writes and on reads. A reconciliation failure leaves the game response intact and is retried on a later request or by the trusted reconciliation function. No public endpoint accepts turn certificates.

## 13J.2 experience adjudication

The link records the crew assignment at activation. Legacy links require a reviewed backfill. The trusted adjudicator reads the settled tactical snapshot, derives participation and the winner, and requires reviewed facts for exceptional modifiers and rolls. A change of ownership that invalidates the recorded assignment requires separate reconciliation.

The write checks the settled link, tactical revision and finished battle revisions. Stable receipts prevent repeated awards. Player projections retain private crew balances. Expert-roll records track chart results without applying officer effects.


## 13J.3 restoration review records

A private review dossier links an administrative case to a settled unit outcome. A trusted reviewer records the eligibility decision and evidence reference. The write checks the settled campaign and battle revisions. A source outcome can have only one dossier for the same unit and link.

The review does not alter unit condition, create assets or execute work. Legacy generic cases require separate reconciliation.


## 13J.4 conversion review records

A private conversion dossier links an administrative case to a settled unit outcome and opaque source and target references. A trusted reviewer records the eligibility decision. The write checks the settled campaign and battle revisions. A source outcome can have only one conversion dossier per unit and link.

The references are external attestations. This adapter does not validate asset configuration or modify the asset. Legacy generic cases require separate reconciliation.


## 13J.5 salvage attribution records

A trusted reviewer records eligibility and an external recovery reference against a settled unit outcome. The revision-guarded write checks the source campaign and battle revisions. Approved attributions are unique by unit identity and recovery reference. Player projections expose only the owner's records.

Attribution does not create assets, credit resources or change unit condition. Those effects remain outside this administrative adapter.


## 13J.6 validation boundary

The end-to-end administrative test uses the real persistence and route handlers against a file-backed SQLite adapter. It seeds authoritative battle metadata and reopens the database between phases. It verifies clock coordination, settlement, experience, private review records and rejection of stale evidence. The fixture does not exercise the battle engine, physical lifecycle operations or Cloudflare bindings.

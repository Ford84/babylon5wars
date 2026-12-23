# Persistent SCS condition contract

## Purpose and authority

Each strategic ship needs a private, server-owned condition record that
persists across battles. The displayed SCS is generated from that record and
the pinned hull catalogue. An SVG or screenshot may be retained as a
historical reference, but cannot by itself drive later combat or repairs.

The tactical campaign already defines a version 1 portable ship condition in
`shared/campaign-condition.mjs`. This document defines the intended Grand
Campaign use of that contract and distinguishes existing behaviour from work
still required. It is not evidence that every specialist hull has been
validated for carryover.

## Condition inventory

The portable record copies the complete `trial.condition` object, rather
than selecting a fixed list of damage fields. Its current shape and consumers
are authoritative. This includes the following families and any additional
fields present in the object.

| Field or family | Current source or role | Persistence requirement |
|---|---|---|
| `condition.damage.tracks` | SCS system identifiers and marked boxes | Preserve each track and its marks against the pinned hull definition. |
| `condition.damage.armourLoss` | Permanent armour reduction keyed by system or location ID | Preserve each entry. Repair may clear it only after the campaign's whole-location work completes. |
| `condition.damage.destroyedSections`, `sectionsLost`, `shipDestroyed` | Section and ship destruction state | Preserve consistent destruction state. A destroyed ship cannot use the ordinary survivor carryover path. |
| `condition.damage.criticalCandidates` and other damage properties | Critical resolution and specialist-specific damage | Preserve the complete object, subject to battle-end resolution and explicit reset rules. Do not infer that an omitted optional field is pristine. |
| `condition.damage.specialist` and hull-specific subrecords | Specialist hull condition | Preserve through reviewed specialist adapters. Unsupported states must fail closed. |
| `condition.effects` | Critical and other effects, including weapons, thrusters, engine, sensor, reactor, initiative, fire control and hangar effects | Preserve the complete object and rebase local turn values. Apply only campaign-authorised recovery. |
| `condition.lastCriticalTurn` | Local battle clock | Reset at restoration according to the existing adapter. |
| `inventory` | Selected persistent trial fields listed below | Preserve values and explicitly review additions to trial state. |
| `advanced` | Shields, jammers, adaptive armour and gravitic generators | Preserve selected state and validate the target hull supports it. |
| `jump` | Readiness turn and powered status | Rebase readiness to the new encounter. |
| `fighterFlights`, `shuttles`, optional `captives` and `shadowFlights` | Surviving carried craft and specialist state | Preserve only after the existing aftermath rules resolve their disposition. Validate and remap battle-local IDs on restore. |

The current inventory whitelist comprises `ammunitionReserve`,
`ammunitionReserves`, `yMissileReserve`, `marineReserve`,
`replacementPilots`, `ballisticLaunchers`, `disabledOfficers`,
`killedOfficers`, `cargo`, `vorlonPower`, `capturedWeaponsLocked`,
`marineCapture`, `originalOwnerId`, `osatControlLost`,
`osatStabiliseThrough` and `vorlonAutonomous`. Other fields in
`trial` or `advancedSystems` are not automatically portable merely because
they exist. A complete specialist audit remains required before claiming every
possible persistent field is covered.

The envelope pins `version`, `initial`, `catalogId`, `dataRevision`
and `sourceTurn`. The record also contains `condition`, `inventory`,
`advanced`, `jump`, `fighterFlights` and `shuttles`, plus optional
specialist fields. New persistent fields require an explicit compatibility
decision and tests.

## Capture and provenance

A finished authoritative battle and its saved revision feed tactical
aftermath. `captureCampaignCondition` copies the private trial condition.
Aftermath resolves craft and dispositions, validates the captured condition
and updates surviving tactical units. An abandoned outcome may contain the
condition because the unit may no longer be in the live tactical roster.
Destroyed ships are handled as outcomes, not restored through the survivor
path.

Grand settlement checks the completed tactical campaign and its battle
revisions. `captureGrandStructures` currently stores a complete portable
condition when it can obtain one for a recognised hull, alongside the settled
link, source revision, hull identity and structural evidence. Records without
a complete portable condition remain possible. The current field is
`structures.records[].portableCondition`; its structural `original` field
is immutable evidence, while `tracks` and the portable condition are working
state. New full captures retain a separate `originalPortableCondition` snapshot.
Structural repairs and preparation change only working copies. Legacy records
without this field remain readable; never reconstruct original evidence from
repaired working state. A full audited repair ledger and trusted legacy backfill
remain outstanding.

Condition must be copied from a trusted stored battle or tactical outcome,
never supplied as player JSON. A settlement must commit its condition and
revision guards atomically. Captured ships need ownership and crew decisions;
private condition follows the authorised custodian.

## Storage and disclosure

The present Grand Campaign state is stored in `grand_campaigns.state_json`
under the campaign schema and revision. Member access is checked at the worker
boundary and writes use a revision guard. `grandStructuresView` projects
owned-unit summaries rather than the portable payload. Tactical campaign views
filter unit conditions to their owner. The complete SCS requires a future
owner-authorised read projection or endpoint if it is to be displayed directly
in the Grand Campaign. Historical records, opponent projections, logs and
errors must not expose another empire's private condition.

Before allowing larger fleets, measure stored snapshot sizes and D1 limits.
The tactical campaign has separate paged snapshot handling. Grand state
currently embeds these records in its JSON, and scalability and retention
have not been validated.

## Restore and repairs

A fresh local campaign is prepared from the latest authorised strategic
condition. The pinned identity and revision must match and all tracks must
match the target hull. The existing tactical adapter validates the portable
condition, restores the full condition and selected persistent fields,
rebases battle clocks and remaps carried craft. It deliberately drops or resets
battle-local orders and selected temporary state. Grand linking must reject a
mismatched or stale condition.

An SCS repair changes the working condition only when its authorised job
completes. Source evidence remains available. SCS box work costs one repair
point per destroyed box. Kitchen Sink p. 280, section 14.11, also requires
replacement of the entire affected location's armour for one repair point per
box in that location. Repair stock, facility eligibility and scheduling
must be checked atomically. The existing Grand scheduler updates structural
marks only. General box and armour work remain unimplemented.

A conversion to a different hull requires a reviewed mapping for all
condition-bearing fields, including tracks, armour, effects, inventory and
specialist state. Unmapped fields must not silently disappear or become
undamaged. The current catalogue identity check rejects conflicting structural
provenance. Differing-hull reconciliation is not implemented.

## Existing saves and migration

- A legacy strategic unit without structural evidence or a portable condition
  remains readable. It must not be treated as a verified pristine ship.
- A structural-only record remains readable, but cannot establish the rest of
  the SCS. Before full restoration it needs a trusted backfill from a matching,
  immutable tactical or battle snapshot, or an explicit reviewed resolution.
- A complete version 1 record is validated against its pinned hull and
  revision. Unknown versions, invalid tracks and incompatible catalogue
  revisions must be rejected rather than defaulted.
- Backfills and future format migrations must be idempotent, revision guarded,
  auditable and tested with existing saves. Do not overwrite original battle
  evidence. Missing evidence requires review.
- No database migration was introduced for this contract. Future storage
  changes must preserve existing readers and use additive migrations.

## Acceptance required

Tests must cover full damage and armour loss through battle, settlement,
database close and reopen, player privacy, preparation and a subsequent real
battle. Add repair and armour accounting, cancellation, replay, concurrent
writes, stale battle evidence, ownership transfer, legacy backfill and
different-hull mapping tests. Verify source snapshots remain unchanged and
unsupported data fails closed. Current tests demonstrate selected paths and
do not establish complete SCS coverage or a full operational lifecycle.

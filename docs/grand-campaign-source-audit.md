# Grand Campaign Rule Reconciliation

## Authority and interpretation

Source: Advent of Galactic Wars — Completely Unauthorized Kitchen Sink Edition, draft 17 April 2013, chapter 14 (PDF pp. 270–285), Appendix C (p. 288). Unofficial campaign rules. B5W 2E remains authoritative for existing tactical resolution. This document separates printed rules from implementation conventions. No missing ship statistics are inferred.

## Source decisions

| Reference | Printed rule or subject | Implementation decision |
|---|---|---|
| 14.1, pp. 270–271 | Hex generation, bodies, populations, deposits and gates | Seed generation once and persist results. Support authored maps too. Keep physical bodies distinct from system ownership. Store initial die results and derived values. |
| 14.1.2, p. 270 | Up to four beacon links, closest eligible gates, no duplicate intersystem lane | Model gates and lanes separately. Validate capacities and connectivity. Home systems require an external link. Do not silently regenerate a map on reload. |
| 14.1.3–14.1.9, pp. 270–271 | Body types have distinct population caps, growth, food, economic and maintenance values | Store type, population, growth progress, deposits and generated values separately. Enforce belt eligibility by faction profile. Use a versioned table for each body type. |
| 14.2–14.2.1, p. 271 | Credits, devaluation and mutually agreed trade; trade bonus begins on the next strategic turn | Use integer ledger entries and explicit treaty effective turns. Referee-dependent devaluation is a scenario event, never an automatic judgement. |
| 14.2.2–14.2.3, pp. 271–272 | Gate access, closure, construction and upgrades | Distinguish access policy from operational status. Reserve costs on acceptance, mark upgrades unavailable for their printed duration. Resolve route availability at the authoritative turn boundary. |
| 14.3.1–14.3.2, pp. 272–273 | Facilities have capabilities, costs, maintenance and production rates; ship construction duration uses rounded-up factor/rate | Version facility profiles. Queue jobs against specific facilities; reserve inputs once. Validate size eligibility and source costs before enqueueing. |
| 14.3.2.4–14.3.2.5, p. 273 | Dry docks and retooling have distinct costs, prerequisites and time | Represent these as separate job kinds. Do not treat a dry dock as an ordinary construction yard. Preserve original ownership and retool status. |
| 14.3.3–14.3.6, pp. 273–274 | Training facilities, decommissioning, base construction and capacity | Keep facility capacities and maintenance explicit. Decommissioned assets retain location and identity. Apply source-specific reactivation requirements. |
| 14.3.7–14.3.9, p. 274 | Fleet-wide availability, exploration exception and vessel decommissioning | Apply restrictions to the whole eligible fleet. Exploration is an explicit scenario setting. Retain service-date validation and archived assets. |
| 14.4, pp. 274–275 | Maintenance, endurance and supply are distinct | Track separate due dates, reserve stores and maintenance status. Supply range is four hyperspace hexes, with eligible depots extending it. Persist out-of-maintenance duration and pass its effects to existing rules interfaces. |
| 14.5–14.6, pp. 276–278 | Orders and movement operate across hyperspace and local space | Store order intent, origin, destination, route and progress. Use slowest eligible ship for coherent force speed. Local movement uses half speed rounded up. Validate restrictions before accepting orders. Delegate encounter resolution to existing systems. |
| 14.7–14.8, pp. 278–279 | Local theaters and intelligence have separate scopes | Represent theater membership explicitly. Keep private observations separate from authoritative positions. Publish only authorised projections and retain observation timestamps. |
| 14.9–14.10, pp. 279–280 | Encounters and experience affect persistent units and crews | Use existing encounter interfaces and persistent result receipts. Track crew identity and experience separately from hull identity. Apply source eligibility and awards once. |
| 14.11–14.13, pp. 280–281 | Restoration, variant conversion and salvage have distinct eligibility | Separate facility jobs, conversion and salvage receipts. Preserve unit identity and condition; never recreate a lost unit from a replay. Use reviewed catalogue relationships. |
| 14.14, pp. 281–282 | Ownership changes can leave mixed populations and continuing unrest | Model colony ownership, population groups and occupation separately. Preserve historic population and ownership records. Consequential contested outcomes require reviewed scenario rules and explicit adjudication. |
| 14.15, p. 283 | First contact uses a modified roll and communications restrictions | Store one contact record per empire pair. Persist modifiers and result. Keep diplomatic access separate from general visibility. Route unresolved encounters through the existing adjudication boundary. |
| 14.16, p. 283 | Research advances availability by a technology year; 100 points per year at 30 credits per point | Track each empire's year and research balance. Joint agreements produce separate recorded rolls for each party. Validate availability at order time and completion. |
| 14.17, pp. 283–284 | Empire-wide unrest, production modifiers and possible civil war | Store unrest and event history. Evaluate at strategic upkeep. Use source thresholds and explicit event receipts. Referee-discretion modifiers require scenario policy. |
| 14.18–14.20, p. 284 | Espionage, news and cargo | Separate private intelligence from public news. Cargo uses typed quantities and capacity. Trade transfers must be atomic and cannot spend the same stock twice. |
| 14.21–14.22, pp. 284–285 | Diplomacy requires ambassador travel; four economic starting tiers | Track ambassador location, meeting and agreement effective dates. Use source tier packages as scenario presets, with explicit overrides recorded. |
| Appendix C, p. 288 | Strategic upkeep and orders; four tactical turns per strategic turn | Use a durable strategic phase and four tactical turn slots. Preserve Appendix C ordering. The existing campaign pulse is not yet proven equivalent to a tactical turn. |

## Economic reconciliation

Body profiles are source-derived. Population cap, growth interval and farming differ by type. Terrestrial and oceanic bodies have a cap of 60 and 40 respectively. Barren, irradiated and asteroid bodies have a cap of 20, while gas giants have no colony population capacity. Growth intervals are 5, 15, 10 and 20 strategic turns for terrestrial, oceanic, barren and irradiated bodies. Asteroid eligibility is faction-specific. Consult 14.1.5–14.1.9 for the complete profile before implementation.

Trade requires both parties' agreement and adds 10% to economic value beginning the following strategic turn. Maintain separate credit, ore, HA ore, food and maintenance balances. Do not equate economic value with maintenance capacity. Deposit quantity is generated once under 14.1.4 and remains a persistent resource.

Production is constrained by facility type and rate. Ship build duration is the ceiling of the source factor divided by production rate. Costs, eligibility and capacity must be validated together. Facility maintenance failure halts work. Research and government effects have their own scheduled completion/effective turns.

The source allows referee judgement and contains ambiguous rounding and timing. Proposed conventions are recorded below and must be confirmed before affected runtime behaviour is enabled.

## Decisions and unresolved interpretations

| Topic | Decision | Status |
|---|---|---|
| Clocks | Keep strategic turns, tactical turns and campaign pulses separate. Store integer counters and an explicit mapping policy. | Architecture fixed; mapping needs designer confirmation |
| Rounding | Keep exact fractional intermediate values; round only at a documented rule boundary. Reject fractional stock until a scenario policy is approved. | Proposed convention |
| Resource timing | Reserve at order acceptance, consume on completion or according to a documented cancellation policy. Apply upkeep in a single deterministic phase. | Proposed convention |
| Parallel orders | Validate against a frozen phase snapshot; resolve in stable order with persisted random receipts. Never expose another player's pending orders. | Architecture fixed |
| Trade stacking | Track each agreement separately. The source does not settle multiple concurrent bonuses or caps. | Designer decision required |
| Devaluation and discretionary events | Only explicit scenario/referee events can trigger discretionary effects. | Architecture fixed |
| Encounter handoff | Link to the existing tactical campaign using stable IDs and immutable result receipts. Pause affected strategic progression until resolved. | Architecture fixed |
| Contested ownership | Maintain provisional status until an authoritative result or referee ruling is recorded. | Architecture fixed |
| Optional rules | Enable only reviewed scenario policies. Unsupported cases produce a clear validation error. | Architecture fixed |
| Long campaigns | Paginate history and bound per-request data. Preserve receipts and private history. | Architecture fixed |

No runtime implementation is authorised by a source citation alone. Decisions marked proposed or requiring confirmation remain gated. Further source verification is required for each detailed table before coding.

## Approved conventions — 18 December 2026

The designer approved all three recommendations. One strategic turn contains four tactical turns; campaign pulses remain separate until a duration is defined. Retain exact fractional intermediate values, round income down and costs up when posting, and preserve fractional carryover where practical. Distinct ratified trade agreements each add 10% of the original economic value from the next strategic turn; duplicate agreements do not add bonuses. These conventions are versioned scenario policies for the forthcoming economy and clock stages.

## 13C economic implementation

- Profiles and population caps follow 14.1.3–14.1.9, pp. 270–271. Scenario inputs retain economic and farming die results. The sample uses fixed rolls. Deposit quantity follows 14.1.4. Extraction capacity is an explicit scenario input.
- Ordinary ore output applies the body mineral modifier. HA ore is kept separate. Reserves decrease by the raw extraction amount. This is a scenario convention pending any more specific source interpretation.
- Table 14.22 starting credits, ore, HA ore and facility entitlements are available as presets. Facilities are instantiated in 13D.
- Upkeep consumes pooled food and records shortages. Population growth, starvation consequences, civil unrest and colony status are deferred to 13I. Facility maintenance expenditure belongs to 13D.
- The approved trade bonus applies additively to base economic value after ratification, beginning on the next strategic turn. Distinct treaty keys prevent duplicate agreement records.
- Credits, ordinary ore, HA ore, food and maintenance have separate ledger balances. Income carries fractional hundredths; charges round up. Current 13C rates are exactly representable in hundredths. Future fractions such as thirds require an exact rational representation before those costs are enabled.

## 13D factory implementation

Kitchen Sink, chapter 14, pp. 272–273, §§14.3.1.1–14.3.1.3 and 14.3.4. Factory profiles retain the published production values, costs, maintenance and build times. Medium factories build small factories and large factories build medium factories. The factory build time governs construction of facilities. Closure takes half the build time rounded up, with a minimum of one turn. Reactivation takes one turn for small facilities and two for medium and large facilities.

Implementation conventions: one job per facility at a time, costs reserved on acceptance, maintenance paid each active or transitional turn, and work paused when maintenance or territorial ownership is unavailable. Facilities and jobs retain their original owner. These queue and reservation conventions are implementation decisions. Focused tests cover eligibility, atomic costs, replay, serial processing, closure, reopening, shortages, ownership, privacy and SQLite persistence.

Shipyards, dry docks, training facilities, retooling and other products remain disabled pending dedicated adapters and source reconciliation.

## 13E geography implementation

Kitchen Sink pp. 270–272, §§14.1–14.1.2 and 14.2.2–14.2.3: hex rolls, body counts and categories, gate placement, beacon capacity, access and gate works. Sections 14.6.1 and 14.6.3, pp. 277–278, establish hex distance, coherent speed, local body order and half-speed rounding. The generator stores results and leaves unknown hexes without contents.

The implementation uses axial hexes, deterministic seed rolls and stable ID tie breaks. Initial lane generation rejects unsatisfiable rolled degrees. Links between a system pair are unique. Route quotes minimise hops, then fees, then stable leg IDs. Gate entry locks permit exits; offline beacons prohibit both. The suggested fee range is capped at 10 in this implementation. Gate construction and upgrades reserve resources on acceptance. Upgrading gates remain unavailable until complete. Maintenance shortages leave gates unavailable for that turn. A change of territorial control locks entry pending a new policy.

Scenario adjudication creates links. A separate authorised movement resolver must validate fleet position, timing and ship count before recording transit. No movement, sensor checks or exploration adjudication is inferred from a route quote. Unknown hexes and the example map are public markers in the current scenario projection. Private intelligence belongs to 13G.

Focused tests cover generation, geometry, links, restrictions, fee conservation, construction, upgrades, shortage, ownership changes, replay and SQLite persistence.

## 13F diplomacy and trade

Kitchen Sink p. 271, §14.2.1, grants each willing empire a 10% economic bonus from the next strategic turn. The approved policy adds distinct agreements against base economic value. Sections 14.15, 14.19–14.21, pp. 283–285, cover first contact, news, cargo and ambassador negotiations.

First contact uses a recorded d10 roll with +1 for communications problems, −1 when both are exploring, and cumulative temperament modifiers of +2 aggressive or −2 pacifist per empire. A result of 5 or less is peaceful. Hostile contact blocks communication until a trusted encounter completion is recorded. No battle is simulated by this module.

Ambassadors travel to an agreed meeting system before offers can be accepted. Meetings without a neutral base require a return home after closure. The source supplies no ambassador speed, so scenarios provide explicit itineraries and durations. The example durations are fictional.

Trade and peace require bilateral consent. A war declaration ends existing trade at the next unposted boundary as an implementation convention. Public news announces effective trade and declarations of war or peace. Cargo agreements support credits, ore and HA ore at one box per unit. Both sides' stock is checked before an atomic delivery posting. Physical delivery and capacity verification require a trusted movement ruling. These are implementation boundaries for later integration.

## 13G private-information checkpoint

Section 14.19 (p. 284) distinguishes public news from private information. The application now supports explicit audience restrictions on administrative notices and system-map records. Existing scenarios retain public map visibility unless a trusted scenario ruling changes it. Current owners retain access to their own systems. Restricted map entries, associated links and itinerary references are filtered from participant views. Route quotes use the participant's visible map.

Audience changes are trusted administrative rulings with revision checks and replay receipts. They cannot be submitted through player routes. Revocation affects future responses and cannot erase information already received. This checkpoint does not implement observation generation or espionage adjudication.

## 13H research and availability

Kitchen Sink §14.16 and §§14.16.1–14.16.2, p. 283, define research year advancement, purchases, research centres and joint programmes. Each 100 points advances the empire's year by one. Purchased points cost 30 credits each. Centres cost 500 ore and 1,500 credits, take four strategic turns and require 50 maintenance points per turn. Each funded centre generates 1d6 points. Joint programmes between empires not at war generate separate 1d3 rolls per participant per strategic turn.

The implementation retains remainder points, records rolls and uses a persisted scenario random stream. A centre may first produce on its completion turn. Unfunded centres pause. Joint agreements require bilateral diplomatic consent, begin on the next strategic turn and pause during war. Either participant may withdraw. These timing and withdrawal conventions are implementation decisions. A centre whose system changes hands pauses pending a future ownership ruling.

Availability entries are opaque scenario catalogue IDs with first-year values. The example IDs and years are fictional. The availability check is available to production adapters at order acceptance and completion. Published asset-specific catalogue data and production adapters remain separate work.

## 13I colonies and administration

Kitchen Sink §§14.1.3–14.1.9 (pp. 270–271) provide population caps and growth intervals. Section 14.14.5 (p. 282) requires separate native and occupying populations, with the first growth point going to the occupier and later points chosen by the controller. Sections 14.17–14.17.2 (pp. 283–284) define civic unrest, production adjustments and civil administration checks.

Population groups and colony control are stored separately from system ownership. The economic controller receives the colony's outputs and supplies its food. Occupation preserves existing groups. A controller chooses subsequent mixed-population growth. Founding and changes of control require trusted rulings. Belt colonies require an explicit capable-empire profile.

Growth progresses once per strategic turn while the empire has sufficient pooled food. Shortages pause growth without inventing population losses. This is a scenario convention. Production adjustments affect extraction, food and research-centre output, with fractional carry retained. Economic value and maintenance capacity remain separate from production throughput.

Unrest events are applied at the end of the strategic turn. The source's thresholds determine production percentages and civil-war checks. An active civil administration record is created on a successful check. Its outcome requires an explicit ruling. No combat or automatic political partition is simulated here. Historical events are not replayed when a legacy save is initialised.

## 13J implementation boundary

Sections 14.9–14.13 require persistent identity and distinct records for experience, restoration, conversion and salvage. The administrative adapter preserves linked identities, recorded dispositions and result revisions. It does not award experience or infer eligibility for subsequent work. Those interpretations remain pending. Appendix C clock coordination remains separate from record settlement.

## 13J administrative reconciliation

Kitchen Sink pp. 279–281, §14.10 and Table 19, establish crew experience and grade thresholds. The administrative ledger supports trusted award facts and recorded rolls. The implementation treats multipliers as applying to positive earnings, applies penalties separately and floors the balance at zero. These ordering and floor conventions are implementation choices. Transfers to an unrelated unit halve experience using exact fractions. Individual officer effects and automatic award adjudication remain outside this checkpoint.

Sections 14.11–14.13 have distinct eligibility requirements. The current case records preserve external decisions only. No restoration, conversion or salvage execution is enabled by closing a case.

Appendix C specifies four tactical turns per strategic turn. The approved convention leaves campaign pulses independent. The clock therefore requires a trusted tactical-turn certification and never infers one from a pulse.


## 13J.1 timing implementation

Appendix C defines four tactical turns per strategic turn. The approved policy keeps campaign pulses independent. For scenarios with a designated linked battle, the persisted battle turn counter provides completion evidence. The designation, exclusion of partial turns and explicit handover are implementation conventions. No elapsed time is inferred from pulses or unrelated battles.

## 13J.2 experience interpretation

Kitchen Sink pp. 279–280, §14.10 and Tables 19–21, provides experience awards, penalties, grades and expert chart rolls. Participation and victory use stored results. Exceptional classifications and rolls require reviewed evidence. Ship chart duplicates are rejected for reroll.

The implementation counts positive earnings towards each 1,000-point entitlement and preserves consumed entitlements after penalties or reassignment. Applying the same threshold to fighter crews is a scenario convention. Expert chart effects remain outside this accounting adapter.


## 13J.3 restoration boundary

Section 14.11 concerns restoration eligibility and processing. The administrative checkpoint preserves source provenance and external review decisions. It does not determine operational eligibility from unit condition or execute restoration. The review decision requires an external evidence reference.


## 13J.4 conversion boundary

Section 14.12 concerns conversion. The administrative checkpoint records reviewed source and target references and an eligibility decision. It does not infer eligibility or execute configuration changes.


## 13J.5 salvage boundary

Section 14.13 concerns salvage. The administrative record preserves externally reviewed eligibility and attribution against the settled source. It does not calculate yields or perform recovery. Unique attribution is an implementation safeguard against duplicate records.

## 13J strategic lifecycle accounting

Kitchen Sink pp. 280–281, §§14.11–14.13, distinguish restoration,
refits and salvage. The strategic adapter records externally authorised terms
and certificates, reserves availability, posts approved costs and disposal
proceeds, and preserves the original settled identity and revision. It never
infers eligibility, pricing, duration or proceeds from missing data.

A conversion records an opaque strategic classification reference. It does
not change equipment or component state. Restoration changes strategic
availability only after external certification. Salvage disposal accepts a
reviewed abandoned asset and records either sale proceeds or discard.
Cancellation retains posted costs as an implementation convention.

Physical repair, equipment changes and tactical recovery are outside this
adapter. These actions require separate authorised evidence and are not
simulated here. Consequently the complete operational lifecycle remains open.

## 13J strategic operations follow-up

Kitchen Sink pp. 280–281 gives one repair point per damaged block, one
credit and one ore per point, a shipyard limit of 50 blocks per tactical
turn and a base limit of 20. Refits require a compatible shipyard or dry
dock and take half the original construction time, with a minimum of one
strategic turn. Salvage requires a floating derelict with intact primary
and reactor and a tug for one tactical turn.

The optional strategic scheduler uses reviewed asset and facility profiles,
reserves purchased points and allocates four tactical slots per strategic
boundary. It rounds fractional refit turns up and treats factory point
purchases as immediate. Facility queues run in insertion order. Salvage
requires a unique externally verified tug receipt. The existing review
boundary remains responsible for eligibility and sale proceeds.

The scheduler records strategic structural work and classification changes.
It does not write tactical component state, execute tug movement, calculate
whole-location armour replacement, or implement cross-empire custody and
battlefield cleanup. These remain open for operational integration.

### 13J.7 battlefield cleanup

Kitchen Sink p. 281 §14.13 specifies one strategic turn after combat plus
one strategic turn for every 4,000 combat points of derelict ships in the
field. The scheduler counts complete 4,000-point groups. This is an
implementation convention for partial groups. It accepts reviewed values for
every abandoned unit in a single settled battle and rechecks the tactical and
battle revisions when scheduling and completing. Multi-battle fields remain
unsupported pending a reviewed field inventory. Cleanup completion leaves
custody and individual salvage decisions unchanged.

### 13J.8 cross-empire custody

Kitchen Sink p. 281 §14.13 permits salvage of floating derelicts with intact
primary and reactor sections. Retention for subsequent restoration or refit
requires reviewed recipient eligibility. Other dispositions are sale or
destruction. The trusted custody boundary records the tug receipt and
eligibility decision, preserves the original battle provenance and detaches
the original crew. Proceeds are externally valued and credited once to the
recipient. No player endpoint can supply custody decisions or valuations.

### 13J.9 structural provenance

The campaign's portable condition provides hull structure marks at the
settled tactical revision. Abandoned ships use the outcome's portable
condition because they may no longer appear in the local unit roster.
The strategic ledger retains the original marks and records structural
work against those tracks in primary-first order. A fresh tactical campaign
can receive a version-bound structural seed. Other condition fields remain
unchanged. Unrecognised hulls require reviewed legacy evidence.

### 13J.10 strategic variant and service decisions

Kitchen Sink pp. 280–281 §§14.11–14.13 distinguish restoration, compatible
shipyard or dry-dock refits, and salvage. The strategic adapter requires a
reviewed directional source-to-target relationship and rechecks it during
work. Completion creates a hold until an authorised condition, eligibility
and catalogue certificate is recorded. Zero structural marks alone do not
establish return-to-service readiness. Legacy work without relationship
evidence pauses for review.

The certificate records external verification. This stage does not execute
tactical equipment changes or whole-location armour replacement. A tactical
target catalogue binding still needs integrated acceptance.


### 13J.11 acceptance evidence

A file-backed SQLite test follows cleanup, retained custody, structural
restoration and service certification across database reopenings. It checks
participant projections, command replay, immutable original structural marks
and service holds. This is strategic acceptance using reviewed fixture evidence.
Tactical target catalogue binding and whole-location armour replacement remain
outside the implemented adapter.

### Catalogue identity attestation

The strategic service boundary now requires a trusted target catalogue
reference for completed conversions. The registered hull identity and revision
must match, including any existing structural provenance. The tactical link
checks the same identity. This is metadata validation only. A different hull
with existing structural evidence requires a separate reviewed reconciliation.

### Priority 1 metadata review

Catalogue identity comparison uses the recorded identity and revision only.
A conflict requires separate review and cannot be resolved by relabelling
historical evidence. The participant view reports attestation status for
owned reviews. No condition changes are made by this comparison.

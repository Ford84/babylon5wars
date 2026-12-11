# Shadow integration: main reconciliation and completion plan

## Baselines and status
- main: d056d37bc49541e2d8202aae3803990bc8d07dee
- preserved ten-stage branch: c1da8f2f9e183303301e050881901cae5ff9b6a9
- common ancestor: cfabdc461e5c87cc7fde11d309a5f39fb81f4c90
- Comparison: main 103 commits ahead of ancestor, Shadow 32; 244 main files, 121 Shadow files, 46 overlapping. 75 non-overlapping Shadow files transferred; all 46 overlap files examined. 25 combined without textual conflicts; 21 contained 41 conflict hunks.
- Original Shadow stage 10 workflows passed. That does not certify this combined branch.
- No production merge, deployment, source-hull or weapon promotion. Text reconciliation is not proof of semantic compatibility. The original stage branch and overlap-01.json through overlap-10.json in docs/shadow-reconciliation preserve exact alternative changes. The merge helper is a historical comparison aid, not a release tool.

## Decision register
| Overlap file | Disposition |
|---|---|
| automated-battle | Preserve main debris handling and Shadow autonomy refresh. Review battle phase sequencing. |
| ballistic-piercing | Preserve main dynamic weapon origin. |
| battle-command-operations | Combine main terrain launch with Shadow carrier recovery. Verify mutually exclusive commands. |
| battle-self-repair | Main repair and canonical diffuser handling, plus psychic lock guard. |
| beam-damage | Preserve main specialist location/reroll and origin; pass slicer armour bypass and heavy piercing overkill flags. |
| centauri-combat-data | Preserve main Flash and add staged fighter tendril and permanent armour arguments. |
| fighter-weapons | Preserve landed restriction and Shadow polarity readiness. |
| flash-damage | Retain main; defer individual Shadow Flash replay extensions until canonical damage tests. |
| guided-combat | Main authoritative guided damage, plus permanent armour bypass; deferred individual fighter and split slicer guidance needs reapplication and testing. |
| guided-criticals | Main canonical critical protocol; no second diffuser ledger. |
| self-repair | Main restoration, plus Shadow repair exclusions. |
| shield-decisions | Segmented attack identity while keeping main shield method. |
| ship-condition | Main specialist pilot and damage, Primordial pain divisor, phasing and Bio-Drive projections. |
| vorchan-damage | Main canonical damage port and advanced armour rules; port staged slicer profile, first-hit protection, phasing fatality and recovery overflow. |
| vorchan-tier-adjudicator | Main adjudication plus slicer flags. |
| weapon-interception | Preserve main First One multiplier and staged segment-specific rating. |
| weapon-targeting | Combine called-shot restrictions; review actual incoming aspect. |
| CriticalActions.jsx | Keep main canonical protocol, defer stage-only controls. |
| MovementActions.jsx | Main compact controls plus rescue restriction. |
| OperationsActions.jsx | Main dimensional wrapper plus Shadow recovery interface. |
| RepairActions.jsx | Main repair interface. |

## Canonical architecture
Use hull.shadowEquipment and damage.specialist for reviewed physical diffuser segments, pilot and marks; never run both pilot/diffuser damage ledgers. The earlier shadow.* capability descriptors are staging metadata, not a second authoritative state. Recovery and full-phasing checks now consume canonical diffuser state when available; carrier initialisation rejects an unreviewed canonical hull. Keep main First One weapon origin, armour, sensor, repair, terrain and dimensional admission. Vortex wrapper delegates to main pure calculation. Resolve overlapping Bio-Drive and Slicer calculations and special-drive state transitions before enabling equipment. Preserve stage test fixtures and source records; do not infer arc or physical cell data.

## Completion sequence
1. **Consolidation gate:** run full Node/import/build and consolidated PR gate; review all diagnostics against the pinned revisions. Register focused Shadow tests in existing CI dependency planner as needed (no duplicate PR workflows). Review legacy helpers and adapter signatures, guided Flash/criticals/replay, individual fighter and split slicer fire, armour/adaptive/EM interactions and explicit origins. Resolve equipment source mapping and canonical chart token, with verified physical segments, sides, IDs, cells and arcs. Validate Bio-Drive allocation and special-dimensional drive admission without weakening main rules. Tests must exercise real source-registered hulls, not just isolated fixtures.
2. **First playable hull: Patrol Cruiser.** Original Wars of the Ancients SCS, 950 points; primary-only layout, Bio-Drives, pilot, diffusers, Light Molecular Slicer and phasing. Confirm printed N/A engine efficiency against rulebook and implement movement accordingly. Source review independent; exact layout and mandatory typography, static/editable SCS, existing model if available. Use regular ship import and acceptance process. No activation before gate.
3. **Destroyer, Scout and Strike Destroyer.** Source weapons and mounts, phasing pulse and cutter effects, ELINT/Scout interaction, special movement and cross-race defence. Review variant restrictions.
4. **Cruiser, Carrier and Dreadnought.** Standard slicer and Vortex Disruptor, full guided split/defensive allocation, actual jump point transitions, source-verified hangar/structure mapping, individual Fighter Bomb purchase and deployment, linked damage, fighter diffusers, recovery and late critical timing. Reuse main Cruiser layout review, which is not a finished registration.
5. **Primordial Battle Cruiser.** Heavy Slicer, canonical pilot resilience, source-derived enhancement and points/power calculations, 33% deployment restriction, actual 24-fighter complement and reviewed SCS.
6. **Regeneration Outpost (stage 9).** Stationary pivot, four independent hangars, weighted ten-point cells and their physical Fighter Bomb links, two self-repair systems, scenario valuation and source geometry.
7. **Special scenarios (stage 10).** After-EW telepathy phase, owner-safe target/LOS and immunity checks, temporary movement restrictions and restoration, fighter ordering, autonomous fighters and victory accounting; Energy Cloud actual power, jump, fighter and terrain effects, UI. All optional rules default off. Do not activate until accepted.
8. **Release.** Cross-faction battle tests against younger races and Vorlons, terrain/hyperspace/dimensional regression, exact source review, consolidated gate, then normal PR merge and deployment process. Verify production separately.

## Outstanding rulings and blockers
- Vortex base hit 20 in rules vs 24 printed on sheet; no hidden default.
- Heavy Slicer one-turn ordinary piercing permitted by Wars of the Ancients text (p59), conflicting printed Battle Cruiser card.
- Bio-Drive engine efficiency N/A, source meaning requires review.
- Primordial first-hit interpretation is one penetrating damage point; enhancement pair costs need adjudication.
- Recovery overflow random intact-system selection provisional; source says random system but specifies no table.
- Outpost weighted physical cell links unresolved; scenario points must not default to zero.
- Telepathy overlapping lock and cloud special-mode classification provisional; exceptional Ancient telepathy outstanding.
- Local checkout unavailable due DNS; connector-based comparison and limited module-body syntax checks are not a build or test suite. Obtain exact-head CI and full integrated acceptance before merging.

## Stage 11 follow-up (11 December 2026)
- Reconciliation source baseline remains unchanged; no Shadow release or production deploy. The source-backed Patrol Cruiser profile is scoped for acceptance, not publicly registered. Its original SCS was reviewed at page 1: 180 physical damage cells, 14 systems, 12 tendrils (80 capacity each side), 950 CP, HCV, five 3-point Bio-Drives. Its printed N/A efficiency and zero extra power are represented explicitly: no purchased thrust for this profile. The Compendium general Bio-Drive rule does allow purchase when a rating is printed, so this is not a universal race-wide source ruling. Do not infer an efficiency for other hulls.
- The latest completed full Node suite before the refit/individual fighter follow-up was 3,233 passes and one inherited Centauri asset failure (run 48765404082). All four source-backed Patrol tests passed. Main's 28 offending files matched the variant and parent blob hashes. Dedicated visible refit labels and active/inactive physical-cell outlines were generated from each registered period and source geometry without changing the original sheet or removing the uniqueness test. The accessibility title is allowed by the trusted SVG renderer (text only). Original source glyphs remain intact.
- WotA pp. 57–59 independently reviewed: first pilot hit is ignored (ambiguous whether an entire volley or one wound), pain per 20, one symmetric discharge-rating increase up to five points with incremental cost (15 to 18 = 255), one extra symmetric tendril pair priced at capacity × rating, no fighter enhancement. Single-turn heavy Slicer ordinary piercing is explicit in the prose despite the contradictory mode header; retain documented prose precedence. Telepathy defaults off, with specific exceptional powers left to their source sections. These documented interpretations do not authorise activating unreviewed equipment. Vortex discrepancy, random recovery overflow table, first-hit scope and outpost physical associations still require a source ruling or explicit scenario policy.
- Guided direct, Flash and Pulse damage now journal the individual fighter defender tendril choice. Source fighter remains disabled; other fighter-tier and full carrier scenarios require their own live acceptance. The consolidated gate must be green on the exact final head, including source assets and build.

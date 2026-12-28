# R6 — Controlled active interception adjudication

## Source and setup

At simulator main revision 3bd07ff42c894ee6330a2bda6ab6b8b7bacae83b, two identical Vorchan v3 2E/SF ships were placed three hexes apart. Both used eight offensive EW and no defensive EW. Alpha declared one full-charge Plasma Accelerator attack. Beta declared either one or both guns of one Twin Array for defensive use, then assigned those guns to the announced attack. Fixed die calls make the cases reproducible.

The version 3 Vorchan sheet gives the Twin Array intercept rating −2 and two shots per turn. It gives the Plasma Accelerator fire control +3 against a heavy combat vessel and −1 range per hex. Compendium pp34 and 49 describe declarations, per-attack defensive allocation and degradation. Page 71 permits splitting Twin Array guns and applies normal degradation when both defend against the same shot.

## Observed resolution

| Case | Base threshold | Defensive contributions | Final threshold | Roll | Outcome |
|---|---:|---|---:|---:|---|
| One gun | 20 | −2 | 18 | 20 | Miss |
| Two guns | 20 | −2, −1 | 17 | 20 | Miss |

The base threshold is 12 defence + 8 offensive EW + 3 fire control − 3 range. The journal records the assigned mount, gun and attack ID, the contributions and final hit decision. Reserved guns record lastFiredTurn 1 after use. No damage dice or damage outcome were recorded for the miss.

The captures are controlled actual simulator commands, rather than observations of a full autonomous fleet battle. The commands and journals are stored in controlled-interception-one.json and controlled-interception-two.json. The source scripts use the same recorded simulator revision, not the research branch implementation. The initial full charge is an explicit test setup assumption.

## Verification

The automated-battle and weapon-interception test suites passed 25 tests on this simulator revision, including defensive declaration, privacy and consumption. The captured one- and two-gun results independently agree with the printed Twin Array rating and Compendium degradation example. Their arc and range were accepted by the simulator; independent full geometric and state verification remains a separate check.

## Remaining limits

This closes the conventional active-defence event gap for the selected controlled configuration. It does not demonstrate interception against ballistic weapons, defensive fighter flights, or the same behaviour in a multi-ship autonomous engagement. It does not establish the full damage and critical state reconstruction or validate all EW and initial readiness assumptions.

The Vorchan's printed Plasma Accelerator values govern this configuration. No global change is inferred from a generic Compendium example. No CP calibration or production data change is included.

## R6 assessment

Full R6 acceptance remains open. The 47 battle-harness tests, source examples, bounded event checks and these active-defence captures are evidence for the cases they exercise. Ballistic defence, broader cross-faction event-level comparisons, source-verified sensor and armour fields, complete damage histories and outcome sensitivity need independent review before a full certificate.

# R6 captured-event adjudication continuation

The regenerated seed 87 ledgers from simulator revision 3bd07ff were reviewed in addition to the hit and range arithmetic in REGENERATED-EVENT-REVIEW.md.

| Check | Head-on | Mixed fleet | Arithmetic mismatches |
|---|---:|---:|---:|
| Power commitment balance | 6 | 6 | 0 |
| Attack threshold component sums | 28 | 66 | 0 |
| Critical roll plus modifier | 1 | 1 | 0 |

Compendium PDF pp11–12 describe power allocation, pp37–38 targeting and p61 critical checks. The checks sum the values recorded in each event. They do not establish whether a power source, target category, EW allocation or modifier was legal.

A representative head-on event on turn 1 records a Vorchan plasma accelerator hit on forward structure for 22 points. The trace applies half of armour 5, rounded down to 2, and marks 20 boxes. This matches the plasma armour rule in Compendium p79, subject to independent confirmation of the selected target, structure track and source-specific full-charge damage. The source disagreement over the full-charge bonus remains open as recorded in R3.

The mixed-fleet ledger records a turn 1 acceleration from speed 0 to 2 costing 6 thrust for the Primus. Its sheet lists acceleration cost 3 per speed point, and Compendium p23 requires acceleration before movement. The arithmetic agrees. Full turn sequencing and each thruster's limits are not independently certified by this one observation.

The mixed-fleet trace records one 10-point raking segment against armour 5 with five boxes marked, consistent with Compendium p42 for a fresh location. Previous visits to the same location, shielding, system destruction and later overkill require review of the entire shot.

## Unresolved

The checks above do not constitute complete adjudication of all captured events. Initial configurations, EW legality, all movement primitives, firing arcs, readiness, defensive-fire choices, location tables, individual armour and critical effects remain open. Full R6 acceptance is withheld. The two source disagreement cases cannot be resolved by simulator agreement alone.

The original full ledgers were regenerated locally after workspace maintenance. The checked attack events are preserved in attack-events.json. The full state ledgers remain local and need durable storage for a reproducible comprehensive audit. No changes to production game data or Combat Points are made.

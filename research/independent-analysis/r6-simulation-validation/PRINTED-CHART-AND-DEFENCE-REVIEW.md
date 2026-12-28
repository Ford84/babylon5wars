# R6 source adjudication — printed charts and remaining cases

## Reassessment

R6 full acceptance remains open. The captured battles provide useful source-backed checks, but do not exercise active interception or establish complete legality of all events. The outcome is a partial validation, not certification of all combat mechanics.

## Printed hit charts

The user's Centauri Primus v3 2E/SF sheet and Centauri Vorchan v3 2E/SF sheet were independently reopened through Drive. The printed forward, aft and primary hit-chart intervals on both sheets agree with the registered tables. The Primus side chart agrees with both registered port and starboard tables. Names such as Jump Engine and Jump Drive are treated as the same system label.

All 64 guided location_rolled events in the mixed-fleet ledger were mapped to the printed intervals, with no mismatches. The head-on ledger contains no guided location_rolled events. The printed-chart-reference.py script encodes the independently transcribed intervals. It expects the two full ledgers at /tmp/r6-head-on-ledger.json and /tmp/r6-mixed-fleet-ledger.json.

## EW

The revealed allocations sum to the recorded available pools in all 14 records. Three head-on turns give each Vorchan eight EW, split two defensive and six offensive. Two fleet turns give each Primus ten EW split two and eight and each Vorchan eight EW split two and six. Compendium pp15–16 support combining and allocating available EW. These checks do not independently certify the original sensor icon value or every target and lock-on condition.

## Readiness and firing

All eight logged Battle Laser shots respect the three-turn per-mount interval, Compendium p33. Both head-on accelerators fire at charge three on turn 1 and at charge one on turns 2 and 3. The Vorchan sheet specifies reduced one-turn damage and Compendium p80 describes reset after firing. The full-charge +12 printed on this specific v3 sheet is used for this sheet's tests. The +5 generic p79 example remains an unresolved cross-source question and is not evidence to change other configurations.

Initial full charge is a scenario assumption requiring source and setup review. Power interruptions and every declaration have not been fully adjudicated.

## Interception

No active interceptor contribution appears in the 28 head-on or 66 mixed-fleet recorded attacks. Three added seed-42 scenarios, freedom-single, freedom-crossfire and ballistic-missile, did not yield active interception contributions in the weapons_fired records. No conclusion about complete defensive-fire eligibility or ballistic interception is drawn from these cases.

Focused simulator suites weapon-interception, pulse-interception-interface, battle-dice and thruster-criticals passed 21 tests. The interception tests include the twin-array sequence of −2 then −1 against one conventional shot, consistent with Compendium pp49 and 71. These are implementation checks with asserted expectations. They do not replace an independently adjudicated captured interception event.

## Damage and criticals

The earlier event checks account for attack roll comparisons, range arithmetic, raw dice, EW budget sums, two critical outcomes and selected armour examples. The full succession of location choices, armour and shielding, overkill, raking, simultaneous fire and destruction is not yet independently reconstructed for every volley.

## Required next evidence

Capture a scenario with an eligible active defence and independently examine the declarations, chosen defensive guns, degradation and resulting hit roll. Complete full state-based damage and EW reconstruction, verify printed sensor and per-system armour values, resolve applicable source discrepancies and expand scenario coverage before a full acceptance decision. No production or CP changes are made.

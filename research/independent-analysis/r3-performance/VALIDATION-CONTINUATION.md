# R3 source-backed validation continuation

The Compendium copy recorded in RULE-REVIEW.md was reopened. PDF pp37–38
give a worked targeting example. A target defence of 15, offensive EW 8,
defensive EW 4, fire control +3, distance 5, range penalty -1 per 3 hexes
and no lock-on produce a target number of 18. targeting_reference.py
reproduces that example. It uses rounded-up range intervals and doubles the
resulting penalty without lock-on. Its probability function is deliberately
restricted to target numbers 1 through 20. Special cases and thresholds
outside that range need separate review.

## Matched four-faction comparison

The card values and source hashes are documented in FOUR-FACTION.md. The
following conditional reference compares one declared shot from each printed
laser card, assuming a capital target with defence 15, one offensive EW,
zero defensive EW, a lock-on, a legal firing arc, clear line of sight, powered
and ready weapons, no interception or other modifiers, and independent fair
dice. It measures mean raw damage rolled per declaration, including misses,
before armour, hit location or other damage resolution. It does not account
for firing cycles or sustained and piercing options.

| Range | Primus | Omega | Sharlin | G'Quan |
|---:|---:|---:|---:|---:|
| 1 | 32.3 | 37.8 | 35.15 | 37.8 |
| 5 | 30.6 | 35.7 | 33.3 | 35.7 |
| 9 | 28.9 | 33.6 | 31.45 | 33.6 |

matched_comparison.py reproduces the fractions underlying the table. The
results change with the scenario and are not valuations. The four hulls
remain inventory-only under R1, and the Primus and Sharlin additionally have
authority flags. This is provisional use of fields transcribed from specific
source copies, not a general release of the records.

## Modes

The Compendium PDF p42 gives the 25-point raking example as sub-volleys of
10, 10 and 5. raking_reference.py tests that split only. It does not perform
hit-location or armour resolution.

PDF pp46–47 describe pulse grouping and the maximum pulse count. The
pulse_reference.py reference enumerates an ordinary d20 hit and d5 volley
count for thresholds from 1 to 20. It assumes independent fair dice and uses
a caller-supplied grouping and cap. It excludes defensive and fighter
exceptions. Its tests cover mass, a hand-enumerated low threshold and the cap.
The G'Quan light pulse and Omega heavy pulse cards both list grouping +1 per
4 and a maximum of 6, but full system eligibility remains held.

PDF p46 distinguishes general flash collateral from exceptions such as energy
mines. The G'Quan card specifies the energy mine's two distance bands. Its
interaction with units, target selection, defensive fire and edge conditions
has not been implemented or validated here. The Sharlin electro-pulse
dropout effect likewise requires its own source-specific model.

## Arc and interception limitations

The original G'Quan sheet was visually rendered. Mount diagrams are visible,
but exact arc boundaries have not been transcribed or checked against the
runtime geometry. Compendium p34 specifies that partially filled half-hexes
count and same-hex cases need further direction rules. This general principle
does not validate individual mounts.

The general defensive-fire declaration and degradation rules are recorded
in INTERCEPTION-REVIEW.md. Specific exceptions, fighter interactions and the
distinction between a defensive shot and passive interceptors require
independent checks. No values are released for these cases.

## Acceptance reassessment

R3 is advanced but not fully accepted. The source examples, targeted
cross-faction reference and mathematical checks support a limited subset of
ordinary targeting and mode behaviour. Full coverage of actual arcs, special
effects, defensive exceptions, firing cycles, representative system types and
their interaction has not been demonstrated. The pre-existing catalogue
authority and field-review holds remain. The suite contains 37 tests.

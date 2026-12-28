# R6 — Cross-faction damage transitions and printed hit charts

## Reassessment

The damage-track changes in the four captured seed-42 cross-faction histories now reconcile to recorded damage, repair or section-loss effects. Selected recorded location results agree with the printed charts. These checks do not establish that every preceding attack, target-facing choice or damage calculation was legal. Full R6 acceptance remains open.

## State changes

The full ledgers were regenerated at simulator main revision 3bd07ff42c894ee6330a2bda6ab6b8b7bacae83b. For each action, the check compares all marked-box values against the preceding state.

| Scenario | Changed track entries | Matched damage or repair | Explained by section loss | Unmatched |
|---|---:|---:|---:|---:|
| Hyperion missile | 3 | 3 | 0 | 0 |
| Dag'Kar mine | 24 | 24 | 0 | 0 |
| Vorlon | 17 | 13 | 4 | 0 |
| Shadow Cruiser | 11 | 8 | 3 | 0 |

The seven section-loss entries involve forward-mounted Vorchan systems reaching their registered box limits when the forward section is recorded lost. The Compendium PDF p41 describes destruction of systems attached to a lost section after weapons fire. The check validates the recorded mapping and timing boundary at this scope. It is not an independent transcription of every damaged system icon. The six-box Vorlon self-repair on turn 2 reconciles to its recorded repair event.

## Printed charts

The transcribed version 2 2E/SF Hyperion, Dag'Kar, Vorlon and Shadow charts and version 3 Vorchan chart were compared with recorded rolls. The checks matched 36 mine-damage trace entries and 33 guided location events. Some trace entries can refer to the same underlying roll. Shadow's printed “Structure” label is normalised to the simulator's primary_structure token. No differences were found in these selected records. No guided location rolls were recorded in the Hyperion missile run, so the result does not certify that chart in use.

## Reproduction and limits

Run cross-faction-transitions-reference.py and cross-faction-printed-charts.py with a directory containing the four regenerated full files named r6-ballistic-missile-ledger.json, r6-ballistic-mine-ledger.json, r6-vorlon-ledger.json and r6-shadow-cruiser-ledger.json. Compressed event journals without per-action state are already in evidence. The full local state ledgers are needed for the transition check.

These checks cover four seed-42 scenarios at a three-turn cap. They do not independently validate the full power, EW, movement, interception, firing, armour and specialist rules for every event or establish empirical balance. The existing source holds and earlier bounded checks remain in force. R7 protocol preparation may use the evidence with these qualifications. No CP value or production change is certified.

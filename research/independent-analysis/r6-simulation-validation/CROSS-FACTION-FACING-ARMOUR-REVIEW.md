# R6 cross-faction facing, armour and specialist review

## Recorded sample and source scope

Four seed-42 cases at simulator main revision 3bd07ff42c894ee6330a2bda6ab6b8b7bacae83b were reviewed. The four full per-action state ledgers are now preserved under evidence, compressed. The original v2 2E/SF Dag'Kar and Shadow Cruiser PDFs were reopened and checked against SHA-256 b62210cdccdb1d944269826525f8147b6d2793e45b5548123ab40274c6450e7f and 86ae9bec7c12802ec61aeeb85f0ace54634d14ed764f0664db3c966b46649343. The source-verified Vorchan and Vorlon sheets and Compendium revision are documented in CROSS-FACTION-DAMAGE-REVIEW.md.

## Checks

- For 27 ordinary recorded attacks, relative target bearing computed from the recorded hexes and facing selects a printed forward/aft or side defence value. No mismatch was found. None was on a sector boundary or in the same hex. This checks the reported base defence, not all movement history or shield choices. The missile case had no ordinary weapon events.
- Seventy-seven recorded damage trace entries with source-reviewed system mappings use the printed current armour. Twenty-two additional mine trace entries are location-only rerolls, not armour entries. The check does not certify that every hit location and previous armour state is legal.
- Sixteen Vorlon and six Shadow weapon events match the reviewed card fire-control and range-step values for their actual capital or heavy targets. Damage-mode examples and the Vorlon advanced-armour plasma exception are separately documented in CROSS-FACTION-DAMAGE-REVIEW.md and CROSS-FACTION-EVENT-ADJUDICATION.md.
- Eleven completed Dag'Kar mine outcomes contain nine direct hits, one fizzle and one scatter. Their recorded hit and scatter classifications, scatter-distance bound and nine ship-recipient 30/10 distance bands match Compendium p109 and the printed card. This does not validate every mine launch, facing or flash location selection.
- The ballistic_attacks_rolled records contain active defensive fire that the earlier ordinary-weapons-only scan did not see. Four of five Hyperion missile attacks had one −2 Twin Array gun each. Two of eleven Dag'Kar ion-torpedo attacks had four −2 guns each for −8, with no degradation. The selected defensive guns are unique within each recorded allocation. All sixteen logged ballistic thresholds equal their recorded components. Compendium pp49 and 103 describe no degradation against ballistics. This corrects the earlier incomplete observation about captured active defence. Arc eligibility and independent verification of every EW component remain separate.
- The user-directed Vorchan v3 full-charge 4d10+12 remains the applicable sheet value for this configuration. No global weapon substitution is inferred.

## Reproduction

Decompress the four evidence/*-seed42-full.json.gz files into a directory using names r6-ballistic-missile-ledger.json, r6-ballistic-mine-ledger.json, r6-vorlon-ledger.json and r6-shadow-cruiser-ledger.json. Run the five *-audit-reference.py scripts in this directory with that directory as the first argument. They check the recorded states and events against explicitly transcribed source values. The full ledgers include scenario states and random outcomes. Their timing values may differ on rerun.

## Acceptance assessment

These checks, the earlier damage-transition reconciliation and the selected source examples materially advance R6. They do not independently establish every declaration, prior state, target-facing choice for guided ballistics, simultaneous damage interaction or specialist rule. Four short seed-42 scenarios are not sufficient to assess general predictive accuracy or fleet balance. R6 full acceptance is withheld. A CP calibration framework may be prepared, but its numerical conclusions must not be treated as independently validated from this sample.

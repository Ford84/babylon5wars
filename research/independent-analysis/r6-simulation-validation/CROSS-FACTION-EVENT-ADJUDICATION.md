# R6 cross-faction source adjudication — Narn mine and Shadow slicer

## Sources

The Narn Dag'Kar v2 2E/SF sheet states Energy Mine 30/10, range 1–50 under the applicable mine rules, and two-turn rate. The Shadow Cruiser v2 2E/SF sheet states three-turn Molecular Slicer damage 16d10+36, raking in 15-point segments and ignoring armour. The Vorchan v3 sheet provides its aft hit chart and aft thruster armour. The user's Second Edition Rules Compendium supplies the mine procedures on p109 and general damage procedures on pp39–42.

## Dag'Kar mine event

Seed 42, turn 1, mount w_01 recorded a hit roll 12 and impact at (11,15). The Vorchan target was at (10,15), one hex from impact. The recorded recipient damage was 10, consistent with the sheet's second damage band. Aft chart roll 2 maps to main thrust on the printed Vorchan sheet. The trace applies the recorded thruster armour 4 to the 10-point volley and marks six boxes. This checks the recorded geometry, selected chart result and single-location arithmetic. It does not independently certify the original launch declaration or all later mine events.

## Shadow slicer event

Seed 42, turn 1, the recorded three-turn Molecular Slicer shot rolled 16d10 plus 36 for 135 damage, with a 15-point raking value. These fields match the printed three-turn Shadow Cruiser card. Seven raking_damage_assigned events are present, indexed 1–7 with total 9, each for 15. The traces for those seven segments show effective permanent armour zero, consistent with the card's armour-ignoring instruction.

The target is ultimately destroyed. The journal does not contain assigned events indexed 8 or 9 for this shot. Whether the two unassigned segments were correctly terminated after destruction requires an independent sequencing and final-state review. This is an evidence and possible implementation issue, not a confirmed game-data error.

## Reproduction

The journals captured in evidence/ballistic-mine-seed42-events.json.gz and evidence/shadow-cruiser-seed42-events.json.gz are the inputs. Run python3 cross-faction-events-reference.py followed by those two file paths. It checks the fields above and reports the two unrepresented segment events.

## Acceptance

R6 remains open for full acceptance. These examples add source adjudication to the previously reviewed Vorlon damage and repair event. They do not complete the independent review of all cross-faction histories, EW, timing, interceptor decisions or outcome validation. The unresolved slicer trace needs investigation and any supported correction must be rerun. No production changes or CP calibration have been made.

# R6 cross-faction source and damage-history review

## Decision

Full R6 acceptance remains open. Four cross-faction scenarios were regenerated with seed 42 at simulator main revision 3bd07ff42c894ee6330a2bda6ab6b8b7bacae83b. Their full captured state was used to produce cross-faction-damage-histories.json. The summary records every step where a damage-track mark changed and the last captured state associated with each action turn. It is a history of the simulator's recorded marks, not independent proof that each change was legal.

## Source scope

The original v2 2E/SF Hyperion missile cruiser, Dag'Kar, Vorlon Light Cruiser and Shadow Cruiser sheets were reopened. Relevant printed cards show Class-S Missile Rack control +3/+3/+3, Energy Mine 30/10, light and heavy Lightning Cannon 1d10+8 and 4d10+32, and three-turn Molecular Slicer 16d10+36. The recorded corresponding weapon formulas or cards agree in the reviewed events. Each configuration retains its R1 source and field restrictions.

The Vorlon PDF was independently downloaded and SHA-256 verified as 733c29f73501f32275cb2af5b0b68352cdcae000bf949b45be9de48559d7d596. The printed sheet shows forward retro thruster armour 5 and 25 boxes, forward structure armour 6, an EM shield factor 4, and notes Advanced Armor and Self-Repair.

## Adjudicated Vorlon event and recovery

On turn 1 the Vorchan's full-charge plasma shot rolled 10, 10, 9, 6 and used the Vorchan sheet's +12. Raw 47 less five hexes and shield 4 gives 38. A forward hit-location roll of 3 maps to retro thruster on the printed Vorlon chart. The recorded trace applies full armour 5 under the First One advanced-armour exception against Younger Race plasma, destroys its 25 boxes and passes eight to forward structure. Armour 6 leaves two marked. Compendium pp40–41 and p232 support these arithmetic steps. Independent shield facing and the entire previous declaration history remain outside this check.

On turn 2 the journal records six prior-turn retro-thruster boxes repaired during adjust. The captured marked count changes from 25 to 19. Compendium pp232–233 describe prior-turn self-repair and rate limits. Eligibility of every possible repair assignment was not exhaustively verified.

## Runs and history

| Scenario | Seed | Outcome | Captured action turns |
|---|---:|---|---:|
| Earth Hyperion missile versus Vorchan | 42 | Red wins | 1 |
| Narn Dag'Kar versus Vorchan | 42 | Turn limit | 3 |
| Vorlon light cruiser versus Vorchan | 42 | Red wins | 3 |
| Shadow cruiser versus Vorchan | 42 | Red wins | 1 |

A track-capacity check against registered hull profiles examined 15,827 per-action track states and found no marks below zero or above the registered box count. It does not independently verify the registered box counts against every original icon. The Vorlon repair makes a marked count decrease, so damage histories cannot assume monotonically increasing marks.

The captured event journals and initial states are included as compressed files. Full per-action snapshots are not included. cross-faction-damage-histories.json retains all per-step track changes and last captured state by action turn. Reproduction scripts require fresh full ledgers at the paths specified in damage-history-reference.py. The simulator runner and revision are identified in earlier R6 reports. Observed sample outcomes do not establish balance.

## Remaining acceptance work

Independently adjudicate the other track changes, location choices and event sequencing against each sheet and the applicable specialist rules. Verify source authority and fields for Hyperion, Dag'Kar, Vorlon and Shadow beyond the cited cards. Include multiple seeds and representative multi-turn fleets. R6 full acceptance remains withheld. Historical Combat Points are not calibration inputs.

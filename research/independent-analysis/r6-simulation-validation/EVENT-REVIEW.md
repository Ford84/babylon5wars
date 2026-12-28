# R6 event review and expanded outcomes

## Decision

Full R6 acceptance remains open. Ten additional seeded simulator runs completed without reported errors or off-board live units. A representative attack was checked against the source. The existing trace does not expose sufficient complete state and resolution evidence to adjudicate every relevant event in each battle.

## Expanded runs

Simulator main revision 3bd07ff42c894ee6330a2bda6ab6b8b7bacae83b. Reproduce using node scripts/ai-battle-simulation.mjs head-on mixed-fleet --seeds=1,42,87,123,456 --turns=4. Results are in expanded-battles.json with elapsed timing removed.

| Scenario | Seeds | Finished | Turn limit |
|---|---|---:|---:|
| Head-on | 1, 42, 87, 123, 456 | 2 | 3 |
| Mixed fleet | 1, 42, 87, 123, 456 | 2 | 3 |

Finished head-on results were red for seed 123 and blue for 456. Finished mixed-fleet results were red for 87 and blue for 123. Five seeds and a four-turn cap do not establish a balanced win rate.

## Event-level comparison

In the freedom-single scenario, seed 42, turn 1, the simulator logged battle-laser mount b1:laser_1:1 firing at r1. The Compendium PDF pp37–38 and the Primus v3 weapon card support the following scoped checks.

- Base defence 18, offensive EW 8, defensive EW −11, capital fire control +4 and range penalty −2 give 17. At five hexes, −1 per four hexes rounds to −2.
- The roll 12 hits a threshold of 17. Four damage dice 3, 4, 1, 5 plus 12 total 25.
- Raking ordinarily divides 25 into 10, 10 and 5 before location resolution, Compendium p42.

The event records the attack result, not independently reconstructed location rolls and final damage application. The event therefore validates arithmetic only. It does not establish that an eligible arc, EW allocation, readiness, target classification, defence selection or subsequent damage allocation was legal. Those require the initial state, declarations and resolved damage events.

## Open acceptance items

Capture a complete reproducible event ledger for single-ship and fleet cases, including initial ship states, decisions, random rolls and state changes. Independently check rules and source applicability for movement, EW, attacks, defensive fire, damage, simultaneous resolution and criticals. Investigate differences and rerun. Expand scenarios and report uncertainty while treating capped outcomes as censored. No Combat Point calibration follows from these tests.
